"""
Spotify auth + catalog endpoints.

Token juggling lives in `services.py`; these views stay thin.
"""
import urllib.parse

from django.conf import settings
from django.core import signing
from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status

from . import services
from .models import SpotifyToken

# Scopes we actually use — personal listening history and profile basics.
SCOPES = "user-read-recently-played user-top-read user-read-private user-read-email"

STATE_SALT = "spotify-oauth-state"
STATE_MAX_AGE = 600  # seconds a login attempt stays valid


@api_view(["GET"])
def login_spotify(request):
    """Return the Spotify consent URL. The signed `state` ties the flow to this user."""
    if not settings.SPOTIFY_CLIENT_ID:
        return Response(
            {"error": "Spotify is not configured on the server yet."},
            status=status.HTTP_503_SERVICE_UNAVAILABLE,
        )

    state = signing.dumps({"user_id": request.user.id}, salt=STATE_SALT)
    params = {
        "client_id": settings.SPOTIFY_CLIENT_ID,
        "response_type": "code",
        "redirect_uri": settings.SPOTIFY_REDIRECT_URI,
        "scope": SCOPES,
        "state": state,
    }
    url = f"{services.ACCOUNTS_BASE}/authorize?{urllib.parse.urlencode(params)}"
    return Response({"url": url})


@api_view(["POST"])
def spotify_callback(request):
    """Exchange the authorization code for tokens, after verifying `state`."""
    code = request.data.get("code")
    state = request.data.get("state")
    error = request.data.get("error")

    if error:
        return Response({"error": error}, status=status.HTTP_400_BAD_REQUEST)
    if not code or not state:
        return Response(
            {"error": "Both 'code' and 'state' are required."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    # Reject codes that weren't issued for this user's login attempt (CSRF guard).
    try:
        payload = signing.loads(state, salt=STATE_SALT, max_age=STATE_MAX_AGE)
    except signing.BadSignature:
        return Response(
            {"error": "Login attempt expired or was tampered with. Please try again."},
            status=status.HTTP_400_BAD_REQUEST,
        )
    if payload.get("user_id") != request.user.id:
        return Response(
            {"error": "This login attempt belongs to a different account."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    token_payload = services.exchange_code(code)
    if token_payload is None:
        return Response(
            {"error": "Spotify token exchange failed. Please try connecting again."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    services.store_user_token(request.user, token_payload)
    return Response({"message": "Spotify connected."})


@api_view(["GET"])
def spotify_status(request):
    """Whether this user has a working Spotify connection (refreshes silently)."""
    token = services.get_valid_user_token(request.user)
    return Response({"is_authenticated": token is not None})


@api_view(["DELETE"])
def disconnect(request):
    """Forget the user's Spotify tokens."""
    SpotifyToken.objects.filter(user=request.user).delete()
    return Response({"message": "Spotify disconnected."})


def _slim_track(track: dict) -> dict:
    album = track.get("album") or {}
    images = album.get("images") or []
    return {
        "spotify_id": track.get("id"),
        "name": track.get("name"),
        "artist": ", ".join(a["name"] for a in track.get("artists", [])),
        "duration_ms": track.get("duration_ms"),
        "preview_url": track.get("preview_url"),
        "album": {
            "spotify_id": album.get("id"),
            "name": album.get("name"),
            "artist": ", ".join(a["name"] for a in album.get("artists", [])),
            "cover_art_url": images[0]["url"] if images else None,
            "release_date": album.get("release_date"),
        },
    }


def _slim_album(album: dict) -> dict:
    images = album.get("images") or []
    return {
        "spotify_id": album.get("id"),
        "name": album.get("name"),
        "artist": ", ".join(a["name"] for a in album.get("artists", [])),
        "cover_art_url": images[0]["url"] if images else None,
        "release_date": album.get("release_date"),
        "total_tracks": album.get("total_tracks"),
    }


def _slim_artist(artist: dict) -> dict:
    images = artist.get("images") or []
    return {
        "spotify_id": artist.get("id"),
        "name": artist.get("name"),
        "image_url": images[0]["url"] if images else None,
        "genres": (artist.get("genres") or [])[:3],
        "followers": (artist.get("followers") or {}).get("total"),
    }


@api_view(["GET"])
def search(request):
    """
    Search Spotify's catalog for artists, tracks, and albums.

    Works with the user's token when connected, otherwise the app token —
    so search never depends on the user having linked their account.
    """
    query = (request.query_params.get("q") or "").strip()
    if not query:
        return Response({"artists": [], "tracks": [], "albums": []})

    try:
        data = services.api_get(
            "search",
            user=request.user,
            params={"q": query, "type": "artist,track,album", "limit": 6},
        )
    except services.SpotifyError as exc:
        return Response({"error": str(exc)}, status=status.HTTP_502_BAD_GATEWAY)

    artists = [_slim_artist(a) for a in (data.get("artists") or {}).get("items", []) if a]
    tracks = [_slim_track(t) for t in (data.get("tracks") or {}).get("items", []) if t]
    albums = [_slim_album(a) for a in (data.get("albums") or {}).get("items", []) if a]

    # Continuity made visible: mark results the user already has a room with.
    from core.models import Room

    song_rooms = set(
        Room.objects.filter(
            user=request.user,
            song__spotify_id__in=[t["spotify_id"] for t in tracks],
        ).values_list("song__spotify_id", flat=True)
    )
    album_rooms = set(
        Room.objects.filter(
            user=request.user,
            album__spotify_id__in=[a["spotify_id"] for a in albums],
        ).values_list("album__spotify_id", flat=True)
    )
    for track in tracks:
        track["has_room"] = track["spotify_id"] in song_rooms
    for album in albums:
        album["has_room"] = album["spotify_id"] in album_rooms

    return Response({"artists": artists, "tracks": tracks, "albums": albums})


@api_view(["GET"])
def artist_detail(request, spotify_id):
    """An artist's world: who they are, the songs people know, the records."""
    market = settings.SPOTIFY_DEFAULT_MARKET
    try:
        artist = services.api_get(f"artists/{spotify_id}", user=request.user)
        top = services.api_get(
            f"artists/{spotify_id}/top-tracks",
            user=request.user,
            params={"market": market},
        )
        discography = services.api_get(
            f"artists/{spotify_id}/albums",
            user=request.user,
            params={"include_groups": "album,single", "limit": 30, "market": market},
        )
    except services.SpotifyError as exc:
        return Response({"error": str(exc)}, status=status.HTTP_502_BAD_GATEWAY)

    # Spotify repeats releases across editions; keep the first of each name.
    seen, albums = set(), []
    for item in discography.get("items", []):
        key = (item.get("name") or "").lower()
        if key in seen:
            continue
        seen.add(key)
        albums.append(_slim_album(item))

    return Response(
        {
            "artist": _slim_artist(artist),
            "top_tracks": [_slim_track(t) for t in top.get("tracks", []) if t],
            "albums": albums,
        }
    )


@api_view(["GET"])
def album_detail(request, spotify_id):
    """One record, with its tracklist."""
    try:
        album = services.api_get(f"albums/{spotify_id}", user=request.user)
    except services.SpotifyError as exc:
        return Response({"error": str(exc)}, status=status.HTTP_502_BAD_GATEWAY)

    slim = _slim_album(album)
    slim["tracks"] = [
        {
            "spotify_id": t.get("id"),
            "name": t.get("name"),
            "artist": ", ".join(a["name"] for a in t.get("artists", [])),
            "duration_ms": t.get("duration_ms"),
            "track_number": t.get("track_number"),
            "preview_url": t.get("preview_url"),
        }
        for t in (album.get("tracks") or {}).get("items", [])
        if t
    ]
    return Response(slim)

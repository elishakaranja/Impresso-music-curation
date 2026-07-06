from django.db.models import Q
from rest_framework import status, viewsets
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from spotify import services as spotify

from . import ai
from .models import JournalEntry
from .serializers import JournalEntrySerializer, PublicEntrySerializer


class JournalEntryViewSet(viewsets.ModelViewSet):
    """
    The user's own journal. Every action here is scoped to the signed-in
    user — nobody can read, edit, or delete anyone else's entries.

    Optional filters: ?album=<spotify_id>  ?song=<spotify_id>
    """

    serializer_class = JournalEntrySerializer

    def get_queryset(self):
        queryset = (
            JournalEntry.objects.filter(user=self.request.user)
            .select_related("song", "album", "song__album")
        )
        album_id = self.request.query_params.get("album")
        song_id = self.request.query_params.get("song")
        if album_id:
            queryset = queryset.filter(
                Q(album__spotify_id=album_id) | Q(song__album__spotify_id=album_id)
            )
        if song_id:
            queryset = queryset.filter(song__spotify_id=song_id)
        return queryset


@api_view(["GET"])
@permission_classes([AllowAny])
def public_entries(request, kind, spotify_id):
    """
    Entries people have chosen to open, for one album or song.
    Anonymous entries appear without an author.
    """
    if kind not in ("album", "song"):
        return Response({"error": "Unknown type."}, status=status.HTTP_404_NOT_FOUND)

    queryset = JournalEntry.objects.exclude(
        privacy=JournalEntry.Privacy.PRIVATE
    ).select_related("song", "album", "song__album", "user")

    if kind == "album":
        queryset = queryset.filter(
            Q(album__spotify_id=spotify_id) | Q(song__album__spotify_id=spotify_id)
        )
    else:
        queryset = queryset.filter(song__spotify_id=spotify_id)

    return Response(PublicEntrySerializer(queryset[:50], many=True).data)


def _slim_recent(items: list) -> list:
    """Recently-played, de-duplicated by track, trimmed to what the UI needs."""
    seen, tracks = set(), []
    for item in items:
        track = item.get("track") or {}
        if not track.get("id") or track["id"] in seen:
            continue
        seen.add(track["id"])
        album = track.get("album") or {}
        images = album.get("images") or []
        tracks.append(
            {
                "spotify_id": track["id"],
                "name": track.get("name"),
                "artist": ", ".join(a["name"] for a in track.get("artists", [])),
                "preview_url": track.get("preview_url"),
                "duration_ms": track.get("duration_ms"),
                "played_at": item.get("played_at"),
                "album": {
                    "spotify_id": album.get("id"),
                    "name": album.get("name"),
                    "artist": ", ".join(a["name"] for a in album.get("artists", [])),
                    "cover_art_url": images[0]["url"] if images else None,
                    "release_date": album.get("release_date"),
                },
            }
        )
    return tracks


def _slim_artists(items: list) -> list:
    return [
        {
            "spotify_id": artist.get("id"),
            "name": artist.get("name"),
            "image_url": (artist.get("images") or [{}])[0].get("url"),
            "genres": (artist.get("genres") or [])[:3],
        }
        for artist in items
    ]


@api_view(["POST"])
def track_insights(request):
    """AI liner notes for a song or album. Cached server-side."""
    name = (request.data.get("name") or "").strip()
    artist = (request.data.get("artist") or "").strip()
    album = (request.data.get("album") or "").strip() or None
    kind = "album" if request.data.get("kind") == "album" else "song"

    if not name or not artist:
        return Response(
            {"error": "'name' and 'artist' are required."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        text = ai.track_insights(name, artist, album=album, kind=kind)
    except ai.AIUnavailable as exc:
        return Response({"error": str(exc)}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
    return Response({"insights": text})


@api_view(["GET"])
def home(request):
    """
    Everything the home screen needs in one call. Degrades gracefully:
    if Spotify isn't connected (or hiccups) the page still renders, with
    `spotify_connected` telling the frontend what to show.
    """
    token = spotify.get_valid_user_token(request.user)
    payload = {
        "username": request.user.username,
        "spotify_connected": token is not None,
        "recently_played": [],
        "top_artists": [],
        "entry_count": JournalEntry.objects.filter(user=request.user).count(),
    }

    if token is not None:
        try:
            recent = spotify.api_get(
                "me/player/recently-played", user=request.user, params={"limit": 30}
            )
            payload["recently_played"] = _slim_recent(recent.get("items", []))
        except spotify.SpotifyError:
            pass  # keep the page alive; the rail just stays empty
        try:
            top = spotify.api_get(
                "me/top/artists", user=request.user, params={"limit": 8}
            )
            payload["top_artists"] = _slim_artists(top.get("items", []))
        except spotify.SpotifyError:
            pass

    return Response(payload)

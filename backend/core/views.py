from django.db.models import Count, Q
from django.http import HttpResponse
from rest_framework import mixins, status, viewsets
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from spotify import services as spotify

from . import ai
from .models import JournalEntry, Keepsake, Room
from .music_cache import cache_album, cache_song
from .serializers import (
    JournalEntrySerializer,
    KeepsakeSerializer,
    PublicEntrySerializer,
    RoomDetailSerializer,
    RoomSerializer,
)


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


class RoomViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.UpdateModelMixin,
    viewsets.GenericViewSet,
):
    """
    Your rooms — one per record, ordered by most recently visited.
    List for the library, retrieve for the room itself (with its timeline),
    PATCH to rename. Rooms are never created here directly: they appear
    when you enter one (`enter_room`) or keep a moment.
    """

    def get_serializer_class(self):
        return RoomDetailSerializer if self.action == "retrieve" else RoomSerializer

    def get_queryset(self):
        return (
            Room.objects.filter(user=self.request.user)
            .select_related("song", "album", "song__album")
            .annotate(moment_count=Count("moments"))
        )


@api_view(["POST"])
def enter_room(request):
    """
    Step into your room with a song or album, creating it on first visit.
    Body: {kind: "song"|"album", song_data|album_data: {spotify metadata}}
    Returns the room with its full timeline.
    """
    kind = "album" if request.data.get("kind") == "album" else "song"
    song = album = None
    if kind == "song":
        song = cache_song(request.data.get("song_data"))
    else:
        album = cache_album(request.data.get("album_data"))

    if song is None and album is None:
        return Response(
            {"error": "song_data or album_data with a spotify_id is required."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if song is not None:
        room, _ = Room.objects.get_or_create(user=request.user, song=song)
    else:
        room, _ = Room.objects.get_or_create(user=request.user, album=album)

    return Response(RoomDetailSerializer(room, context={"request": request}).data)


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

    return Response(
        PublicEntrySerializer(queryset[:50], many=True, context={"request": request}).data
    )


@api_view(["GET"])
@permission_classes([AllowAny])
def user_open_entries(request, username):
    """A person's open door: only the moments they chose to share with their name."""
    queryset = (
        JournalEntry.objects.filter(
            user__username=username, privacy=JournalEntry.Privacy.PUBLIC
        ).select_related("song", "album", "song__album", "user")
    )
    return Response(
        PublicEntrySerializer(queryset[:100], many=True, context={"request": request}).data
    )


@api_view(["GET", "POST"])
def keepsakes(request):
    """
    "This stayed with me" — your private shelf of others' opened moments.
    Un-shared entries quietly disappear from shelves: privacy always wins.
    """
    if request.method == "POST":
        entry = (
            JournalEntry.objects.exclude(privacy=JournalEntry.Privacy.PRIVATE)
            .exclude(user=request.user)
            .filter(id=request.data.get("entry"))
            .first()
        )
        if entry is None:
            return Response(
                {"error": "That moment can't be kept."}, status=status.HTTP_400_BAD_REQUEST
            )
        Keepsake.objects.get_or_create(user=request.user, entry=entry)
        return Response({"kept": True}, status=status.HTTP_201_CREATED)

    queryset = (
        Keepsake.objects.filter(user=request.user)
        .exclude(entry__privacy=JournalEntry.Privacy.PRIVATE)
        .select_related("entry", "entry__song", "entry__album", "entry__song__album", "entry__user")
    )
    return Response(
        KeepsakeSerializer(queryset, many=True, context={"request": request}).data
    )


@api_view(["DELETE"])
def keepsake_release(request, entry_id):
    """Let a kept moment go. Quiet, like everything else here."""
    Keepsake.objects.filter(user=request.user, entry_id=entry_id).delete()
    return Response(status=status.HTTP_204_NO_CONTENT)


@api_view(["GET"])
def export_journal(request):
    """
    Your whole journal as one markdown file. Your words are never hostage.
    """
    rooms = (
        Room.objects.filter(user=request.user)
        .select_related("song", "album", "song__album")
        .prefetch_related("moments")
        .order_by("created_at")
    )
    lines = [f"# {request.user.username}'s music journal", ""]
    for room in rooms:
        music = room.music
        if music is None:
            continue
        title = room.title or music.name
        lines.append(f"## {title}")
        subtitle = f"*{music.name} — {music.artist}*" if room.title else f"*{music.artist}*"
        lines.append(subtitle)
        lines.append("")
        for moment in room.moments.order_by("created_at"):
            meta = moment.created_at.strftime("%d %B %Y")
            if moment.mood:
                meta += f" · {moment.mood}"
            lines.append(f"**{meta}**")
            lines.append("")
            lines.append(moment.content or "*(a voice note)*")
            lines.append("")
    response = HttpResponse("\n".join(lines), content_type="text/markdown; charset=utf-8")
    response["Content-Disposition"] = 'attachment; filename="impresso-journal.md"'
    return response


def _slim_recent(items: list) -> list:
    """Recently-played, de-duplicated by track (keeping play counts), trimmed for the UI."""
    counts = {}
    for item in items:
        track_id = (item.get("track") or {}).get("id")
        if track_id:
            counts[track_id] = counts.get(track_id, 0) + 1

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
                "play_count": counts.get(track["id"], 1),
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

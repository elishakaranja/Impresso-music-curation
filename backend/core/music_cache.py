"""
Local caching of Spotify metadata. An Album or Song exists in our database
only once someone has a room with it or writes about it.
"""
from __future__ import annotations

from typing import Optional

from .models import Album, Song


def cache_album(data: Optional[dict]) -> Optional[Album]:
    if not data or not data.get("spotify_id"):
        return None
    album, _ = Album.objects.get_or_create(
        spotify_id=data["spotify_id"],
        defaults={
            "name": data.get("name", ""),
            "artist": data.get("artist", ""),
            "cover_art_url": data.get("cover_art_url") or "",
            "release_date": data.get("release_date") or "",
        },
    )
    return album


def cache_song(data: Optional[dict]) -> Optional[Song]:
    if not data or not data.get("spotify_id"):
        return None
    album = cache_album(data.get("album"))
    song, _ = Song.objects.get_or_create(
        spotify_id=data["spotify_id"],
        defaults={
            "name": data.get("name", ""),
            "artist": data.get("artist", ""),
            "album": album,
            "preview_url": data.get("preview_url") or "",
            "duration_ms": data.get("duration_ms"),
        },
    )
    return song

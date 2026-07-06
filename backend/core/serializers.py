from __future__ import annotations

from rest_framework import serializers

from .models import Album, JournalEntry, Song


class AlbumSerializer(serializers.ModelSerializer):
    class Meta:
        model = Album
        fields = ["spotify_id", "name", "artist", "cover_art_url", "release_date"]


class SongSerializer(serializers.ModelSerializer):
    album = AlbumSerializer(read_only=True)

    class Meta:
        model = Song
        fields = ["spotify_id", "name", "artist", "album", "preview_url", "duration_ms"]


class JournalEntrySerializer(serializers.ModelSerializer):
    """
    Read: entry with nested song/album metadata.
    Write: pass `song` and/or `album` as objects of Spotify metadata; the
    backend caches them locally (get_or_create by spotify_id).
    """

    song = SongSerializer(read_only=True)
    album = AlbumSerializer(read_only=True)
    song_data = serializers.DictField(write_only=True, required=False, allow_null=True)
    album_data = serializers.DictField(write_only=True, required=False, allow_null=True)

    class Meta:
        model = JournalEntry
        fields = [
            "id",
            "content",
            "mood",
            "privacy",
            "song",
            "album",
            "song_data",
            "album_data",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

    def validate_content(self, value):
        if not value.strip():
            raise serializers.ValidationError("An entry needs at least a few words.")
        return value

    def validate(self, attrs):
        creating = self.instance is None
        if creating and not attrs.get("song_data") and not attrs.get("album_data"):
            raise serializers.ValidationError(
                "An entry must be about a song or an album."
            )
        return attrs

    @staticmethod
    def _cache_album(data: dict | None) -> Album | None:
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

    def _cache_song(self, data: dict | None) -> Song | None:
        if not data or not data.get("spotify_id"):
            return None
        album = self._cache_album(data.get("album"))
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

    def create(self, validated_data):
        song = self._cache_song(validated_data.pop("song_data", None))
        album = self._cache_album(validated_data.pop("album_data", None))
        if album is None and song is not None:
            album = song.album

        user = self.context["request"].user
        if "privacy" not in validated_data:
            # Fall back to the user's chosen default (private if never set).
            from users.models import get_profile

            validated_data["privacy"] = (
                get_profile(user).default_privacy or JournalEntry.Privacy.PRIVATE
            )

        return JournalEntry.objects.create(
            user=user,
            song=song,
            album=album,
            **validated_data,
        )

    def update(self, instance, validated_data):
        # The music an entry is about never changes after creation.
        validated_data.pop("song_data", None)
        validated_data.pop("album_data", None)
        return super().update(instance, validated_data)


class PublicEntrySerializer(serializers.ModelSerializer):
    """Public wall of an album/song. Anonymous entries carry no author."""

    author = serializers.SerializerMethodField()
    song = SongSerializer(read_only=True)
    album = AlbumSerializer(read_only=True)

    class Meta:
        model = JournalEntry
        fields = ["id", "content", "mood", "author", "song", "album", "created_at"]

    def get_author(self, entry):
        if entry.privacy == JournalEntry.Privacy.PUBLIC:
            return entry.user.username
        return None

from __future__ import annotations

import json

from django.utils import timezone
from rest_framework import serializers

from .models import Album, JournalEntry, Room, Song
from .music_cache import cache_album, cache_song

MAX_AUDIO_BYTES = 12 * 1024 * 1024  # ~3 minutes of opus, generously


class JSONDictField(serializers.DictField):
    """A dict that also accepts a JSON string — needed for multipart uploads."""

    def to_internal_value(self, data):
        if isinstance(data, str):
            try:
                data = json.loads(data)
            except ValueError:
                raise serializers.ValidationError("Invalid JSON.")
        return super().to_internal_value(data)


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
    Read: a moment with nested song/album metadata and its room.
    Write: pass `song_data` and/or `album_data` (Spotify metadata objects);
    the backend caches them and files the moment into the right room.
    """

    song = SongSerializer(read_only=True)
    album = AlbumSerializer(read_only=True)
    room = serializers.PrimaryKeyRelatedField(read_only=True)
    content = serializers.CharField(required=False, allow_blank=True, default="")
    audio = serializers.FileField(required=False, allow_null=True, use_url=True)
    song_data = JSONDictField(write_only=True, required=False, allow_null=True)
    album_data = JSONDictField(write_only=True, required=False, allow_null=True)

    class Meta:
        model = JournalEntry
        fields = [
            "id",
            "content",
            "audio",
            "duration_s",
            "mood",
            "privacy",
            "room",
            "song",
            "album",
            "song_data",
            "album_data",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

    def validate_audio(self, value):
        if value and value.size > MAX_AUDIO_BYTES:
            raise serializers.ValidationError("Voice notes are capped at about 3 minutes.")
        return value

    def validate(self, attrs):
        creating = self.instance is None
        if creating:
            if not attrs.get("song_data") and not attrs.get("album_data"):
                raise serializers.ValidationError(
                    "An entry must be about a song or an album."
                )
            if not (attrs.get("content") or "").strip() and not attrs.get("audio"):
                raise serializers.ValidationError(
                    "A moment needs a few words or a voice."
                )
        return attrs

    def create(self, validated_data):
        song = cache_song(validated_data.pop("song_data", None))
        album = cache_album(validated_data.pop("album_data", None))
        if album is None and song is not None:
            album = song.album

        user = self.context["request"].user
        if "privacy" not in validated_data:
            # Fall back to the user's chosen default (private if never set).
            from users.models import get_profile

            validated_data["privacy"] = (
                get_profile(user).default_privacy or JournalEntry.Privacy.PRIVATE
            )

        # Every moment lives in a room — one per user per record, created on demand.
        room = None
        if song is not None:
            room, _ = Room.objects.get_or_create(user=user, song=song)
        elif album is not None:
            room, _ = Room.objects.get_or_create(user=user, album=album)

        entry = JournalEntry.objects.create(
            user=user,
            room=room,
            song=song,
            album=album,
            **validated_data,
        )
        if room is not None:
            room.last_moment_at = timezone.now()
            room.save(update_fields=["last_moment_at"])
        return entry

    def update(self, instance, validated_data):
        # The music an entry is about never changes after creation.
        validated_data.pop("song_data", None)
        validated_data.pop("album_data", None)
        return super().update(instance, validated_data)


class RoomSerializer(serializers.ModelSerializer):
    """A room in a list: the record, your name for it, and its pulse."""

    song = SongSerializer(read_only=True)
    album = AlbumSerializer(read_only=True)
    moment_count = serializers.SerializerMethodField()
    last_words = serializers.SerializerMethodField()

    class Meta:
        model = Room
        fields = [
            "id",
            "title",
            "song",
            "album",
            "moment_count",
            "last_words",
            "created_at",
            "last_moment_at",
        ]
        read_only_fields = ["id", "created_at", "last_moment_at"]

    def get_moment_count(self, room):
        return getattr(room, "moment_count", None) or room.moments.count()

    def get_last_words(self, room):
        latest = room.moments.first()  # moments order newest-first
        return latest.content[:140] if latest else ""


class RoomDetailSerializer(RoomSerializer):
    """The room itself: everything above plus the full timeline of moments."""

    moments = JournalEntrySerializer(many=True, read_only=True)

    class Meta(RoomSerializer.Meta):
        fields = RoomSerializer.Meta.fields + ["moments"]


class PublicEntrySerializer(serializers.ModelSerializer):
    """Public wall of an album/song. Anonymous entries carry no author."""

    author = serializers.SerializerMethodField()
    song = SongSerializer(read_only=True)
    album = AlbumSerializer(read_only=True)
    audio = serializers.FileField(read_only=True, use_url=True)
    mine = serializers.SerializerMethodField()

    class Meta:
        model = JournalEntry
        fields = [
            "id",
            "content",
            "audio",
            "duration_s",
            "mood",
            "author",
            "mine",
            "song",
            "album",
            "created_at",
        ]

    def get_author(self, entry):
        if entry.privacy == JournalEntry.Privacy.PUBLIC:
            return entry.user.username
        return None

    def get_mine(self, entry):
        request = self.context.get("request")
        return bool(request and request.user.is_authenticated and entry.user_id == request.user.id)


class KeepsakeSerializer(serializers.Serializer):
    """A moment that stayed with you."""

    entry = PublicEntrySerializer(read_only=True)
    kept_at = serializers.DateTimeField(source="created_at", read_only=True)

from rest_framework import serializers
from .models import Song

class SongSerializer(serializers.ModelSerializer):
    album_title = serializers.ReadOnlyField(source="album.title")

    class Meta:
        model = Song
        fields = [
            "id", "title", "artist", "album", "album_title",
            "genre", "vibe", "message", "has_instrumentals",
            "duration_seconds", "track_number",
            "created_at", "updated_at"
        ]
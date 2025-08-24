from rest_framework import serializers
from .models import Album
from songs.serializers import SongSerializer

class AlbumSerializer(serializers.ModelSerializer):
    # include nested songs (read-only for list/detail)
    songs = SongSerializer(many=True, read_only=True)
    total_duration_seconds = serializers.SerializerMethodField()

    class Meta:
        model = Album
        fields = [
            "id", "title", "artist", "release_date", "cover_url",
            "total_duration_seconds", "songs",
            "created_at", "updated_at"
        ]

    def get_total_duration_seconds(self, obj):
        return obj.total_duration_seconds()

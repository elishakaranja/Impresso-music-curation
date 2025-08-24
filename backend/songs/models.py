from django.db import models
from albums.models import Album

class Song(models.Model):
    album = models.ForeignKey(Album, on_delete=models.CASCADE, related_name="songs")
    title = models.CharField(max_length=200)
    artist = models.CharField(max_length=200, blank=True, null=True)  # optional if same as album artist
    genre = models.CharField(max_length=100, blank=True, null=True)
    vibe = models.CharField(max_length=100, blank=True, null=True)    # e.g., "chill", "hype"
    message = models.TextField(blank=True)                             # curator notes
    has_instrumentals = models.BooleanField(default=False)
    duration_seconds = models.PositiveIntegerField(blank=True, null=True)  # e.g., 215
    track_number = models.PositiveSmallIntegerField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.title
from django.contrib.auth.models import User
from django.db import models


class Album(models.Model):
    """A local cache of Spotify album metadata, created the first time someone journals about it."""

    spotify_id = models.CharField(max_length=64, unique=True, db_index=True)
    name = models.CharField(max_length=255)
    artist = models.CharField(max_length=255)
    cover_art_url = models.URLField(max_length=500, blank=True)
    release_date = models.CharField(max_length=16, blank=True)

    def __str__(self):
        return f"{self.name} — {self.artist}"


class Song(models.Model):
    """A local cache of Spotify track metadata."""

    spotify_id = models.CharField(max_length=64, unique=True, db_index=True)
    name = models.CharField(max_length=255)
    artist = models.CharField(max_length=255, blank=True)
    album = models.ForeignKey(
        Album, on_delete=models.SET_NULL, null=True, blank=True, related_name="songs"
    )
    preview_url = models.URLField(max_length=500, blank=True)
    duration_ms = models.PositiveIntegerField(null=True, blank=True)

    def __str__(self):
        return f"{self.name} — {self.artist}"


class JournalEntry(models.Model):
    """
    A person's written thoughts about a song or album.

    Privacy is a deliberate three-state choice, and PRIVATE is the default:
    Impresso is a private journal that can choose to open, never a feed.
    """

    class Privacy(models.TextChoices):
        PRIVATE = "private", "Only you"
        ANONYMOUS = "anonymous", "Shared without your name"
        PUBLIC = "public", "Shared with your name"

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="journal_entries")
    song = models.ForeignKey(
        Song, on_delete=models.SET_NULL, null=True, blank=True, related_name="journal_entries"
    )
    album = models.ForeignKey(
        Album, on_delete=models.SET_NULL, null=True, blank=True, related_name="journal_entries"
    )
    content = models.TextField()
    mood = models.CharField(max_length=32, blank=True)
    privacy = models.CharField(
        max_length=10, choices=Privacy.choices, default=Privacy.PRIVATE, db_index=True
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name_plural = "journal entries"

    def __str__(self):
        subject = self.song or self.album or "music"
        return f"{self.user.username} on {subject} ({self.created_at:%Y-%m-%d})"

    @property
    def is_public(self) -> bool:
        return self.privacy != self.Privacy.PRIVATE

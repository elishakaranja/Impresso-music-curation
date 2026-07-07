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


class Room(models.Model):
    """
    A person's private place with one song or album — where every moment
    they've ever written about it lives, dated. One user, one record, one
    room, forever. The user may give it a private name.
    """

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="rooms")
    song = models.ForeignKey(
        Song, on_delete=models.CASCADE, null=True, blank=True, related_name="rooms"
    )
    album = models.ForeignKey(
        Album, on_delete=models.CASCADE, null=True, blank=True, related_name="rooms"
    )
    title = models.CharField(max_length=120, blank=True)  # your name for this place
    created_at = models.DateTimeField(auto_now_add=True)
    last_moment_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-last_moment_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["user", "song"],
                condition=models.Q(song__isnull=False),
                name="uniq_room_user_song",
            ),
            models.UniqueConstraint(
                fields=["user", "album"],
                condition=models.Q(album__isnull=False),
                name="uniq_room_user_album",
            ),
        ]

    @property
    def music(self):
        return self.song or self.album

    def __str__(self):
        return f"{self.user.username}'s room with {self.music or 'music'}"


class JournalEntry(models.Model):
    """
    One dated moment in a room: a person's thoughts about a song or album
    at a particular point in their life.

    Privacy is a deliberate three-state choice, and PRIVATE is the default:
    Impresso is a private journal that can choose to open, never a feed.
    """

    class Privacy(models.TextChoices):
        PRIVATE = "private", "Only you"
        ANONYMOUS = "anonymous", "Shared without your name"
        PUBLIC = "public", "Shared with your name"

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="journal_entries")
    room = models.ForeignKey(
        Room, on_delete=models.CASCADE, null=True, blank=True, related_name="moments"
    )
    song = models.ForeignKey(
        Song, on_delete=models.SET_NULL, null=True, blank=True, related_name="journal_entries"
    )
    album = models.ForeignKey(
        Album, on_delete=models.SET_NULL, null=True, blank=True, related_name="journal_entries"
    )
    content = models.TextField(blank=True)  # a moment may be voice-only
    audio = models.FileField(upload_to="voice/%Y/%m/", blank=True)
    duration_s = models.PositiveIntegerField(null=True, blank=True)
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


class Keepsake(models.Model):
    """
    "This stayed with me" — a private bookmark of someone's opened moment.
    Invisible to the writer, collected on the reader's shelf. The quietest
    possible social signal: no counts, no notification, no stage.
    """

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="keepsakes")
    entry = models.ForeignKey(
        JournalEntry, on_delete=models.CASCADE, related_name="keepsakes"
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(fields=["user", "entry"], name="uniq_keepsake"),
        ]

    def __str__(self):
        return f"{self.user.username} kept entry {self.entry_id}"

from django.db import models

class Album(models.Model):
    title = models.CharField(max_length=200)
    artist = models.CharField(max_length=200)
    release_date = models.DateField(blank=True, null=True)
    # Use a URL to avoid Pillow setup for now. We can switch to ImageField later.
    cover_url = models.URLField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def total_duration_seconds(self):
        # Sum durations of related songs (None -> 0)
        return sum(s.duration_seconds or 0 for s in self.songs.all())

    def __str__(self):
        return f"{self.title} — {self.artist}"

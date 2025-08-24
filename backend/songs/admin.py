from django.contrib import admin
from .models import Album, Song

@admin.register(Album)
class AlbumAdmin(admin.ModelAdmin):
    list_display = ("title", "artist", "release_date")
    search_fields = ("title", "artist")

@admin.register(Song)
class SongAdmin(admin.ModelAdmin):
    list_display = ("title", "album", "track_number", "duration_seconds", "genre", "vibe")
    list_filter = ("genre", "vibe")
    search_fields = ("title", "artist", "album__title")

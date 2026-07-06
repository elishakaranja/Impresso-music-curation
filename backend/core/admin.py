from django.contrib import admin

from .models import Album, JournalEntry, Song


@admin.register(Album)
class AlbumAdmin(admin.ModelAdmin):
    list_display = ("name", "artist", "spotify_id")
    search_fields = ("name", "artist")


@admin.register(Song)
class SongAdmin(admin.ModelAdmin):
    list_display = ("name", "artist", "album", "spotify_id")
    search_fields = ("name", "artist")


@admin.register(JournalEntry)
class JournalEntryAdmin(admin.ModelAdmin):
    list_display = ("user", "song", "album", "privacy", "created_at")
    list_filter = ("privacy", "created_at")
    search_fields = ("content", "user__username")

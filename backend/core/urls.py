from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    JournalEntryViewSet,
    RoomViewSet,
    enter_room,
    export_journal,
    home,
    keepsake_release,
    keepsakes,
    public_entries,
    track_insights,
    user_open_entries,
)

router = DefaultRouter()
router.register("entries", JournalEntryViewSet, basename="entries")
router.register("rooms", RoomViewSet, basename="rooms")

urlpatterns = [
    path("me/home/", home, name="home"),
    path("me/export/", export_journal, name="export_journal"),
    path("rooms/enter/", enter_room, name="enter_room"),
    path("keepsakes/", keepsakes, name="keepsakes"),
    path("keepsakes/<int:entry_id>/", keepsake_release, name="keepsake_release"),
    path("u/<str:username>/entries/", user_open_entries, name="user_open_entries"),
    path("ai/track-insights/", track_insights, name="track_insights"),
    path("music/<str:kind>/<str:spotify_id>/entries/", public_entries, name="public_entries"),
    path("", include(router.urls)),
]

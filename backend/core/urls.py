from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import JournalEntryViewSet, home, public_entries, track_insights

router = DefaultRouter()
router.register("entries", JournalEntryViewSet, basename="entries")

urlpatterns = [
    path("me/home/", home, name="home"),
    path("ai/track-insights/", track_insights, name="track_insights"),
    path("music/<str:kind>/<str:spotify_id>/entries/", public_entries, name="public_entries"),
    path("", include(router.urls)),
]

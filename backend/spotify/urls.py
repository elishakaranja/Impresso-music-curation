from django.urls import path

from .views import (
    album_detail,
    artist_detail,
    disconnect,
    login_spotify,
    search,
    spotify_callback,
    spotify_status,
)

urlpatterns = [
    path("login/", login_spotify, name="spotify_login"),
    path("callback/", spotify_callback, name="spotify_callback"),
    path("is-authenticated/", spotify_status, name="spotify_is_authenticated"),
    path("disconnect/", disconnect, name="spotify_disconnect"),
    path("search/", search, name="spotify_search"),
    path("artist/<str:spotify_id>/", artist_detail, name="spotify_artist"),
    path("album/<str:spotify_id>/", album_detail, name="spotify_album"),
]

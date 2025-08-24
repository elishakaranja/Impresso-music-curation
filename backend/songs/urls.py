from django.urls import path
from .views import SongListCreateAPIView, SongDetailAPIView

urlpatterns = [
    path("", SongListCreateAPIView.as_view(), name="song-list-create"),
    path("<int:pk>/", SongDetailAPIView.as_view(), name="song-detail"),
]
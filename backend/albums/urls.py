from django.urls import path
from .views import AlbumListCreateAPIView, AlbumDetailAPIView

urlpatterns = [
    path("", AlbumListCreateAPIView.as_view(), name="album-list-create"),
    path("<int:pk>/", AlbumDetailAPIView.as_view(), name="album-detail"),
]

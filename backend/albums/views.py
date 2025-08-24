from rest_framework import generics, permissions
from .models import Album
from .serializers import AlbumSerializer

class IsAuthenticatedOrReadOnly(permissions.IsAuthenticatedOrReadOnly):
    pass

class AlbumListCreateAPIView(generics.ListCreateAPIView):
    queryset = Album.objects.all().order_by("-created_at")
    serializer_class = AlbumSerializer
    permission_classes = [IsAuthenticatedOrReadOnly]

class AlbumDetailAPIView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Album.objects.all()
    serializer_class = AlbumSerializer
    permission_classes = [IsAuthenticatedOrReadOnly]

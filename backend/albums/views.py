from rest_framework import generics
from .models import Album
from .serializers import AlbumSerializer
from core.permissions import IsAuthenticatedOrReadOnly

class AlbumListCreateAPIView(generics.ListCreateAPIView):
    queryset = Album.objects.all().order_by("-created_at")
    serializer_class = AlbumSerializer
    permission_classes = [IsAuthenticatedOrReadOnly]

class AlbumDetailAPIView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Album.objects.all()
    serializer_class = AlbumSerializer
    permission_classes = [IsAuthenticatedOrReadOnly]
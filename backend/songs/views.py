from django.shortcuts import render
from rest_framework import generics, permissions
from django.db.models import Q
from .models import Song
from .serializers import SongSerializer

class IsAuthenticatedOrReadOnly(permissions.IsAuthenticatedOrReadOnly):
    pass

class SongListCreateAPIView(generics.ListCreateAPIView):
    serializer_class = SongSerializer
    permission_classes = [IsAuthenticatedOrReadOnly]

    def get_queryset(self):
        qs = Song.objects.select_related("album").order_by("album_id", "track_number", "title")
        genre = self.request.query_params.get("genre")
        vibe = self.request.query_params.get("vibe")
        album_id = self.request.query_params.get("album")
        q = self.request.query_params.get("q")

        if genre:
            qs = qs.filter(genre__iexact=genre)
        if vibe:
            qs = qs.filter(vibe__iexact=vibe)
        if album_id:
            qs = qs.filter(album_id=album_id)
        if q:
            qs = qs.filter(Q(title__icontains=q) | Q(artist__icontains=q) | Q(album__title__icontains=q))

        return qs

class SongDetailAPIView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Song.objects.select_related("album").all()
    serializer_class = SongSerializer
    permission_classes = [IsAuthenticatedOrReadOnly]

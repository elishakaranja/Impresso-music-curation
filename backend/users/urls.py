from django.urls import path

from .views import me, signup

urlpatterns = [
    path("signup/", signup),
    path("me/", me),
]

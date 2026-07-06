from django.contrib.auth.models import User
from django.db import models


class Profile(models.Model):
    """
    Per-user preferences. `default_privacy` is chosen once, at the first
    save, and applied silently afterwards — changeable any time.
    An empty value means the user hasn't been asked yet.
    """

    PRIVACY_CHOICES = [
        ("private", "Only you"),
        ("anonymous", "Shared without your name"),
        ("public", "Shared with your name"),
    ]

    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="profile")
    default_privacy = models.CharField(
        max_length=10, choices=PRIVACY_CHOICES, blank=True, default=""
    )

    def __str__(self):
        return f"{self.user.username}'s profile"


def get_profile(user) -> Profile:
    profile, _ = Profile.objects.get_or_create(user=user)
    return profile

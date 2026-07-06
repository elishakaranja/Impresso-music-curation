from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken

from .models import Profile, get_profile

VALID_PRIVACY = {choice[0] for choice in Profile.PRIVACY_CHOICES}


@api_view(["POST"])
@permission_classes([AllowAny])
def signup(request):
    """Create an account and return JWTs so the user is signed in immediately."""
    username = (request.data.get("username") or "").strip()
    password = request.data.get("password") or ""
    email = (request.data.get("email") or "").strip()

    if not username or not password:
        return Response(
            {"error": "Username and password are required."},
            status=status.HTTP_400_BAD_REQUEST,
        )
    if User.objects.filter(username__iexact=username).exists():
        return Response(
            {"error": "That username is taken."}, status=status.HTTP_400_BAD_REQUEST
        )

    try:
        validate_password(password, user=User(username=username, email=email))
    except ValidationError as exc:
        return Response({"error": " ".join(exc.messages)}, status=status.HTTP_400_BAD_REQUEST)

    user = User.objects.create_user(username=username, password=password, email=email)
    refresh = RefreshToken.for_user(user)
    return Response(
        {
            "message": "Welcome to Impresso.",
            "access": str(refresh.access_token),
            "refresh": str(refresh),
            "username": user.username,
        },
        status=status.HTTP_201_CREATED,
    )


@api_view(["GET", "PATCH"])
def me(request):
    """The signed-in user's profile and preferences."""
    profile = get_profile(request.user)

    if request.method == "PATCH":
        default_privacy = request.data.get("default_privacy")
        if default_privacy not in VALID_PRIVACY:
            return Response(
                {"error": "default_privacy must be private, anonymous, or public."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        profile.default_privacy = default_privacy
        profile.save(update_fields=["default_privacy"])

    return Response(
        {
            "username": request.user.username,
            "email": request.user.email,
            "default_privacy": profile.default_privacy,  # "" = not chosen yet
        }
    )

"""
Spotify API service layer.

Every other module talks to Spotify through this file, so token refresh,
error handling, and fallbacks live in exactly one place.

Two token sources:
  1. A user token (OAuth authorization-code flow) — personal data like
     recently-played and top artists.
  2. An app token (client-credentials flow) — public catalog data like
     search, so the app is useful even before a user connects Spotify.
"""
from __future__ import annotations

import logging
from datetime import timedelta
from typing import Optional

import requests
from django.conf import settings
from django.core.cache import cache
from django.utils import timezone

from .models import SpotifyToken

logger = logging.getLogger(__name__)

ACCOUNTS_BASE = "https://accounts.spotify.com"
API_BASE = "https://api.spotify.com/v1"
REQUEST_TIMEOUT = 10  # seconds — never let a Spotify hiccup hang a request

# Refresh slightly early so a token can't expire mid-request.
EXPIRY_MARGIN = timedelta(seconds=60)

APP_TOKEN_CACHE_KEY = "spotify:app_token"


class SpotifyError(Exception):
    """Raised when Spotify is unreachable or returns an error we can't recover from."""


def _token_request(data: dict) -> Optional[dict]:
    """POST to the accounts token endpoint. Returns token payload or None."""
    if not settings.SPOTIFY_CLIENT_ID or not settings.SPOTIFY_CLIENT_SECRET:
        logger.warning("Spotify credentials are not configured.")
        return None
    try:
        response = requests.post(
            f"{ACCOUNTS_BASE}/api/token",
            data={
                **data,
                "client_id": settings.SPOTIFY_CLIENT_ID,
                "client_secret": settings.SPOTIFY_CLIENT_SECRET,
            },
            timeout=REQUEST_TIMEOUT,
        )
    except requests.RequestException:
        logger.exception("Spotify token request failed.")
        return None

    payload = response.json() if response.content else {}
    if response.status_code != 200 or "error" in payload:
        logger.warning("Spotify token error: %s", payload.get("error_description") or payload)
        return None
    return payload


def exchange_code(code: str) -> Optional[dict]:
    """Exchange an authorization code for a token payload."""
    return _token_request(
        {
            "grant_type": "authorization_code",
            "code": code,
            "redirect_uri": settings.SPOTIFY_REDIRECT_URI,
        }
    )


def store_user_token(user, payload: dict) -> SpotifyToken:
    """Persist (or update) a user's token from a token payload."""
    token, _ = SpotifyToken.objects.update_or_create(
        user=user,
        defaults={
            "access_token": payload["access_token"],
            # Spotify may omit refresh_token on refresh responses; keep the old one.
            "refresh_token": payload.get("refresh_token", ""),
            "expires_at": timezone.now() + timedelta(seconds=payload.get("expires_in", 3600)),
            "token_type": payload.get("token_type", "Bearer"),
        },
    )
    return token


def refresh_user_token(token: SpotifyToken) -> bool:
    """Refresh an expired user token in place. Returns True on success."""
    payload = _token_request(
        {"grant_type": "refresh_token", "refresh_token": token.refresh_token}
    )
    if payload is None:
        return False

    token.access_token = payload["access_token"]
    token.expires_at = timezone.now() + timedelta(seconds=payload.get("expires_in", 3600))
    if payload.get("refresh_token"):
        token.refresh_token = payload["refresh_token"]
    token.save(update_fields=["access_token", "expires_at", "refresh_token"])
    return True


def get_valid_user_token(user) -> Optional[SpotifyToken]:
    """
    Return a usable token for this user, refreshing transparently if needed.
    Returns None if the user never connected Spotify or the refresh failed.
    """
    token = SpotifyToken.objects.filter(user=user).first()
    if token is None:
        return None
    if token.expires_at <= timezone.now() + EXPIRY_MARGIN:
        if not refresh_user_token(token):
            return None
    return token


def get_app_token() -> Optional[str]:
    """Client-credentials token for public catalog endpoints. Cached until near expiry."""
    cached = cache.get(APP_TOKEN_CACHE_KEY)
    if cached:
        return cached
    payload = _token_request({"grant_type": "client_credentials"})
    if payload is None:
        return None
    access_token = payload["access_token"]
    cache.set(APP_TOKEN_CACHE_KEY, access_token, payload.get("expires_in", 3600) - 60)
    return access_token


def api_get(path: str, *, user=None, params: dict | None = None) -> dict:
    """
    GET a Spotify API endpoint.

    Prefers the user's token when available, falls back to the app token
    for endpoints that allow it. Raises SpotifyError on failure.
    """
    access_token = None
    if user is not None:
        token = get_valid_user_token(user)
        if token:
            access_token = token.access_token
    if access_token is None:
        access_token = get_app_token()
    if access_token is None:
        raise SpotifyError("No Spotify credentials available.")

    try:
        response = requests.get(
            f"{API_BASE}/{path.lstrip('/')}",
            headers={"Authorization": f"Bearer {access_token}"},
            params=params,
            timeout=REQUEST_TIMEOUT,
        )
    except requests.RequestException as exc:
        raise SpotifyError("Could not reach Spotify.") from exc

    if response.status_code == 200:
        return response.json()

    detail = ""
    try:
        detail = response.json().get("error", {}).get("message", "")
    except ValueError:
        pass
    raise SpotifyError(f"Spotify returned {response.status_code}: {detail}".strip())

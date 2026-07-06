"""
AI song insights — the "liner notes you never had" feature.

Uses the Anthropic API when ANTHROPIC_API_KEY is configured; degrades to a
clear "not configured" error otherwise. Responses are cached aggressively:
the story behind a song doesn't change hour to hour, and neither should
your API bill.
"""
from __future__ import annotations

import hashlib
import logging
from typing import Optional

import requests
from django.conf import settings
from django.core.cache import cache

logger = logging.getLogger(__name__)

API_URL = "https://api.anthropic.com/v1/messages"
CACHE_TTL = 60 * 60 * 24 * 14  # two weeks


class AIUnavailable(Exception):
    """Raised when insights can't be produced right now."""


def _prompt(name: str, artist: str, album: Optional[str], kind: str) -> str:
    about = f'the {kind} "{name}" by {artist}'
    if album and kind == "song":
        about += f' (from the album "{album}")'
    return (
        f"You're a music writer with deep knowledge, talking to a curious fan. "
        f"Share the most interesting things you know about {about}. "
        f"Consider: how it was made, samples or influences, what the lyrics explore "
        f"(describe themes — never quote lyrics), the cultural moment around it, "
        f"stories from its release or live life. "
        f"Write 3 to 5 short, vivid points. Around 150 words total. No preamble, no headers. "
        f"If you don't know this {kind} specifically, be honest about that in one line, "
        f"then share what you genuinely know about {artist}'s style and era instead. "
        f"Never invent facts."
    )


def track_insights(name: str, artist: str, album: Optional[str] = None, kind: str = "song") -> str:
    """Return interesting context for a song/album. Raises AIUnavailable on failure."""
    if not settings.ANTHROPIC_API_KEY:
        raise AIUnavailable(
            "AI insights aren't configured on this server yet (set ANTHROPIC_API_KEY)."
        )

    cache_key = "ai:insights:" + hashlib.sha1(
        f"{kind}|{name}|{artist}".lower().encode()
    ).hexdigest()
    cached = cache.get(cache_key)
    if cached:
        return cached

    try:
        response = requests.post(
            API_URL,
            headers={
                "x-api-key": settings.ANTHROPIC_API_KEY,
                "anthropic-version": "2023-06-01",
                "content-type": "application/json",
            },
            json={
                "model": settings.ANTHROPIC_MODEL,
                "max_tokens": 600,
                "messages": [{"role": "user", "content": _prompt(name, artist, album, kind)}],
            },
            timeout=30,
        )
    except requests.RequestException as exc:
        logger.exception("Anthropic request failed.")
        raise AIUnavailable("Couldn't reach the AI service just now.") from exc

    if response.status_code != 200:
        logger.warning("Anthropic returned %s: %s", response.status_code, response.text[:300])
        raise AIUnavailable("The AI service had trouble with that request.")

    try:
        text = response.json()["content"][0]["text"].strip()
    except (KeyError, IndexError, ValueError) as exc:
        raise AIUnavailable("The AI service returned something unexpected.") from exc

    cache.set(cache_key, text, CACHE_TTL)
    return text

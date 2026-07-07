# Impresso

A quiet place to write about the music you love. Private by default, always.

Impresso is a music journal, not a feed: you find a song or album, write what it did to you, and keep it. Opening an entry to the world — with or without your name — is a separate, deliberate, reversible act. The full philosophy lives in `feeling-design.md`; the product plan in `project_plan.md`.

## Stack

Django + DRF + SimpleJWT backend (`backend/`), React 19 + Vite frontend (`music-frontend/`). Spotify supplies music metadata and your listening history; Impresso stores only what people write, plus a small cache of album/song metadata.

## Getting started

### 1. Backend

```bash
cd backend
cp .env.example .env        # fill in Spotify credentials (see below)
pipenv install
pipenv run python manage.py migrate
pipenv run python manage.py runserver
```

The default `.env` uses `USE_SQLITE=1` so there is nothing to install. To use Postgres instead, comment that line out and set the `POSTGRES_*` values.

Note on migrations: this repo now contains real migration files (`core/0001_initial.py`, `spotify/0001_initial.py`). If your existing database has tables from before these migrations existed, the cleanest path in development is to start from a fresh database.

### 2. Spotify app

Create an app at <https://developer.spotify.com/dashboard>, then:

1. Copy the Client ID and Client Secret into `backend/.env`.
2. Add this exact Redirect URI in the dashboard: `http://127.0.0.1:5173/spotify/callback` — Spotify requires a loopback IP (`127.0.0.1`, not `localhost`) or HTTPS.

Without credentials the app still runs — writing, the library, and privacy all work; only search and the listening rails need Spotify.

### 3. Frontend

```bash
cd music-frontend
npm install
npm run dev
```

Open **http://127.0.0.1:5173** (use `127.0.0.1`, not `localhost`, so the Spotify redirect returns to the right origin).

## API overview

| Endpoint | What it does |
|---|---|
| `POST /api/users/signup/` | Create an account; returns JWTs immediately |
| `POST /api/token/`, `/api/token/refresh/` | Sign in / refresh |
| `GET /api/me/home/` | Username, Spotify status, recently played, top artists, entry count — degrades gracefully if Spotify is missing |
| `GET/POST/PATCH/DELETE /api/entries/` | Your moments (always scoped to you). Create with `song_data` or `album_data` objects; each moment is filed into its room automatically |
| `POST /api/rooms/enter/` | Step into your room with a record (created on first visit); returns the room with its dated timeline |
| `GET /api/rooms/` · `PATCH /api/rooms/<id>/` | Your rooms by recent activity · rename a room |
| `GET /api/music/<album\|song>/<spotify_id>/entries/` | Entries people have opened for a record (anonymous ones carry no author) |
| `GET /api/spotify/login/ → POST callback/` | OAuth with signed `state` (CSRF-protected) |
| `GET /api/spotify/search/?q=` | Artists, tracks, and albums; uses the user token or falls back to an app token |
| `GET /api/spotify/artist/<id>/` | Artist, top tracks, discography |
| `GET /api/spotify/album/<id>/` | Album with tracklist |
| `POST /api/ai/track-insights/` | AI liner notes for a song/album (needs `ANTHROPIC_API_KEY`; cached server-side) |
| `GET/PATCH /api/users/me/` | Profile incl. `default_privacy` — chosen once at first save, changeable any time |
| `GET/POST /api/keepsakes/` · `DELETE /api/keepsakes/<entry_id>/` | "Stayed with me" — private bookmarks of others' opened moments |
| `GET /api/u/<username>/entries/` | A person's open door (named-public moments only) |
| `GET /api/me/export/` | Your whole journal as one markdown download |
| `DELETE /api/spotify/disconnect/` | Forget Spotify tokens |

Moments can carry a **voice note**: POST `/api/entries/` as multipart with an `audio` file (≤ ~3 min) and `song_data`/`album_data` as a JSON string. Voice notes play inline everywhere the moment appears, including public walls. Media is stored under `backend/media/` in development.

Privacy is a three-state field on every entry — `private` (default), `anonymous`, `public` — and changing it is always allowed, in both directions.

## Where things live

- `backend/spotify/services.py` — the only file that talks to Spotify: token refresh, app-token fallback, timeouts, error handling.
- `music-frontend/src/lib/palette.js` — extracts an accent color from cover art so every entry is lit by its record.
- `music-frontend/src/lib/shareCard.js` — composes an entry into a downloadable image (art + words, quiet footer).
- `music-frontend/src/api.js` — auth header + automatic token refresh; a page reload never logs you out.

## Feature ideas

See `FEATURES.md` for the roadmap of proposed features and the reasoning behind them.

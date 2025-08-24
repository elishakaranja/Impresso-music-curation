# Passion Project: Music App (Gemini Context)

## Project Vision
- Build a **music-centered web app** with a modern React frontend and Django backend.
- Provide discovery, inspiration, and exploration — not just playlists.
- Start with a **lean MVP** and layer features iteratively — maintain fast progress and avoid overbuilding.

## Core Personas
- **Casual Listener**: Wants fun, easy browsing; just hit play and enjoy.
- **Deep Explorer**: Seeks lyrics, background info, meanings — likes to go deeper.
- **Audio/Vibe Curator**: Values vibe, instrumentation, genre, message; contributes tags and annotations.

## Core Values
1. **MVP-first approach**: Prioritize must-have features; ship fast.
2. **Comprehensible code**: Write code that’s clear, well-explained, and modular.
3. **Explain-as-you-go teaching**: Every step should be explained like we're coding together — not just copy-paste.
4. **Context persistence**: Gemini should always keep the project context alive across sessions.
5. **Flexible guidance**: Instructions should help, but accept changes; avoid rigid or broken suggestions.
6. **Progress over perfection**: It's for fun, so avoid perfection paralysis — ship, iterate, refine.

## Development Phases (MVP Roadmap)

### Phase 0 – Setup (complete)
- Django + DRF backend setup  
- React (Vite) frontend scaffold  
- `/api/ping/` endpoint

### Phase 1 – Authentication (complete)
- JWT authentication (signup, login, protected routes)  
- React forms for signup and login  
- Token storage, protected endpoint access

### Phase 2 – Core Music Features (ongoing)
- **Models**:  
  - `Album`: title, artist, release_date, cover_url, timestamps  
  - `Song`: foreignkey→Album, title, artist, genre, vibe, message, duration_seconds, track_number, timestamps  
- **API Views**:  
  - `AlbumListCreateAPIView`, `AlbumDetailAPIView`  
  - `SongListCreateAPIView`, `SongDetailAPIView` (with filters genre/vibe/q/album)  
- **Serializers** for Album and Song  
- **Routes**: under `/api/albums/` and `/api/songs/`

### Future Phases (optional/future)
- Curator tagging and vibe annotation
- User profiles and preferences  
- Comments, favorites, playlist features  
- UI polish, Tailwind integration, animations  
- Deploy backend (+Admin) on Railway/Heroku, frontend on Vercel/Netlify  
- Real music API integration (Spotify, etc.)

## Technical Principles
- **Folder structure** (simplified):
- **No `ViewSet` + Router** — use explicit generics + manual URLs for clarity and startup speed.
- **Testing via Thunder Client**: Use correct endpoints `/api/albums/` and `/api/songs/` with JWT headers. Avoid hitting root URL mistakes.
- **CORS** already enabled (`localhost:5173`), so frontend can fetch from backend seamlessly.

## How to Talk to Gemini (Guidelines)
- Always reference **MVP phase** (e.g. “we’re in Phase 2 right now”).
- When giving code, prefer **small, explained chunks**.  
- On errors, diagnose quickly, explain root cause, and suggest fix.
- If something is large or risky, recommend reading a resource or opening a new chat.
- Keep context alive — you’re the music app architect, Gemini is your coach and pair-programmer.
- Allow changes — don’t assume static code, adapt based on user input.

---


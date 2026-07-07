# Impresso — Experience Plan

*What you described has a name: right now Impresso stores* entries. *What you want is a* relationship *— you and a song, meeting again and again over time, in a place that remembers. Everything below builds toward that, without breaking the private-first spine.*

---

## The core idea: Rooms

**A Room is your private place with one song or album.** Click a song anywhere — an album page, search, recently played — and you don't land on a blank editor. You step into *your room with that song*: the art fills the space, the record colors the walls, and everything you've ever written or said about it is there, dated, newest first. At the top, a composer: *"what about today?"*

This solves four of your asks with one concept:

- **Intimacy** — the room *is* "me and the song." One subject, your history with it, nothing else.
- **Many entries over time** — an entry becomes a *moment* in the room's timeline. Feel one way today, differently tomorrow; both are kept, both are dated.
- **Continuity** — search a song you wrote about in March, and you land in the same room: your old words are right there, and the composer is ready for new ones. Nothing is ever orphaned.
- **Naming** — a room can be renamed ("the drive home song", "post-exam anthem"). The name is yours and private; the song keeps its real title everywhere else.

### Data model (small, honest migration)

```
Room
  user          FK → User
  song / album  FK (one of the two, like entries today)
  title         CharField, blank      # your private name for this place
  created_at / last_moment_at
  unique_together: (user, song), (user, album)

JournalEntry (existing)
  + room        FK → Room
  # keeps its own privacy — opening one moment never opens your history
```

Data migration: for every existing entry, `get_or_create` its room and link it. No data lost, fully reversible.

### Endpoints

- `GET /api/rooms/` — your rooms, ordered by `last_moment_at` (this becomes the Library: a list of ongoing conversations, like a chat app's home).
- `GET /api/rooms/by-music/<kind>/<spotify_id>/` — the room for a song/album, **auto-created on first visit**, with its full timeline of moments. This is what a song click opens.
- `PATCH /api/rooms/<id>/` — rename.
- `POST /api/entries/` unchanged, plus `room` resolution server-side.

### The room screen

Left: art with ambient glow, real title + artist, your room name (tap to rename, pencil-quiet), the AI "story behind this" button. Right: the composer on top (rotating prompt, mood chips, keep button — exactly today's editor), then the timeline below: each moment a card with date, words (or voice), mood, and its own privacy pill. Long gaps get soft separators — *"four months later…"* — so re-reading feels like a story.

### Your timeline (the "like twitter" view)

`GET /api/moments/` — every moment across all rooms, reverse-chron, infinite scroll. A private feed of *you*: December you falling for a record, February you tired of it, June you coming back. Home links to it as **"your timeline."** It's Twitter's shape with Twitter's soul removed: no counts, no ranking, only chronology.

---

## Voice — speak instead of type

Two distinct modes, both belonging in the composer:

**1. Dictation (build first — free, no storage).** A mic toggle in the composer uses the browser's Web Speech API to stream your words into the textarea as you speak. You talk, words appear, you edit, you keep. Zero backend work, works today in Chrome. Fallback message on unsupported browsers.

**2. Voice notes (the real feature).** Hold-or-tap record → MediaRecorder captures webm/opus → waveform preview → keep. The moment stores audio instead of (or alongside) text.

```
JournalEntry
  + audio       FileField (MEDIA storage), blank
  + duration_s  int, null
```

- Timeline plays them inline with a small accent-colored player.
- Privacy works identically: an opened voice moment is playable on the record's public wall — a stranger's voice, quietly talking about a song you love, is the single most intimate social object this app could have.
- Needs: Django `MEDIA_ROOT/MEDIA_URL`, multipart upload, 3-minute cap, MP4/AAC fallback for Safari.
- Later: optional transcription (so voice moments are searchable), via Whisper API behind the same env-gating as insights.

---

## Social — consistent, and true to the guardrails

One rule makes the whole social layer coherent: **the public unit is the moment, never the person, and it always lives on the record's page.** No profiles to grow, no feed to farm. You meet others *through the music*, exactly where their feeling belongs.

- **The record's wall.** Album and artist pages get a "what people felt" section (API already exists — `/api/music/<kind>/<id>/entries/`; it just needs UI). Opened moments, dated, anonymous ones unnamed. Reading it feels like the pinboard in a listening bar.
- **"Stayed with me"** instead of likes. A quiet bookmark on any public moment — private to you, invisible to the writer, collected in a "stayed with you" shelf. The writer performs for no one; the reader still gets to keep what moved them. (Model: `Keepsake(user, entry)`, one endpoint, one shelf page.) This is also the seed for future discovery — "people moved by the same moments" — without ever building a scoreboard.
- **Your open door.** A user's public page shows only moments they opened *with their name*. It's a consequence of choices, not a growth surface.
- **Consistency contract:** everywhere a moment appears — your room, your timeline, a record's wall — it's the same card, same typography, same privacy pill behavior. One component, used three places.

---

## Stage-by-stage polish (smaller, high-feel wins)

| Stage | Improvement | How |
|---|---|---|
| Search | **"you have a room here"** badge on results you've written about | Backend annotates search results against your rooms — continuity made visible before you even click |
| Home | **"pick up where you left off"** rail of your recently active rooms | `GET /api/rooms/?limit=6`, cards with art + room name + "last written 3 weeks ago" |
| Home | Gentle memory nudges: *"you played this five times this week — the room is open"* | Cross-reference recently-played counts with rooms; render one card max, dismissible |
| Composer | `Cmd+Enter` to keep; draft indicator ("words safe") | Keyboard handler + subtle autosave tick |
| Share card | Include the date and room name — the Polaroid gets a caption | shareCard.js additions |
| Settings | A small settings page: change default privacy, disconnect Spotify, **export your journal** (markdown/JSON download) | Data dignity — your words are never hostage |
| Entry moments | Edit window for typos; "written at 1:43am" shown for late-night moments | `updated_at` already tracked |

---

## Build order (each phase ships whole)

1. ✅ **Rooms + timeline + continuity** — shipped. Migration, room screen, your-timeline view, rooms list, search badges.
2. ✅ **Voice** — shipped. Dictation (Web Speech) + voice notes (MediaRecorder, ≤3 min) with inline players everywhere, including public walls.
3. ✅ **Social surfaces** — shipped. "What people felt" walls on album pages, "stayed with me" keepsakes + shelf, `/u/username` open doors. One shared card component everywhere.
4. ✅ **Polish pass** — shipped. Heavy-rotation nudge (dismissible, session-quiet), rooms rail on home, settings page (default privacy, Spotify, markdown export, sign out), Cmd/Ctrl+Enter to keep, share-card date captions, small-hours timestamps.

Still open (deliberately): transcription of voice notes, gap separators tuning, and everything in FEATURES.md tiers.

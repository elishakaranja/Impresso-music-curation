# Impresso — Feature Recommendations

Every idea here passes the test from `feeling-design.md`: *does it serve the person writing alone, first?* None require likes, followers, streaks, or anyone else's attention. They're ordered by how much they deepen the core promise — helping people be less passive about what they listen to.

---

## Tier 1 — these make the product

### 1. The Second Listen
When you keep an entry, Impresso quietly remembers it. Thirty days later (or a season later — the interval can breathe), it offers a small ritual: *"a month ago, this song had you. read what you wrote, listen again, and add a line if anything's changed."* The postscript attaches beneath the original — same page, new layer. Over a year, an entry becomes sediment: what it meant then, what it means now.

This is the single strongest feature for "less passive listening," because it converts journaling from capture into **conversation with your past self**. Nobody else has this. Technically small: a `postscript` relation on JournalEntry and one gentle notification trigger.

### 2. First-Listen Mode
A listening ritual for an album you've never heard. You pick the record, the app dims everything to one screen per track — cover, title, a single input — and you leave one line per song as it plays, in real time. At the end, Impresso composes your notes into a "first-listen letter," kept like any entry. First listens are unrepeatable; this makes them collectible. It also produces the most re-readable artifact in the whole app: *what I thought before I knew the record.*

### 3. Marginalia — writing pinned to a moment
Not "thoughts on the song" but "thoughts at **2:41**, where the bridge breaks open." An entry can carry timestamped fragments alongside the main text. The share card gains a beautiful detail ("— at 2:41"), and re-reading with the song playing turns entries into a guided listen. Music memory is moment-shaped; this matches how people actually feel songs.

### 4. A Year Ago In This Room
The home screen occasionally surfaces a doorway instead of a prompt: *"a year ago tonight you were deep in this record"* — linking your old entry, cover art forward. Powered by entry dates plus listening history. Zero social pressure, pure memory. This is the retention feature that never guilt-trips: absence makes it *better*, because returning after six months means six months of doorways.

---

## Tier 2 — depth and texture

### 5. The Shelf
The library, reimagined: your entries rendered as album spines, each colored by its extracted palette, standing together like a record shelf. Your taste becomes a room you can look at. Scanning your own shelf — *"why is everything I wrote in March blue?"* — is self-knowledge no chart could give. (The palette extraction already exists; this is a view, not a system.)

### 6. Liner Notes Exchange
Once a month, opt-in: Impresso hands you **one** anonymous entry written by a stranger about a record *you also journaled about* — and offers yours, anonymized, to someone else. Not a feed, a letter. No replies, no profiles, no counts. It's the anonymous-public state doing what it was designed for: the shared field of feeling around a record, with zero social graph. The rarity is the point.

### 7. Unsent Letters
A special entry type: a letter to the artist, never sent. People already whisper "this record saved me" into the void; give the void a page. Framing changes writing — letters get a different honesty than notes. One field (`kind: note | letter`), one placeholder change ("dear…"), outsized emotional payoff.

### 8. What You Felt This Year
The private year-in-review, built from *your own words*, not stream counts: the moods you reached for by season, the record you kept returning to, three excerpts of your best writing, the artist you rediscovered. Composed as a sequence of palette-lit pages, downloadable like the share cards. Anti-Wrapped: nothing to post, unless you want to.

---

## Tier 3 — later, worth keeping in sight

- **Duet shelf** — one shared shelf with exactly one other person (a partner, a best friend). Not followers; a two-person journal club. The social layer at its most Impresso.
- **Sound postcards** — a share card that carries the 30-second preview: the image plus a link that plays. Words + sound as one object.
- **Mood constellations** — a private sky: entries as stars, positioned by mood and hour written. What do you reach for at 1am when you ache? Now you know.
- **Import your margins** — paste a tweet, note, or old text message into a backdated entry, so years of scattered music feelings finally live in one room.

---

## Two things I'd deliberately *not* build

- **Comments** (Phase 2 of the original plan). Even kind comments turn open entries into performances awaiting review. The Liner Notes Exchange delivers the connection without the stage. Revisit only if users beg.
- **Likes, even with hidden counts.** The design doc already asks whether they earn their place. They don't: a private "this stayed with me" bookmark gives readers the same gesture without building a scoreboard for writers.

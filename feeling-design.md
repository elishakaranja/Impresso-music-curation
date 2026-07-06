# Impresso — Designing the Feeling

*A product & emotional design doc. No code here. This is about what Impresso should make a person feel, and the design rules that protect that feeling as the app grows.*

---

## The one-sentence stance

**Impresso is a private journal about music that can choose to open — never a sharing feed that grudgingly allows privacy.**

Those are opposite defaults, and they build opposite apps. Everything below is downstream of this single choice. Your code already commits to it: `JournalEntry.is_public` defaults to `False`. Hold onto that line like it's load-bearing, because it is.

The test for every future feature: *Does this serve the person writing alone, first? Does the social layer sit on top of solitude, or does it start to replace it?* If a feature only makes sense in a world where people are performing for an audience, it belongs in a different app.

---

## Who this is for, emotionally

The person opening Impresso has just felt something about a song and has nowhere good to put it. They are not trying to grow a following. They might be a little protective of their taste. They want:

- A calm place to write that won't judge or rank them.
- The cover art and the moment to feel *kept*, like a Polaroid.
- The *option* — not the obligation — to let someone else see it.
- Over time, to understand their own taste better instead of drifting through it passively.

Design for that person. The "creator" who wants reach is welcome, but they are a guest in a quiet house, not the reason the house exists.

---

## The two states of an entry, and the moment between them

An entry has a private life and, sometimes, a public one. The design work is almost entirely in the **moment between** — making something public.

**Principle: writing and sharing are two separate moments, never the same gesture.**

You write in a space that visibly belongs only to you. Later — minutes or months — you may decide to open one entry. That decision is its own small, deliberate, *reversible* act with its own screen and its own breath. Publishing should never be the default action of the "Save" button. The blank page should never carry a hint of an audience.

Concretely, three privacy states rather than two:

1. **Private** (default) — only you. This is home.
2. **Anonymous public** — the writing is visible on the album/song page, attributed to no one. This is the bridge for the person who wants to *give* their words to the world but isn't ready to attach their name. It directly serves the "safe to share" person you described.
3. **Public** — visible with your name.

Anonymous-public is the quietly radical option. Most platforms don't offer it because it doesn't build a social graph. But it's exactly the relief valve your vision needs: you can contribute to the shared field of feeling around a record without exposing yourself.

**Make-public should always be undoable, with no penalty and no announcement.** Pulling an entry back to private is a normal, dignified action — not "deleting," not a confession of cold feet. If un-sharing feels like a loss of status, you've built status, and status is the enemy here.

---

## Warm nudges without pressure — the hardest part, and where most apps betray their users

You named this yourself: encouraging sharing is the hard, slightly dangerous part. Here is the line that keeps it warm.

**Nudge toward *writing and remembering*. Almost never toward *posting*.**

A nudge that says *"3 people would love to read this — share it?"* converts a private feeling into social pressure. A nudge that says *"You've played this album three times this week — anything you want to remember about it?"* invites reflection and asks nothing of anyone else. The first grows a metric. The second grows a person. Choose the second by default.

Rules for every notification Impresso ever sends:

- **It points at a feeling or a memory, not at an audience.** Triggered by *your* listening, surfaced for *your* benefit.
- **It is never guilt-shaped.** No streaks to break, no "you haven't written in 5 days," no "your friends are sharing." Absence is allowed. Silence is allowed.
- **It is rare and well-timed.** A few good nudges a month beat a daily drip. Frequency should taper if ignored, not escalate.
- **It is always dismissible in one tap, and dismissal teaches the app.**
- **Its tone is a thoughtful friend, not a growth team.** Lowercase, unhurried, specific to the music.

Good triggers (all derived from Spotify listening data, all about the person):

- An album played start-to-finish for the first time.
- A song on heavy repeat this week.
- An artist returned to after a long absence ("you hadn't played them since winter").
- A late-night listening session (people feel more, late).
- An anniversary: *"a year ago you were deep in this record."*

Where sharing *is* gently surfaced, frame it as generosity, not performance: *"if you ever want, your words could sit alongside this album for someone who loves it too."* Offered once, softly, never nagged.

---

## Album art as the emotional anchor

The cover is not a thumbnail. It is the *page*. Your instinct here is right and it should drive the whole visual system.

- **The entry composes around the art.** Cover large and present; the writing lives with it like a caption to a photograph that matters.
- **Let the cover color the room.** Extract the dominant palette from the artwork and use it as the ambient background/accent for that entry. Every entry then looks and feels like the record it's about — no two pages alike. (This is the most literal version of "use the data to make their experience better," and it's cheap to do.)
- **The shareable image is the art + your words as one beautiful object** — something a person is a little proud to post elsewhere precisely because it's lovely, not because it's branded. The app link is a quiet footer, not a watermark across the face.
- **Motion is gentle.** Art can breathe — slow, never flashy. The feeling is a listening room, not a feed.

---

## Using Spotify data generously, always in service of feeling

You wanted to use *all* the data you can to make the experience better. The discipline is: every piece of data should reduce friction or deepen meaning — never become a number the user is measured by.

- **Beat the blank page.** Recently-played and top artists seed the home screen so there's always something one tap from a thought. The blank page is the enemy of journaling; pre-load it with *their* music.
- **Mood-aware prompts.** Spotify's audio features (valence, energy, tempo) can quietly shape a prompt — a low-valence, slow track might invite *"what was this evening like?"* rather than a generic *"add a note."* The prompt meets the music's mood.
- **Listening history as memory, not metrics.** Surface "a year ago," "your most-returned-to album this season" — as doorways into reflection, never as a scoreboard.
- **Reflection loops → less passive taste.** A personal, private year-in-review built from journal entries *and* listening: not "you streamed X minutes," but "here's what you actually felt about the music this year." This is where "be less passive about their taste" becomes real — it's self-knowledge, generated only for them.

---

## Discovery from feeling, not from popularity

The long-term payoff you hinted at — helping people discover music they love — should grow out of *writing*, not likes.

When social arrives, surface music through the **resonance of what people wrote**, not through vote counts. "People who wrote about this record the way you do also kept returning to…" is a recommendation built on feeling. A like button is a recommendation built on reflex. Your plan already hides the like count — good; consider whether likes need to exist at all, or whether a quieter signal (a private "this stayed with me" save) serves discovery without creating a popularity contest.

---

## What Impresso is deliberately *not* (the guardrails)

Write these down so a future feature request can be measured against them:

- **No public like counts, follower counts, or anything that turns expression into a scoreboard.**
- **No streaks or guilt mechanics.** Coming back should feel like returning to a journal, not feeding a pet.
- **No algorithmic outrage/engagement feed.** Calm over time-on-app.
- **No default-public anything.** Privacy is never opt-out.
- **No nudge that references other people's attention** to pressure you into posting.

If a feature requires breaking one of these to work, it's a signal the feature belongs to a different product.

---

## First run — making safety *visible*

A person's first entry sets their whole relationship to the app. They must be able to *see* that it's private, not just be told. Make the privacy state obvious and reassuring on the very first write — a small, clear "only you can see this" that isn't anxious about it. Trust is built in the first thirty seconds, and it's built by showing, not claiming.

---

## How this maps to where the code already is

- `JournalEntry.is_public = False` → **the spine.** Keep it. The anonymous-public state would be a small addition (e.g., a privacy enum rather than a boolean) when you're ready.
- `Album.cover_art_url`, `Song.preview_url` → the raw material for the **art-forward UI** and **palette extraction**; the data's already cached on journal.
- `SpotifyToken` + the OAuth flow → the pipe for **recently-played / top-artists / audio-features**, which power both the blank-page-beating home screen and every warm nudge.
- Plan's "hidden like count" → already aligned with **no scoreboard**; the open question is whether likes earn their place at all.
- *Not yet built:* the privacy-state UI beyond the boolean, the make-public moment, the notification system, palette extraction, the shareable image. These are the next places the *feeling* gets designed, so they're worth treating as design problems before code problems.

---

## A few open questions worth deciding before building further

1. **Anonymous-public — in or out for v1?** It's the truest expression of "safe to share," but it adds a state to model and moderate.
2. **Do likes exist at all,** or is the quietest signal a private save?
3. **The first nudge a user ever gets — what does it say?** Getting that one line right is most of the philosophy in practice.
4. **Year-in-review / reflection** — a v1 hook to make journaling feel rewarding early, or a later reward once there's history to draw on?

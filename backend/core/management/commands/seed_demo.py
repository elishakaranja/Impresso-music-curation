"""
Seed a demo companion: june, a fictional early user with a year of moments.

Why she exists: rooms, timelines, gap separators, walls, and keepsakes only
show their character with *history*, and history takes months to grow.
june gives you all of it in one command.

She writes about the music YOU have already journaled (so her opened moments
appear on walls you'll actually visit), plus one record of her own. Some of
her moments are open, some anonymous, some private — so every surface of the
app has something to show.

    USE_SQLITE=1 python manage.py seed_demo      # or without USE_SQLITE for Postgres

Sign in as her:  june / june-demo-2026
Run it again any time — it won't duplicate her.
"""
from datetime import timedelta

from django.contrib.auth.models import User
from django.core.management.base import BaseCommand
from django.utils import timezone

from core.models import Album, JournalEntry, Room, Song

# (days_ago, mood, privacy, text) — spread to trigger "months earlier" separators.
MOMENT_ARCS = [
    [
        (430, "wonder", "public", "first listen on a night bus, window seat. i remember thinking: oh no. this one's going to live with me."),
        (395, "ache", "anonymous", "played it after the phone call. it knew things about that evening that i didn't say out loud to anyone."),
        (160, "calm", "public", "months later and it's a different song entirely. softer. or maybe i am."),
        (12, "nostalgia", "private", "came back just to check on it. still here. still mine."),
    ],
    [
        (300, "fire", "public", "the drums come in and i swear the whole room changes temperature."),
        (90, "joy", "anonymous", "cleaning the house at full volume. this is what sundays are for."),
        (3, "joy", "public", "still undefeated."),
    ],
    [
        (210, "ache", "anonymous", "someone i love showed me this and now i can't hear it without hearing them."),
        (45, "calm", "private", "quieter now. in a good way."),
    ],
]

FICTIONAL = {
    "album": {
        "spotify_id": "demo-album-blue-hours",
        "name": "Blue Hours",
        "artist": "The Quiet Assembly",
    },
    "song": {
        "spotify_id": "demo-song-porchlight",
        "name": "Porchlight",
        "artist": "The Quiet Assembly",
    },
}


class Command(BaseCommand):
    help = "Create 'june', a demo user with a year of moments across your cached music."

    def handle(self, *args, **options):
        june, created = User.objects.get_or_create(
            username="june", defaults={"email": "june@example.com"}
        )
        if created:
            june.set_password("june-demo-2026")
            june.save()

        if Room.objects.filter(user=june).exists():
            self.stdout.write(self.style.WARNING("june is already here — nothing to do."))
            return

        # Prefer music you've actually journaled, so her open moments land on
        # walls you'll visit. Fall back to one fictional record.
        songs = list(Song.objects.all()[: len(MOMENT_ARCS)])
        if not songs:
            album = Album.objects.create(**FICTIONAL["album"])
            songs = [Song.objects.create(album=album, **FICTIONAL["song"])]

        now = timezone.now()
        total = 0
        for song, arc in zip(songs, MOMENT_ARCS):
            room = Room.objects.create(user=june, song=song)
            latest = None
            for days_ago, mood, privacy, text in arc:
                when = now - timedelta(days=days_ago, hours=3)
                entry = JournalEntry.objects.create(
                    user=june,
                    room=room,
                    song=song,
                    album=song.album,
                    content=text,
                    mood=mood,
                    privacy=privacy,
                )
                # auto_now_add wins on create; backdate explicitly.
                JournalEntry.objects.filter(pk=entry.pk).update(
                    created_at=when, updated_at=when
                )
                latest = when if latest is None or when > latest else latest
                total += 1
            room.last_moment_at = latest
            room.save(update_fields=["last_moment_at"])

        self.stdout.write(self.style.SUCCESS(
            f"june has moved in: {total} moments across {len(songs)} room(s), "
            f"spanning about {MOMENT_ARCS[0][0][0]} days."
        ))
        self.stdout.write("sign in as her:  june / june-demo-2026")
        self.stdout.write(
            "her opened moments now sit on the walls of albums you've journaled — "
            "go look, and try keeping one."
        )

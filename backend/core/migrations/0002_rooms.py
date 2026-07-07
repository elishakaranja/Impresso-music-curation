"""
Rooms: every entry becomes a dated moment inside a per-user, per-record room.
Existing entries are backfilled into their rooms — nothing is lost.
"""
from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


def backfill_rooms(apps, schema_editor):
    Room = apps.get_model("core", "Room")
    JournalEntry = apps.get_model("core", "JournalEntry")

    for entry in JournalEntry.objects.order_by("created_at").iterator():
        if entry.song_id:
            room, _ = Room.objects.get_or_create(user_id=entry.user_id, song_id=entry.song_id)
        elif entry.album_id:
            room, _ = Room.objects.get_or_create(user_id=entry.user_id, album_id=entry.album_id)
        else:
            continue
        entry.room_id = room.id
        entry.save(update_fields=["room"])
        if room.last_moment_at is None or entry.created_at > room.last_moment_at:
            room.last_moment_at = entry.created_at
            room.save(update_fields=["last_moment_at"])


class Migration(migrations.Migration):

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ("core", "0001_initial"),
    ]

    operations = [
        migrations.CreateModel(
            name="Room",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("title", models.CharField(blank=True, max_length=120)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("last_moment_at", models.DateTimeField(blank=True, null=True)),
                ("album", models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, related_name="rooms", to="core.album")),
                ("song", models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, related_name="rooms", to="core.song")),
                ("user", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="rooms", to=settings.AUTH_USER_MODEL)),
            ],
            options={
                "ordering": ["-last_moment_at"],
            },
        ),
        migrations.AddConstraint(
            model_name="room",
            constraint=models.UniqueConstraint(
                condition=models.Q(("song__isnull", False)),
                fields=("user", "song"),
                name="uniq_room_user_song",
            ),
        ),
        migrations.AddConstraint(
            model_name="room",
            constraint=models.UniqueConstraint(
                condition=models.Q(("album__isnull", False)),
                fields=("user", "album"),
                name="uniq_room_user_album",
            ),
        ),
        migrations.AddField(
            model_name="journalentry",
            name="room",
            field=models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, related_name="moments", to="core.room"),
        ),
        migrations.RunPython(backfill_rooms, migrations.RunPython.noop),
    ]

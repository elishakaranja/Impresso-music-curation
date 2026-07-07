"""
Privacy boundary tests — the promises Impresso must never break:

  1. Private moments are visible to their author and nobody else, anywhere.
  2. Anonymous moments never reveal their author.
  3. Un-sharing works instantly and completely (walls, shelves, everything).
  4. Nobody can touch another person's journal.

Run with:  USE_SQLITE=1 python manage.py test core
"""
from django.contrib.auth.models import User
from rest_framework.test import APITestCase

from core.models import JournalEntry, Room
from users.models import get_profile

SONG = {
    "spotify_id": "test-song-1",
    "name": "Test Song",
    "artist": "The Testers",
    "album": {
        "spotify_id": "test-album-1",
        "name": "Test Album",
        "artist": "The Testers",
        "cover_art_url": "",
    },
}


class ImpressoAPITestCase(APITestCase):
    def setUp(self):
        self.ana = User.objects.create_user("ana", password="pw-ana-123456")
        self.ben = User.objects.create_user("ben", password="pw-ben-123456")

    def keep_moment(self, user, privacy=None, content="a few words", song=SONG):
        """POST a moment as `user`; returns the response."""
        self.client.force_authenticate(user)
        payload = {"content": content, "song_data": song}
        if privacy is not None:
            payload["privacy"] = privacy
        return self.client.post("/api/entries/", payload, format="json")


class PrivacyBoundaryTests(ImpressoAPITestCase):
    def test_private_moments_never_appear_on_walls(self):
        self.keep_moment(self.ana, privacy="private")
        self.client.force_authenticate(None)
        res = self.client.get(f"/api/music/song/{SONG['spotify_id']}/entries/")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.data, [])

    def test_anonymous_moments_carry_no_author(self):
        self.keep_moment(self.ana, privacy="anonymous")
        self.client.force_authenticate(None)
        res = self.client.get(f"/api/music/song/{SONG['spotify_id']}/entries/")
        self.assertEqual(len(res.data), 1)
        self.assertIsNone(res.data[0]["author"])

    def test_public_moments_carry_their_author(self):
        self.keep_moment(self.ana, privacy="public")
        self.client.force_authenticate(None)
        res = self.client.get(f"/api/music/song/{SONG['spotify_id']}/entries/")
        self.assertEqual(res.data[0]["author"], "ana")

    def test_open_door_shows_only_named_public_moments(self):
        self.keep_moment(self.ana, privacy="public", content="named")
        self.keep_moment(self.ana, privacy="anonymous", content="unnamed")
        self.keep_moment(self.ana, privacy="private", content="mine alone")
        self.client.force_authenticate(None)
        res = self.client.get("/api/u/ana/entries/")
        self.assertEqual(len(res.data), 1)
        self.assertEqual(res.data[0]["content"], "named")

    def test_nobody_can_read_or_edit_someone_elses_moment(self):
        entry_id = self.keep_moment(self.ana, privacy="public").data["id"]
        self.client.force_authenticate(self.ben)
        self.assertEqual(self.client.get(f"/api/entries/{entry_id}/").status_code, 404)
        self.assertEqual(
            self.client.patch(
                f"/api/entries/{entry_id}/", {"privacy": "private"}, format="json"
            ).status_code,
            404,
        )
        self.assertEqual(self.client.delete(f"/api/entries/{entry_id}/").status_code, 404)

    def test_timeline_is_only_your_own(self):
        self.keep_moment(self.ana, privacy="public")
        self.client.force_authenticate(self.ben)
        res = self.client.get("/api/entries/")
        self.assertEqual(res.data["results"], [])

    def test_moment_needs_words_or_voice(self):
        res = self.keep_moment(self.ana, content="   ")
        self.assertEqual(res.status_code, 400)


class DefaultPrivacyTests(ImpressoAPITestCase):
    def test_private_is_the_default_when_nothing_is_set(self):
        res = self.keep_moment(self.ana)  # no privacy sent, no profile default
        self.assertEqual(res.data["privacy"], "private")

    def test_profile_default_applies_when_privacy_omitted(self):
        profile = get_profile(self.ana)
        profile.default_privacy = "anonymous"
        profile.save()
        res = self.keep_moment(self.ana)
        self.assertEqual(res.data["privacy"], "anonymous")

    def test_explicit_privacy_beats_profile_default(self):
        profile = get_profile(self.ana)
        profile.default_privacy = "public"
        profile.save()
        res = self.keep_moment(self.ana, privacy="private")
        self.assertEqual(res.data["privacy"], "private")


class KeepsakeTests(ImpressoAPITestCase):
    def test_cannot_keep_private_moments_or_your_own(self):
        private_id = self.keep_moment(self.ana, privacy="private").data["id"]
        own_id = self.keep_moment(self.ben, privacy="public").data["id"]

        self.client.force_authenticate(self.ben)
        self.assertEqual(
            self.client.post("/api/keepsakes/", {"entry": private_id}, format="json").status_code,
            400,
        )
        self.assertEqual(
            self.client.post("/api/keepsakes/", {"entry": own_id}, format="json").status_code,
            400,
        )

    def test_unsharing_removes_a_moment_from_every_shelf(self):
        entry_id = self.keep_moment(self.ana, privacy="public").data["id"]

        self.client.force_authenticate(self.ben)
        res = self.client.post("/api/keepsakes/", {"entry": entry_id}, format="json")
        self.assertEqual(res.status_code, 201)
        self.assertEqual(len(self.client.get("/api/keepsakes/").data), 1)

        # ana quietly pulls the moment back home…
        self.client.force_authenticate(self.ana)
        self.client.patch(f"/api/entries/{entry_id}/", {"privacy": "private"}, format="json")

        # …and it is gone from ben's shelf. Privacy always wins.
        self.client.force_authenticate(self.ben)
        self.assertEqual(self.client.get("/api/keepsakes/").data, [])


class RoomTests(ImpressoAPITestCase):
    def test_moments_about_one_song_share_one_room(self):
        self.keep_moment(self.ana, content="first visit")
        self.keep_moment(self.ana, content="second visit")
        rooms = Room.objects.filter(user=self.ana)
        self.assertEqual(rooms.count(), 1)
        self.assertEqual(rooms.first().moments.count(), 2)

    def test_entering_a_room_is_idempotent(self):
        self.client.force_authenticate(self.ana)
        payload = {"kind": "song", "song_data": SONG}
        first = self.client.post("/api/rooms/enter/", payload, format="json")
        second = self.client.post("/api/rooms/enter/", payload, format="json")
        self.assertEqual(first.data["id"], second.data["id"])

    def test_rooms_are_private_to_their_owner(self):
        self.keep_moment(self.ana)
        room_id = Room.objects.get(user=self.ana).id
        self.client.force_authenticate(self.ben)
        self.assertEqual(self.client.get(f"/api/rooms/{room_id}/").status_code, 404)

    def test_entry_response_includes_its_room(self):
        res = self.keep_moment(self.ana)
        self.assertEqual(res.data["room"], Room.objects.get(user=self.ana).id)
        self.assertEqual(JournalEntry.objects.get(id=res.data["id"]).room_id, res.data["room"])

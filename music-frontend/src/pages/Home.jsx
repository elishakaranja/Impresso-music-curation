/**
 * Home beats the blank page: your recent listening is one tap from a thought.
 * Renders fully whether or not Spotify is connected.
 */
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api";
import Cover from "../components/Cover";
import NavBar from "../components/NavBar";
import SearchBar from "../components/SearchBar";
import SpotifyConnect from "../components/SpotifyConnect";
import { greeting, stashSubject } from "../lib/utils";
import { resetAccent } from "../lib/palette";

/**
 * One gentle, dismissible memory nudge — pointed at a feeling, never an
 * audience. Dismissing it teaches it to stay quiet for that song.
 */
function HeavyRotationNudge({ tracks, onEnter }) {
  const candidate = (tracks || [])
    .filter((t) => (t.play_count || 1) >= 3)
    .sort((a, b) => (b.play_count || 0) - (a.play_count || 0))[0];
  const [dismissed, setDismissed] = useState(() =>
    candidate ? sessionStorage.getItem(`impresso.nudge.${candidate.spotify_id}`) : null
  );

  if (!candidate || dismissed) return null;

  const dismiss = () => {
    sessionStorage.setItem(`impresso.nudge.${candidate.spotify_id}`, "1");
    setDismissed("1");
  };

  return (
    <div className="card section" style={{ display: "flex", alignItems: "center", gap: 18, flexWrap: "wrap" }}>
      <Cover src={candidate.album?.cover_art_url} alt="" style={{ width: 56, height: 56, borderRadius: 10 }} />
      <div style={{ flex: 1, minWidth: 200 }}>
        <p style={{ margin: 0, fontFamily: "var(--serif)", fontSize: "1.05rem" }}>
          you've played <em>{candidate.name}</em> {candidate.play_count} times lately.
        </p>
        <p className="muted" style={{ margin: "4px 0 0", fontSize: "0.85rem" }}>
          anything you want to remember about it?
        </p>
      </div>
      <div style={{ display: "flex", gap: 12 }}>
        <button className="btn-ghost" onClick={() => onEnter(candidate)}>the room is open</button>
        <button className="btn-quiet" onClick={dismiss} aria-label="Dismiss">not now</button>
      </div>
    </div>
  );
}

export default function Home() {
  const [data, setData] = useState(null);
  const [rooms, setRooms] = useState([]);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    resetAccent();
    api
      .get("me/home/")
      .then((res) => setData(res.data))
      .catch(() => setError("We couldn't load your home just now — but your journal is safe."));
    api
      .get("rooms/")
      .then((res) => setRooms((res.data.results ?? res.data).slice(0, 8)))
      .catch(() => {});
  }, []);

  const enterRoom = (track) => {
    stashSubject({ ...track, kind: "song" });
    navigate("/room");
  };

  if (error) {
    return (
      <div className="page">
        <NavBar />
        <p className="muted">{error}</p>
      </div>
    );
  }
  if (!data) {
    return (
      <div className="page">
        <NavBar />
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div className="page">
      <NavBar />

      <header style={{ marginBottom: 40 }}>
        <h1 style={{ fontSize: "2.2rem" }}>
          {greeting()}, {data.username}
        </h1>
        <p className="muted" style={{ marginTop: 8 }}>
          {data.entry_count > 0
            ? `${data.entry_count} ${data.entry_count === 1 ? "entry" : "entries"} kept so far. anything on your mind today?`
            : "what's been living in your ears lately?"}
        </p>
      </header>

      <SearchBar />

      <HeavyRotationNudge tracks={data.recently_played} onEnter={enterRoom} />

      {!data.spotify_connected && (
        <div className="section">
          <SpotifyConnect />
        </div>
      )}

      {rooms.length > 0 && (
        <section className="section">
          <div className="section-head">
            <h2 style={{ fontSize: "1.3rem" }}>pick up where you left off</h2>
          </div>
          <div className="rail">
            {rooms.map((room) => {
              const music = room.song || room.album;
              const cover = room.song?.album?.cover_art_url || room.album?.cover_art_url;
              return (
                <Link key={room.id} to={`/room/${room.id}`} className="track-card">
                  <Cover src={cover} alt="" />
                  <div className="t-name">{room.title || music?.name}</div>
                  <div className="t-artist">
                    {room.moment_count} {room.moment_count === 1 ? "moment" : "moments"}
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {data.recently_played.length > 0 && (
        <section className="section">
          <div className="section-head">
            <h2 style={{ fontSize: "1.3rem" }}>recently played</h2>
            <span className="faint" style={{ fontSize: "0.8rem" }}>tap one to step into its room</span>
          </div>
          <div className="rail">
            {data.recently_played.map((track) => (
              <button key={track.spotify_id} className="track-card" onClick={() => enterRoom(track)}>
                <Cover src={track.album?.cover_art_url} alt={`${track.album?.name} cover`} />
                <div className="t-name">{track.name}</div>
                <div className="t-artist">{track.artist}</div>
              </button>
            ))}
          </div>
        </section>
      )}

      {data.top_artists.length > 0 && (
        <section className="section">
          <div className="section-head">
            <h2 style={{ fontSize: "1.3rem" }}>the ones you keep returning to</h2>
          </div>
          <div className="rail">
            {data.top_artists.map((artist) => (
              <Link key={artist.spotify_id} to={`/artist/${artist.spotify_id}`} className="artist-chip">
                <Cover src={artist.image_url} alt="" />
                {artist.name}
              </Link>
            ))}
          </div>
        </section>
      )}

      {data.spotify_connected && data.recently_played.length === 0 && (
        <p className="muted section">
          nothing from Spotify yet — play something, or search above for anything at all.
        </p>
      )}
    </div>
  );
}

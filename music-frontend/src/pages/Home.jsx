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

export default function Home() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    resetAccent();
    api
      .get("me/home/")
      .then((res) => setData(res.data))
      .catch(() => setError("We couldn't load your home just now — but your journal is safe."));
  }, []);

  const write = (track) => {
    stashSubject({ ...track, kind: "song" });
    navigate("/write");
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

      {!data.spotify_connected && (
        <div className="section">
          <SpotifyConnect />
        </div>
      )}

      {data.recently_played.length > 0 && (
        <section className="section">
          <div className="section-head">
            <h2 style={{ fontSize: "1.3rem" }}>recently played</h2>
            <span className="faint" style={{ fontSize: "0.8rem" }}>tap one to write about it</span>
          </div>
          <div className="rail">
            {data.recently_played.map((track) => (
              <button key={track.spotify_id} className="track-card" onClick={() => write(track)}>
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

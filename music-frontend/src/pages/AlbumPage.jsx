/** One record: cover forward, tracklist beside it, everything writable. */
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api";
import Cover from "../components/Cover";
import NavBar from "../components/NavBar";
import PublicMomentCard from "../components/PublicMomentCard";
import SongInsights from "../components/SongInsights";
import { applyAccent, extractAccent, resetAccent } from "../lib/palette";
import { useKeepsakes } from "../lib/useKeepsakes";
import { formatDuration, stashSubject } from "../lib/utils";

export default function AlbumPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [album, setAlbum] = useState(null);
  const [wall, setWall] = useState([]);
  const [error, setError] = useState("");
  const { keptIds, toggleKeep } = useKeepsakes();

  useEffect(() => {
    setAlbum(null);
    setWall([]);
    api
      .get(`spotify/album/${id}/`)
      .then((res) => setAlbum(res.data))
      .catch(() => setError("Couldn't load this record just now."));
    api
      .get(`music/album/${id}/entries/`)
      .then((res) => setWall(res.data))
      .catch(() => {});
  }, [id]);

  const coverUrl = album?.cover_art_url;
  useEffect(() => {
    if (!coverUrl) return undefined;
    let alive = true;
    extractAccent(coverUrl).then((accent) => alive && applyAccent(accent));
    return () => {
      alive = false;
      resetAccent();
    };
  }, [coverUrl]);

  const writeAlbum = () => {
    stashSubject({
      kind: "album",
      spotify_id: album.spotify_id,
      name: album.name,
      artist: album.artist,
      cover_art_url: album.cover_art_url,
      release_date: album.release_date,
    });
    navigate("/room");
  };

  const writeTrack = (track) => {
    stashSubject({
      kind: "song",
      spotify_id: track.spotify_id,
      name: track.name,
      artist: track.artist,
      duration_ms: track.duration_ms,
      preview_url: track.preview_url,
      album: {
        spotify_id: album.spotify_id,
        name: album.name,
        artist: album.artist,
        cover_art_url: album.cover_art_url,
        release_date: album.release_date,
      },
    });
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
  if (!album) {
    return (
      <div className="page">
        <NavBar />
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div className="page">
      <div className="ambient" aria-hidden="true" />
      <NavBar />

      <div className="editor-grid">
        <div>
          <div className="art-wrap">
            <Cover src={album.cover_art_url} alt={`${album.name} cover art`} />
          </div>
          <h1 style={{ marginTop: 26, fontSize: "1.7rem" }}>{album.name}</h1>
          <p className="muted" style={{ margin: "4px 0 0" }}>
            {album.artist}
            {album.release_date ? ` · ${album.release_date.slice(0, 4)}` : ""}
          </p>
          <button className="btn" style={{ marginTop: 22 }} onClick={writeAlbum}>
            step into this album's room
          </button>
          <div>
            <SongInsights kind="album" name={album.name} artist={album.artist} />
          </div>
        </div>

        <div>
          <div className="section-head" style={{ marginBottom: 8 }}>
            <h2 style={{ fontSize: "1.2rem" }}>tracklist</h2>
            <span className="faint" style={{ fontSize: "0.8rem" }}>tap a song to write about it</span>
          </div>
          <div className="row-list">
            {album.tracks?.map((track) => (
              <button key={track.spotify_id} className="row" onClick={() => writeTrack(track)}>
                <span className="row-num">{track.track_number}</span>
                <span className="row-main">
                  <span className="row-name">{track.name}</span>
                  <span className="row-sub">{track.artist}</span>
                </span>
                <span className="row-side">{formatDuration(track.duration_ms)}</span>
                <span className="row-write">write ↗</span>
              </button>
            ))}
          </div>

          {wall.length > 0 && (
            <section className="section">
              <div className="section-head">
                <h2 style={{ fontSize: "1.2rem" }}>what people felt here</h2>
                <span className="faint" style={{ fontSize: "0.8rem" }}>moments others chose to open</span>
              </div>
              <div className="timeline">
                {wall.map((entry) => (
                  <PublicMomentCard
                    key={entry.id}
                    entry={entry}
                    kept={keptIds.has(entry.id)}
                    onToggleKeep={toggleKeep}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

/** An artist's world: the songs people know, the records — each one tap from a thought. */
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api";
import Cover from "../components/Cover";
import NavBar from "../components/NavBar";
import { applyAccent, extractAccent, resetAccent } from "../lib/palette";
import { formatDuration, formatFollowers, stashSubject } from "../lib/utils";

export default function ArtistPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    setData(null);
    api
      .get(`spotify/artist/${id}/`)
      .then((res) => setData(res.data))
      .catch(() => setError("Couldn't load this artist just now."));
  }, [id]);

  const imageUrl = data?.artist?.image_url;
  useEffect(() => {
    if (!imageUrl) return undefined;
    let alive = true;
    extractAccent(imageUrl).then((accent) => alive && applyAccent(accent));
    return () => {
      alive = false;
      resetAccent();
    };
  }, [imageUrl]);

  const writeSong = (track) => {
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

  const { artist, top_tracks: topTracks, albums } = data;

  return (
    <div className="page">
      <div className="ambient" aria-hidden="true" />
      <NavBar />

      <header className="artist-hero">
        <div className="art-wrap" style={{ width: 168, flexShrink: 0 }}>
          <Cover src={artist.image_url} alt={artist.name} style={{ borderRadius: "50%", aspectRatio: "1" }} />
        </div>
        <div>
          <h1 style={{ fontSize: "2.6rem" }}>{artist.name}</h1>
          <p className="muted" style={{ marginTop: 6 }}>
            {artist.genres?.join(" · ")}
            {artist.genres?.length && artist.followers ? " — " : ""}
            {formatFollowers(artist.followers)}
          </p>
        </div>
      </header>

      {topTracks?.length > 0 && (
        <section className="section">
          <div className="section-head">
            <h2 style={{ fontSize: "1.3rem" }}>the songs people know</h2>
            <span className="faint" style={{ fontSize: "0.8rem" }}>tap one to write about it</span>
          </div>
          <div className="row-list">
            {topTracks.map((track, i) => (
              <button key={track.spotify_id} className="row" onClick={() => writeSong(track)}>
                <span className="row-num">{i + 1}</span>
                <Cover src={track.album?.cover_art_url} />
                <span className="row-main">
                  <span className="row-name">{track.name}</span>
                  <span className="row-sub">{track.album?.name}</span>
                </span>
                <span className="row-side">{formatDuration(track.duration_ms)}</span>
                <span className="row-write">write ↗</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {albums?.length > 0 && (
        <section className="section">
          <div className="section-head">
            <h2 style={{ fontSize: "1.3rem" }}>the records</h2>
          </div>
          <div className="grid-albums">
            {albums.map((album) => (
              <button
                key={album.spotify_id}
                className="track-card"
                style={{ flex: "none", width: "100%" }}
                onClick={() => navigate(`/album/${album.spotify_id}`)}
              >
                <Cover src={album.cover_art_url} alt={album.name} style={{ width: "100%", height: "auto", aspectRatio: "1" }} />
                <div className="t-name">{album.name}</div>
                <div className="t-artist">{album.release_date?.slice(0, 4)}</div>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

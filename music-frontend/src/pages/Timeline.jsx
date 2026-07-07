/**
 * Your timeline — every moment across every room, newest first.
 * A private feed of you: chronology without counts, ranking, or anyone else.
 */
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api";
import Cover from "../components/Cover";
import NavBar from "../components/NavBar";
import { privacyLabel } from "../components/PrivacyControl";
import { resetAccent } from "../lib/palette";
import { formatDate } from "../lib/utils";

export default function Timeline() {
  const [moments, setMoments] = useState([]);
  const [next, setNext] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    resetAccent();
  }, []);

  useEffect(() => {
    setLoading(true);
    api
      .get("entries/", { params: { page } })
      .then((res) => {
        const data = res.data.results ?? res.data;
        setMoments((prev) => (page === 1 ? data : [...prev, ...data]));
        setNext(res.data.next ?? null);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [page]);

  return (
    <div className="page" style={{ maxWidth: 720 }}>
      <NavBar />
      <header style={{ marginBottom: 36 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 16, flexWrap: "wrap" }}>
          <h1 style={{ fontSize: "2.2rem" }}>your timeline</h1>
          <Link to="/garden" className="muted" style={{ fontSize: "0.88rem" }}>
            🌱 see it as a garden
          </Link>
        </div>
        <p className="muted" style={{ marginTop: 8 }}>everything you've felt, in order. just for you.</p>
      </header>

      {moments.length === 0 && !loading && (
        <p className="muted">
          nothing here yet — find a song on <Link to="/home" style={{ textDecoration: "underline" }}>home</Link> and step into its room.
        </p>
      )}

      <div className="timeline">
        {moments.map((moment) => {
          const music = moment.song || moment.album;
          const cover = moment.song?.album?.cover_art_url || moment.album?.cover_art_url;
          return (
            <div key={moment.id} className="moment-card" style={{ cursor: "default" }}>
              <div className="moment-meta">
                <span>{formatDate(moment.created_at)}</span>
                {moment.mood && <span>· {moment.mood}</span>}
                <span title={privacyLabel(moment.privacy).title}>{privacyLabel(moment.privacy).icon}</span>
              </div>
              <Link to={`/room/${moment.room}`} className="moment-music">
                <Cover src={cover} alt="" />
                <span>
                  <span className="row-name">{music?.name}</span>
                  <span className="row-sub">{music?.artist}</span>
                </span>
              </Link>
              {moment.audio && <audio controls src={moment.audio} className="voice-player" />}
              {moment.content && (
                <Link to={`/entry/${moment.id}`}>
                  <p className="moment-text">{moment.content}</p>
                </Link>
              )}
            </div>
          );
        })}
      </div>

      {loading && <div className="spinner" />}
      {next && !loading && (
        <button className="btn-ghost" style={{ margin: "24px auto", display: "block" }} onClick={() => setPage((p) => p + 1)}>
          further back
        </button>
      )}
    </div>
  );
}

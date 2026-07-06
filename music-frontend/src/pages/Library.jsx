/** Your library — every entry, kept like Polaroids in a drawer. */
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api";
import Cover from "../components/Cover";
import NavBar from "../components/NavBar";
import { formatDate } from "../lib/utils";
import { resetAccent } from "../lib/palette";

const BADGES = {
  private: "● only you",
  anonymous: "◐ open, unnamed",
  public: "○ open",
};

export default function Library() {
  const [entries, setEntries] = useState(null);

  useEffect(() => {
    resetAccent();
    api.get("entries/").then((res) => setEntries(res.data.results ?? res.data)).catch(() => setEntries([]));
  }, []);

  return (
    <div className="page">
      <NavBar />
      <header style={{ marginBottom: 36 }}>
        <h1 style={{ fontSize: "2.2rem" }}>your library</h1>
        <p className="muted" style={{ marginTop: 8 }}>everything you've kept. yours first, always.</p>
      </header>

      {entries === null && <div className="spinner" />}

      {entries?.length === 0 && (
        <div className="card" style={{ textAlign: "center", padding: 48 }}>
          <p style={{ fontFamily: "var(--serif)", fontSize: "1.2rem", margin: 0 }}>nothing kept yet</p>
          <p className="muted" style={{ marginTop: 8 }}>
            find something on <Link to="/home" style={{ textDecoration: "underline" }}>home</Link> and write your first entry.
          </p>
        </div>
      )}

      <div style={{ display: "grid", gap: 16 }}>
        {entries?.map((entry) => {
          const music = entry.song || entry.album;
          const cover = entry.song?.album?.cover_art_url || entry.album?.cover_art_url;
          return (
            <Link key={entry.id} to={`/entry/${entry.id}`} className="entry-card">
              <Cover src={cover} alt="" />
              <div style={{ minWidth: 0 }}>
                <div style={{ display: "flex", gap: 14, alignItems: "baseline", flexWrap: "wrap" }}>
                  <span style={{ fontWeight: 600, fontSize: "0.95rem" }}>{music?.name}</span>
                  <span className="faint" style={{ fontSize: "0.8rem" }}>{music?.artist}</span>
                </div>
                <p className="e-excerpt" style={{ margin: "8px 0" }}>{entry.content}</p>
                <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
                  <span className="faint" style={{ fontSize: "0.75rem" }}>{formatDate(entry.created_at)}</span>
                  {entry.mood && <span className="faint" style={{ fontSize: "0.75rem" }}>{entry.mood}</span>}
                  <span className="privacy-badge">{BADGES[entry.privacy]}</span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

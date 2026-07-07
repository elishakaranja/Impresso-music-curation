/** Your shelf of other people's moments that stayed with you. Private, always. */
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api";
import NavBar from "../components/NavBar";
import PublicMomentCard from "../components/PublicMomentCard";
import { resetAccent } from "../lib/palette";

export default function Stayed() {
  const [items, setItems] = useState(null);

  useEffect(() => {
    resetAccent();
    api
      .get("keepsakes/")
      .then((res) => setItems(res.data))
      .catch(() => setItems([]));
  }, []);

  const release = async (entry) => {
    setItems((list) => list.filter((k) => k.entry.id !== entry.id));
    api.delete(`keepsakes/${entry.id}/`).catch(() => {});
  };

  return (
    <div className="page" style={{ maxWidth: 720 }}>
      <NavBar />
      <header style={{ marginBottom: 36 }}>
        <h1 style={{ fontSize: "2.2rem" }}>stayed with you</h1>
        <p className="muted" style={{ marginTop: 8 }}>
          other people's words that you kept. no one knows — not even them.
        </p>
      </header>

      {items === null && <div className="spinner" />}

      {items?.length === 0 && (
        <div className="card" style={{ textAlign: "center", padding: 48 }}>
          <p style={{ fontFamily: "var(--serif)", fontSize: "1.2rem", margin: 0 }}>nothing kept yet</p>
          <p className="muted" style={{ marginTop: 8 }}>
            when someone's words on an <Link to="/home" style={{ textDecoration: "underline" }}>album's wall</Link> move you, keep them here.
          </p>
        </div>
      )}

      <div className="timeline">
        {items?.map((keepsake) => (
          <PublicMomentCard
            key={keepsake.entry.id}
            entry={keepsake.entry}
            showMusic
            kept
            onToggleKeep={release}
          />
        ))}
      </div>
    </div>
  );
}

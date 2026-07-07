/** A person's open door: only what they chose to share with their name. */
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import api from "../api";
import NavBar from "../components/NavBar";
import PublicMomentCard from "../components/PublicMomentCard";
import { resetAccent } from "../lib/palette";
import { useKeepsakes } from "../lib/useKeepsakes";

export default function PublicProfile() {
  const { username } = useParams();
  const [entries, setEntries] = useState(null);
  const { keptIds, toggleKeep } = useKeepsakes();

  useEffect(() => {
    resetAccent();
    setEntries(null);
    api
      .get(`u/${username}/entries/`)
      .then((res) => setEntries(res.data))
      .catch(() => setEntries([]));
  }, [username]);

  return (
    <div className="page" style={{ maxWidth: 720 }}>
      <NavBar />
      <header style={{ marginBottom: 36 }}>
        <h1 style={{ fontSize: "2.2rem" }}>{username}</h1>
        <p className="muted" style={{ marginTop: 8 }}>what they've chosen to open.</p>
      </header>

      {entries === null && <div className="spinner" />}
      {entries?.length === 0 && <p className="muted">nothing opened yet.</p>}

      <div className="timeline">
        {entries?.map((entry) => (
          <PublicMomentCard
            key={entry.id}
            entry={entry}
            showMusic
            kept={keptIds.has(entry.id)}
            onToggleKeep={toggleKeep}
          />
        ))}
      </div>
    </div>
  );
}

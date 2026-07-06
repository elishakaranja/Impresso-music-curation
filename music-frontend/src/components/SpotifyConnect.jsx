/** A calm invitation to connect Spotify — never a blocker. */
import { useState } from "react";
import api, { apiError } from "../api";
import { useToast } from "./Toast";

export default function SpotifyConnect() {
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  const connect = async () => {
    setBusy(true);
    try {
      const res = await api.get("spotify/login/");
      window.location.assign(res.data.url);
    } catch (err) {
      toast(apiError(err, "Couldn't reach Spotify just now."));
      setBusy(false);
    }
  };

  return (
    <div className="card" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 20, flexWrap: "wrap" }}>
      <div>
        <h3 style={{ fontSize: "1.15rem" }}>bring your listening with you</h3>
        <p className="muted" style={{ margin: "6px 0 0", fontSize: "0.9rem", maxWidth: "42ch" }}>
          connect Spotify and the music you've been living with appears here, one tap from a thought.
        </p>
      </div>
      <button className="btn" onClick={connect} disabled={busy}>
        {busy ? "opening Spotify…" : "connect Spotify"}
      </button>
    </div>
  );
}

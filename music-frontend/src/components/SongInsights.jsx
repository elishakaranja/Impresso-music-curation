/**
 * "the story behind this" — AI liner notes, fetched on request only.
 * Never automatic: curiosity is invited, not pushed.
 */
import { useState } from "react";
import api, { apiError } from "../api";

export default function SongInsights({ name, artist, album, kind = "song" }) {
  const [state, setState] = useState("idle"); // idle | loading | done | error
  const [text, setText] = useState("");

  const fetchInsights = async () => {
    setState("loading");
    try {
      const res = await api.post("ai/track-insights/", { name, artist, album, kind });
      setText(res.data.insights);
      setState("done");
    } catch (err) {
      setText(apiError(err, "Couldn't fetch the story just now."));
      setState("error");
    }
  };

  if (!name || !artist) return null;

  if (state === "idle") {
    return (
      <button className="btn-ghost" style={{ marginTop: 18 }} onClick={fetchInsights}>
        ✦ the story behind this {kind}
      </button>
    );
  }
  if (state === "loading") {
    return (
      <p className="muted" style={{ marginTop: 18, fontSize: "0.88rem", fontStyle: "italic" }}>
        digging through the liner notes…
      </p>
    );
  }
  return (
    <div className="insights">
      {state === "error" ? <p className="muted" style={{ margin: 0 }}>{text}</p> : text}
      {state === "error" && (
        <button className="btn-quiet" style={{ marginTop: 8, fontSize: "0.82rem" }} onClick={fetchInsights}>
          try again
        </button>
      )}
    </div>
  );
}

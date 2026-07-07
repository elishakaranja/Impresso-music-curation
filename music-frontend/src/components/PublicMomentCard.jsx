/**
 * A moment someone chose to open — rendered identically everywhere it
 * appears (record walls, your keepsake shelf, a person's open door).
 * Anonymous moments say "someone". The only action is the quietest one:
 * "stayed with me", visible to no one but you.
 */
import { Link } from "react-router-dom";
import Cover from "./Cover";
import { formatDate } from "../lib/utils";

export default function PublicMomentCard({ entry, showMusic = false, kept, onToggleKeep }) {
  const music = entry.song || entry.album;
  const cover = entry.song?.album?.cover_art_url || entry.album?.cover_art_url;

  return (
    <div className="moment-card" style={{ cursor: "default" }}>
      <div className="moment-meta">
        {entry.mine ? (
          <span>you</span>
        ) : entry.author ? (
          <Link to={`/u/${entry.author}`} style={{ color: "var(--muted)" }}>{entry.author}</Link>
        ) : (
          <span>someone</span>
        )}
        <span>· {formatDate(entry.created_at)}</span>
        {entry.mood && <span>· {entry.mood}</span>}
      </div>

      {showMusic && music && (
        <div className="moment-music">
          <Cover src={cover} alt="" />
          <span>
            <span className="row-name">{music.name}</span>
            <span className="row-sub">{music.artist}</span>
          </span>
        </div>
      )}

      {entry.audio && <audio controls src={entry.audio} className="voice-player" />}
      {entry.content && <p className="moment-text">{entry.content}</p>}

      {!entry.mine && onToggleKeep && (
        <button
          className={`mood-chip ${kept ? "on" : ""}`}
          style={{ marginTop: 12 }}
          onClick={() => onToggleKeep(entry)}
        >
          {kept ? "✦ stayed with you" : "✧ this stayed with me"}
        </button>
      )}
    </div>
  );
}

/**
 * A kept entry, composed around its record — and the one place where the
 * private/open decision lives, deliberately apart from the writing moment.
 */
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api, { apiError } from "../api";
import Cover from "../components/Cover";
import NavBar from "../components/NavBar";
import { PrivacyMenu } from "../components/PrivacyControl";
import SongInsights from "../components/SongInsights";
import { useToast } from "../components/Toast";
import { applyAccent, extractAccent, resetAccent } from "../lib/palette";
import { downloadShareCard } from "../lib/shareCard";
import { formatDate } from "../lib/utils";

export default function EntryView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [entry, setEntry] = useState(null);
  const [missing, setMissing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    api
      .get(`entries/${id}/`)
      .then((res) => setEntry(res.data))
      .catch(() => setMissing(true));
  }, [id]);

  const coverUrl = entry?.song?.album?.cover_art_url || entry?.album?.cover_art_url;

  useEffect(() => {
    if (!coverUrl) return undefined;
    let alive = true;
    extractAccent(coverUrl).then((accent) => alive && applyAccent(accent));
    return () => {
      alive = false;
      resetAccent();
    };
  }, [coverUrl]);

  if (missing) {
    return (
      <div className="page">
        <NavBar />
        <p className="muted">that entry isn't here. <Link to="/library" style={{ textDecoration: "underline" }}>back to your library</Link></p>
      </div>
    );
  }
  if (!entry) {
    return (
      <div className="page">
        <NavBar />
        <div className="spinner" />
      </div>
    );
  }

  const music = entry.song || entry.album;

  const setPrivacy = async (privacy) => {
    if (privacy === entry.privacy || busy) return;
    setBusy(true);
    const previous = entry.privacy;
    setEntry({ ...entry, privacy }); // optimistic — the choice should feel instant
    try {
      await api.patch(`entries/${entry.id}/`, { privacy });
      toast(
        privacy === "private"
          ? "back home. only you can see this."
          : privacy === "anonymous"
            ? "opened, without your name."
            : "opened."
      );
    } catch (err) {
      setEntry({ ...entry, privacy: previous });
      toast(apiError(err, "Couldn't change that just now."));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    try {
      await api.delete(`entries/${entry.id}/`);
      toast("gone.");
      navigate("/library", { replace: true });
    } catch (err) {
      toast(apiError(err, "Couldn't delete just now."));
    }
  };

  const share = async () => {
    try {
      await downloadShareCard(entry);
    } catch {
      toast("Couldn't compose the image just now.");
    }
  };

  return (
    <div className="page">
      <div className="ambient" aria-hidden="true" />
      <NavBar />

      <div className="editor-grid">
        <div>
          <div className="art-wrap">
            <Cover src={coverUrl} alt={`${music?.name} cover art`} />
          </div>
          <h2 style={{ marginTop: 26, fontSize: "1.4rem" }}>{music?.name}</h2>
          <p className="muted" style={{ margin: "4px 0 0" }}>{music?.artist}</p>
          <p className="faint" style={{ fontSize: "0.8rem", marginTop: 14 }}>
            {formatDate(entry.created_at)}
            {entry.mood ? ` · ${entry.mood}` : ""}
          </p>
          {entry.room && (
            <p style={{ marginTop: 10 }}>
              <Link to={`/room/${entry.room}`} className="muted" style={{ fontSize: "0.85rem", textDecoration: "underline" }}>
                ← back to this room
              </Link>
            </p>
          )}
          <button className="btn-ghost" style={{ marginTop: 20 }} onClick={share}>
            save as image
          </button>
          <SongInsights
            kind={entry.song ? "song" : "album"}
            name={music?.name}
            artist={music?.artist}
            album={entry.song?.album?.name}
          />
        </div>

        <div>
          {entry.audio && <audio controls src={entry.audio} className="voice-player" style={{ marginBottom: 18 }} />}
          {entry.content ? (
            <p className="entry-body">{entry.content}</p>
          ) : (
            <p className="muted" style={{ fontStyle: "italic" }}>a voice note — press play.</p>
          )}

          <div className="section" style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <span className="eyebrow">who can see this</span>
            <PrivacyMenu value={entry.privacy} onChange={setPrivacy} busy={busy} />
          </div>

          <div className="section" style={{ display: "flex", gap: 24 }}>
            {confirmDelete ? (
              <>
                <span className="muted" style={{ fontSize: "0.9rem" }}>delete this entry forever?</span>
                <button className="btn-quiet danger" onClick={remove}>yes, delete</button>
                <button className="btn-quiet" onClick={() => setConfirmDelete(false)}>keep it</button>
              </>
            ) : (
              <button className="btn-quiet danger" onClick={() => setConfirmDelete(true)}>
                delete
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

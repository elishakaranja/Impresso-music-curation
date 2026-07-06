/**
 * The writing room. One record, your words, nothing else.
 *
 * Privacy is asked exactly once — at your very first save — and becomes
 * your default. After that, saving is a single quiet gesture; any entry
 * can be changed later with one tap on its page.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import api, { apiError } from "../api";
import Cover from "../components/Cover";
import NavBar from "../components/NavBar";
import { PrivacySheet, privacyLabel } from "../components/PrivacyControl";
import SongInsights from "../components/SongInsights";
import { useToast } from "../components/Toast";
import { applyAccent, extractAccent, resetAccent } from "../lib/palette";
import {
  cacheDefaultPrivacy,
  cachedDefaultPrivacy,
  clearSubject,
  draftKey,
  pickPrompt,
  readSubject,
} from "../lib/utils";

const MOODS = ["joy", "calm", "ache", "fire", "wonder", "nostalgia"];

const KEPT_TOAST = {
  private: "kept. only you can see this.",
  anonymous: "kept — open, without your name.",
  public: "kept — open, with your name.",
};

export default function Editor() {
  const subject = useMemo(readSubject, []);
  const prompt = useMemo(() => pickPrompt(subject), [subject]);
  const navigate = useNavigate();
  const toast = useToast();
  const textareaRef = useRef(null);

  const [content, setContent] = useState(() =>
    subject ? localStorage.getItem(draftKey(subject)) || "" : ""
  );
  const [mood, setMood] = useState("");
  const [busy, setBusy] = useState(false);
  const [defaultPrivacy, setDefaultPrivacy] = useState(cachedDefaultPrivacy);
  const [sheetOpen, setSheetOpen] = useState(false);

  const coverUrl = subject?.kind === "song" ? subject?.album?.cover_art_url : subject?.cover_art_url;

  // The record colors the room.
  useEffect(() => {
    if (!coverUrl) return undefined;
    let alive = true;
    extractAccent(coverUrl).then((accent) => alive && applyAccent(accent));
    return () => {
      alive = false;
      resetAccent();
    };
  }, [coverUrl]);

  // No subject to write about (e.g. direct visit) → home.
  useEffect(() => {
    if (!subject) navigate("/home", { replace: true });
    else textareaRef.current?.focus();
  }, [subject, navigate]);

  // Sync the default-privacy preference from the server once.
  useEffect(() => {
    if (cachedDefaultPrivacy()) return;
    api
      .get("users/me/")
      .then((res) => {
        if (res.data.default_privacy) {
          cacheDefaultPrivacy(res.data.default_privacy);
          setDefaultPrivacy(res.data.default_privacy);
        }
      })
      .catch(() => {});
  }, []);

  // Autosave the draft — losing words is unforgivable.
  useEffect(() => {
    if (!subject) return;
    const key = draftKey(subject);
    if (content) localStorage.setItem(key, content);
    else localStorage.removeItem(key);
  }, [content, subject]);

  if (!subject) return null;

  const save = async (privacy) => {
    setBusy(true);
    try {
      const payload = { content: content.trim(), mood, privacy };
      if (subject.kind === "song") payload.song_data = subject;
      else payload.album_data = subject;
      const res = await api.post("entries/", payload);
      localStorage.removeItem(draftKey(subject));
      clearSubject();
      toast(KEPT_TOAST[privacy] || KEPT_TOAST.private);
      navigate(`/entry/${res.data.id}`, { replace: true });
    } catch (err) {
      toast(apiError(err, "Couldn't save just now — your words are still here."));
      setBusy(false);
      setSheetOpen(false);
    }
  };

  const keep = () => {
    if (!content.trim()) return;
    if (defaultPrivacy) save(defaultPrivacy);
    else setSheetOpen(true); // first save ever: ask once, remember forever
  };

  const chooseDefault = async (privacy) => {
    setDefaultPrivacy(privacy);
    cacheDefaultPrivacy(privacy);
    api.patch("users/me/", { default_privacy: privacy }).catch(() => {});
    await save(privacy);
  };

  return (
    <div className="page">
      <div className="ambient" aria-hidden="true" />
      <NavBar />

      <div className="editor-grid">
        <div>
          <div className="art-wrap">
            <Cover src={coverUrl} alt={`${subject.name} cover art`} />
          </div>
          <h2 style={{ marginTop: 26, fontSize: "1.4rem" }}>{subject.name}</h2>
          <p className="muted" style={{ margin: "4px 0 0" }}>
            {subject.artist}
            {subject.kind === "song" && subject.album?.name ? ` · ${subject.album.name}` : ""}
          </p>
          <p className="privacy-badge" style={{ marginTop: 18 }}>
            {defaultPrivacy
              ? `${privacyLabel(defaultPrivacy).icon} kept as: ${privacyLabel(defaultPrivacy).title}`
              : "● only you can see this"}
          </p>
          <SongInsights
            kind={subject.kind}
            name={subject.name}
            artist={subject.artist}
            album={subject.kind === "song" ? subject.album?.name : undefined}
          />
        </div>

        <div>
          <textarea
            ref={textareaRef}
            className="editor-textarea"
            placeholder={prompt}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            aria-label="Journal entry"
          />

          <div className="mood-row" aria-label="How it felt (optional)">
            {MOODS.map((m) => (
              <button
                key={m}
                className={`mood-chip ${mood === m ? "on" : ""}`}
                onClick={() => setMood(mood === m ? "" : m)}
              >
                {m}
              </button>
            ))}
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
            <button className="btn" onClick={keep} disabled={busy || !content.trim()}>
              {busy ? "keeping…" : "keep this"}
            </button>
            <button className="btn-quiet" onClick={() => navigate(-1)}>
              not now
            </button>
          </div>
        </div>
      </div>

      {sheetOpen && (
        <PrivacySheet busy={busy} onChoose={chooseDefault} onCancel={() => setSheetOpen(false)} />
      )}
    </div>
  );
}

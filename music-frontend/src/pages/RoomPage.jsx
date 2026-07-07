/**
 * The room — your private place with one record.
 *
 * Everything you've ever written about it lives here, dated, newest first.
 * The composer sits on top: today's thought joins yesterday's. You can name
 * the room (privately), and the record colors the walls.
 *
 * Reached two ways:
 *   /room       — entering via a clicked song/album (subject in sessionStorage)
 *   /room/:id   — returning to a known room (library, timeline, links)
 */
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api, { apiError } from "../api";
import Cover from "../components/Cover";
import DictationButton from "../components/DictationButton";
import NavBar from "../components/NavBar";
import { PrivacySheet, privacyLabel } from "../components/PrivacyControl";
import SongInsights from "../components/SongInsights";
import VoiceRecorder from "../components/VoiceRecorder";
import { useToast } from "../components/Toast";
import { applyAccent, extractAccent, resetAccent } from "../lib/palette";
import {
  cacheDefaultPrivacy,
  cachedDefaultPrivacy,
  clearSubject,
  draftKey,
  formatDate,
  lateHour,
  monthsBetween,
  pickPrompt,
  readSubject,
} from "../lib/utils";

const MOODS = ["joy", "calm", "ache", "fire", "wonder", "nostalgia"];

const KEPT_TOAST = {
  private: "kept. only you can see this.",
  anonymous: "kept — open, without your name.",
  public: "kept — open, with your name.",
};

function GapSeparator({ months }) {
  const label =
    months >= 22 ? `${Math.round(months / 12)} years earlier` :
    months >= 10 ? "a year earlier" :
    `${months} months earlier`;
  return <div className="gap-sep">· {label} ·</div>;
}

export default function RoomPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const textareaRef = useRef(null);

  const [room, setRoom] = useState(null);
  const [error, setError] = useState("");
  const loadedId = useRef(null); // avoids refetching right after entering
  const [content, setContent] = useState("");
  const [voiceNote, setVoiceNote] = useState(null);
  const [mood, setMood] = useState("");
  const [busy, setBusy] = useState(false);
  const [defaultPrivacy, setDefaultPrivacy] = useState(cachedDefaultPrivacy);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [titleDraft, setTitleDraft] = useState("");

  const music = room?.song || room?.album;
  const coverUrl = room?.song?.album?.cover_art_url || room?.album?.cover_art_url;
  const prompt = useMemo(
    () => (music ? pickPrompt({ ...music, kind: room?.song ? "song" : "album" }) : ""),
    [music, room]
  );

  // Enter or fetch the room.
  useEffect(() => {
    setError("");
    if (id) {
      if (loadedId.current === id) return; // just entered — room is already in state
      api
        .get(`rooms/${id}/`)
        .then((res) => {
          loadedId.current = id;
          setRoom(res.data);
        })
        .catch(() => setError("That room isn't here."));
      return;
    }
    const subject = readSubject();
    if (!subject) {
      navigate("/home", { replace: true });
      return;
    }
    const payload =
      subject.kind === "album"
        ? { kind: "album", album_data: subject }
        : { kind: "song", song_data: subject };
    api
      .post("rooms/enter/", payload)
      .then((res) => {
        clearSubject();
        loadedId.current = String(res.data.id);
        setRoom(res.data);
        navigate(`/room/${res.data.id}`, { replace: true });
      })
      .catch((err) => setError(apiError(err, "Couldn't open the room just now.")));
  }, [id, navigate]);

  // The record colors the walls.
  useEffect(() => {
    if (!coverUrl) return undefined;
    let alive = true;
    extractAccent(coverUrl).then((accent) => alive && applyAccent(accent));
    return () => {
      alive = false;
      resetAccent();
    };
  }, [coverUrl]);

  // Restore any unsaved words for this record, then autosave as you type.
  useEffect(() => {
    if (music) setContent(localStorage.getItem(draftKey(music)) || "");
  }, [music?.spotify_id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!music) return;
    const key = draftKey(music);
    if (content) localStorage.setItem(key, content);
    else localStorage.removeItem(key);
  }, [content, music]);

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

  if (error) {
    return (
      <div className="page">
        <NavBar />
        <p className="muted">{error} <Link to="/library" style={{ textDecoration: "underline" }}>back to your rooms</Link></p>
      </div>
    );
  }
  if (!room) {
    return (
      <div className="page">
        <NavBar />
        <div className="spinner" />
      </div>
    );
  }

  const save = async (privacy) => {
    setBusy(true);
    try {
      const musicPayload = room.song
        ? { key: "song_data", value: room.song }
        : { key: "album_data", value: room.album };

      let res;
      if (voiceNote) {
        const form = new FormData();
        form.append("content", content.trim());
        form.append("mood", mood);
        form.append("privacy", privacy);
        form.append(musicPayload.key, JSON.stringify(musicPayload.value));
        form.append("audio", voiceNote.blob, "voice-note.webm");
        form.append("duration_s", String(voiceNote.duration || 0));
        res = await api.post("entries/", form);
      } else {
        res = await api.post("entries/", {
          content: content.trim(),
          mood,
          privacy,
          [musicPayload.key]: musicPayload.value,
        });
      }

      localStorage.removeItem(draftKey(music));
      setRoom((r) => ({ ...r, moments: [res.data, ...(r.moments || [])] }));
      setContent("");
      setVoiceNote(null);
      setMood("");
      setSheetOpen(false);
      toast(KEPT_TOAST[privacy] || KEPT_TOAST.private);
    } catch (err) {
      toast(apiError(err, "Couldn't save just now — your words are still here."));
    } finally {
      setBusy(false);
    }
  };

  const keep = () => {
    if (!content.trim() && !voiceNote) return;
    if (defaultPrivacy) save(defaultPrivacy);
    else setSheetOpen(true); // first save ever: ask once, remember forever
  };

  const chooseDefault = async (privacy) => {
    setDefaultPrivacy(privacy);
    cacheDefaultPrivacy(privacy);
    api.patch("users/me/", { default_privacy: privacy }).catch(() => {});
    await save(privacy);
  };

  const startRename = () => {
    setTitleDraft(room.title || "");
    setRenaming(true);
  };

  const saveRename = async () => {
    setRenaming(false);
    const title = titleDraft.trim();
    if (title === (room.title || "")) return;
    const previous = room.title;
    setRoom((r) => ({ ...r, title }));
    try {
      await api.patch(`rooms/${room.id}/`, { title });
      toast(title ? "the room has a name." : "back to its own name.");
    } catch {
      setRoom((r) => ({ ...r, title: previous }));
      toast("Couldn't rename just now.");
    }
  };

  const moments = room.moments || [];

  return (
    <div className="page">
      <div className="ambient" aria-hidden="true" />
      <NavBar />

      <div className="editor-grid">
        <div>
          <div className="art-wrap">
            <Cover src={coverUrl} alt={`${music?.name} cover art`} />
          </div>

          {renaming ? (
            <input
              type="text"
              className="rename-input"
              value={titleDraft}
              placeholder={music?.name}
              maxLength={120}
              autoFocus
              onChange={(e) => setTitleDraft(e.target.value)}
              onBlur={saveRename}
              onKeyDown={(e) => {
                if (e.key === "Enter") saveRename();
                if (e.key === "Escape") setRenaming(false);
              }}
              aria-label="Name this room"
            />
          ) : (
            <h2 style={{ marginTop: 26, fontSize: "1.4rem" }}>
              {room.title || music?.name}{" "}
              <button className="btn-quiet" onClick={startRename} title="name this room" aria-label="Rename this room" style={{ fontSize: "0.8rem" }}>
                ✎
              </button>
            </h2>
          )}
          {room.title && (
            <p className="faint" style={{ margin: "2px 0 0", fontSize: "0.82rem" }}>{music?.name}</p>
          )}
          <p className="muted" style={{ margin: "4px 0 0" }}>
            {music?.artist}
            {room.song?.album?.name ? ` · ${room.song.album.name}` : ""}
          </p>
          {moments.length > 0 && (
            <p className="faint" style={{ fontSize: "0.8rem", marginTop: 12 }}>
              {moments.length} {moments.length === 1 ? "moment" : "moments"} kept here
            </p>
          )}
          <SongInsights
            kind={room.song ? "song" : "album"}
            name={music?.name}
            artist={music?.artist}
            album={room.song?.album?.name}
          />
        </div>

        <div>
          <textarea
            ref={textareaRef}
            className="editor-textarea"
            style={{ minHeight: moments.length ? "22vh" : "40vh" }}
            placeholder={moments.length ? "what about today?" : prompt}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === "Enter") keep();
            }}
            aria-label="New moment"
          />

          <div className="mood-row" aria-label="Speak instead of typing">
            <DictationButton
              disabled={busy}
              onText={(text) => setContent((c) => (c ? `${c.trimEnd()} ${text}` : text))}
            />
            <VoiceRecorder
              note={voiceNote}
              onAttach={setVoiceNote}
              onDiscard={() => setVoiceNote(null)}
              disabled={busy}
            />
          </div>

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
            <button className="btn" onClick={keep} disabled={busy || (!content.trim() && !voiceNote)}>
              {busy ? "keeping…" : "keep this"}
            </button>
            {defaultPrivacy && (
              <span className="privacy-badge">
                {privacyLabel(defaultPrivacy).icon} kept as: {privacyLabel(defaultPrivacy).title}
              </span>
            )}
          </div>

          {moments.length > 0 && (
            <div className="timeline section">
              {moments.map((moment, i) => {
                const gap = i > 0 ? monthsBetween(moments[i - 1].created_at, moment.created_at) : 0;
                return (
                  <Fragment key={moment.id}>
                    {gap >= 2 && <GapSeparator months={gap} />}
                    <Link to={`/entry/${moment.id}`} className="moment-card">
                      <div className="moment-meta">
                        <span>{formatDate(moment.created_at)}</span>
                        {lateHour(moment.created_at) && <span>· {lateHour(moment.created_at)}</span>}
                        {moment.mood && <span>· {moment.mood}</span>}
                        <span title={privacyLabel(moment.privacy).title}>
                          {privacyLabel(moment.privacy).icon}
                        </span>
                      </div>
                      {moment.audio && (
                        <audio
                          controls
                          src={moment.audio}
                          className="voice-player"
                          onClick={(e) => e.preventDefault()}
                        />
                      )}
                      {moment.content && <p className="moment-text">{moment.content}</p>}
                    </Link>
                  </Fragment>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {sheetOpen && (
        <PrivacySheet busy={busy} onChoose={chooseDefault} onCancel={() => setSheetOpen(false)} />
      )}
    </div>
  );
}

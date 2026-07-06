/**
 * Privacy, in two shapes:
 *  - PrivacySheet: asked ONCE, at the very first save. Sets the default.
 *  - PrivacyMenu: a small pill on every entry — current state, one tap to change.
 * No state is framed as better than another, and going back is always dignified.
 */
import { useEffect, useRef, useState } from "react";

export const PRIVACY_OPTIONS = [
  {
    value: "private",
    icon: "●",
    title: "only you",
    desc: "kept in your library. this is home.",
  },
  {
    value: "anonymous",
    icon: "◐",
    title: "open, without your name",
    desc: "your words sit alongside the record for anyone who loves it too — attributed to no one.",
  },
  {
    value: "public",
    icon: "○",
    title: "open, with your name",
    desc: "shared on the record's page as you.",
  },
];

export const privacyLabel = (value) =>
  PRIVACY_OPTIONS.find((o) => o.value === value) || PRIVACY_OPTIONS[0];

function OptionList({ value, onSelect, busy }) {
  return (
    <div className="privacy-options" role="radiogroup" aria-label="Who can see this">
      {PRIVACY_OPTIONS.map((opt) => (
        <button
          key={opt.value}
          className={`privacy-option ${value === opt.value ? "on" : ""}`}
          onClick={() => onSelect(opt.value)}
          disabled={busy}
          role="radio"
          aria-checked={value === opt.value}
        >
          <span aria-hidden="true" style={{ opacity: 0.7 }}>{opt.icon}</span>
          <span>
            <span className="p-title">{opt.title}</span>
            <span className="p-desc" style={{ display: "block" }}>{opt.desc}</span>
          </span>
        </button>
      ))}
    </div>
  );
}

/** Asked once, before the first entry is kept. Sets the lasting default. */
export function PrivacySheet({ onChoose, onCancel, busy }) {
  const [choice, setChoice] = useState("private");
  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="Choose your default privacy">
      <div className="modal-card">
        <h3 style={{ fontSize: "1.3rem" }}>before your first entry…</h3>
        <p className="muted" style={{ fontSize: "0.9rem", margin: "10px 0 22px" }}>
          how should your entries be kept? we'll remember this and never ask again —
          any entry can be changed later with one tap.
        </p>
        <OptionList value={choice} onSelect={setChoice} busy={busy} />
        <div style={{ display: "flex", gap: 18, alignItems: "center", marginTop: 24 }}>
          <button className="btn" onClick={() => onChoose(choice)} disabled={busy}>
            {busy ? "keeping…" : "keep this entry"}
          </button>
          <button className="btn-quiet" onClick={onCancel} disabled={busy}>
            back to writing
          </button>
        </div>
      </div>
    </div>
  );
}

/** The one-button change: a pill showing the current state, tap to switch. */
export function PrivacyMenu({ value, onChange, busy }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const current = privacyLabel(value);

  useEffect(() => {
    const close = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  return (
    <div className="popover-wrap" ref={wrapRef}>
      <button className="pill" onClick={() => setOpen((o) => !o)} disabled={busy} aria-expanded={open}>
        <span aria-hidden="true">{current.icon}</span> {current.title}
        <span aria-hidden="true" style={{ opacity: 0.5, fontSize: "0.7rem" }}>▾</span>
      </button>
      {open && (
        <div className="popover">
          <OptionList
            value={value}
            onSelect={(v) => {
              setOpen(false);
              if (v !== value) onChange(v);
            }}
            busy={busy}
          />
          <p className="faint" style={{ fontSize: "0.75rem", margin: "10px 2px 0" }}>
            changing this is always allowed, never announced.
          </p>
        </div>
      )}
    </div>
  );
}

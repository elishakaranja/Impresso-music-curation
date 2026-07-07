/** Small shared helpers. */

export function greeting() {
  const hour = new Date().getHours();
  if (hour < 5) return "still up";
  if (hour < 12) return "good morning";
  if (hour < 18) return "good afternoon";
  return "good evening";
}

export function formatDate(iso) {
  return new Date(iso).toLocaleDateString(undefined, {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

/** Small-hours timestamp ("1:43 am") for moments written between midnight and 5am. */
export function lateHour(iso) {
  const date = new Date(iso);
  if (date.getHours() >= 5) return "";
  return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }).toLowerCase();
}

export function timeAgo(iso) {
  if (!iso) return "";
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 7) return `${days} days ago`;
  if (days < 30) return `${Math.round(days / 7)} weeks ago`;
  if (days < 365) return `${Math.round(days / 30)} months ago`;
  return days < 548 ? "a year ago" : `${Math.round(days / 365)} years ago`;
}

/** Whole months between two ISO dates (order-insensitive). */
export function monthsBetween(a, b) {
  const ms = Math.abs(new Date(a).getTime() - new Date(b).getTime());
  return Math.floor(ms / (30 * 86400000));
}

export function formatDuration(ms) {
  if (!ms) return "";
  const total = Math.round(ms / 1000);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

export function formatFollowers(n) {
  if (!n) return "";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}m listeners`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}k listeners`;
  return `${n} listeners`;
}

/* ---------- writing prompts — rotating, contextual, never stale ---------- */

const SONG_PROMPTS = [
  "what did this do to you?",
  "where were you the first time this played?",
  "who do you think of when you hear this?",
  "which moment in this song gets you — and why?",
  "what would you say to the person who made this?",
  "why this song, today?",
  "what does this song know about you?",
  "what were you doing when this came on?",
];

const ALBUM_PROMPTS = [
  "what's the story of you and this record?",
  "front to back — what stayed with you?",
  "when did this album find you?",
  "which track is the heart of it, for you?",
  "what season of your life does this record belong to?",
];

const LATE_PROMPTS = [
  "it's late. what is this holding for you?",
  "the small hours make honest listeners. what do you hear?",
  "nobody's up. say the true thing.",
];

function hashString(str) {
  let h = 0;
  for (let i = 0; i < str.length; i += 1) h = (h * 31 + str.charCodeAt(i)) >>> 0;
  return h;
}

/** A prompt that varies by track, day, and hour — quiet, never repetitive. */
export function pickPrompt(subject) {
  const hour = new Date().getHours();
  const pool =
    hour >= 23 || hour < 5
      ? LATE_PROMPTS
      : subject?.kind === "album"
        ? ALBUM_PROMPTS
        : SONG_PROMPTS;
  const seed = hashString(`${subject?.spotify_id || ""}|${new Date().toDateString()}`);
  return pool[seed % pool.length];
}

/* ---------- the track/album being written about ---------- */

const SUBJECT_KEY = "impresso.writing-subject";

export function stashSubject(subject) {
  sessionStorage.setItem(SUBJECT_KEY, JSON.stringify(subject));
}

export function readSubject() {
  try {
    return JSON.parse(sessionStorage.getItem(SUBJECT_KEY));
  } catch {
    return null;
  }
}

export function clearSubject() {
  sessionStorage.removeItem(SUBJECT_KEY);
}

/** Draft autosave, keyed by what's being written about. */
export function draftKey(subject) {
  const id = subject?.spotify_id || "unknown";
  return `impresso.draft.${id}`;
}

/* ---------- default privacy (chosen once, cached locally) ---------- */

const DEFAULT_PRIVACY_KEY = "impresso.default_privacy";

export function cachedDefaultPrivacy() {
  return localStorage.getItem(DEFAULT_PRIVACY_KEY) || "";
}

export function cacheDefaultPrivacy(value) {
  if (value) localStorage.setItem(DEFAULT_PRIVACY_KEY, value);
}

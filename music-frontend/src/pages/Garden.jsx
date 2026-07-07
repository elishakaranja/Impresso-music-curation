/**
 * The garden — every moment you've kept, in bloom.
 *
 * Each flower is one moment: its color is the mood, its height grows with
 * your words, voice notes bloom as sound-ripples, and everything is planted
 * along the months. Deterministic per moment (seeded by id), so your garden
 * is stable — it only changes when you write.
 *
 * No numbers, no streaks. Gaps are just quiet soil, and quiet soil is allowed.
 */
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api";
import NavBar from "../components/NavBar";
import { resetAccent } from "../lib/palette";
import { formatDate } from "../lib/utils";

const W = 1000;
const H = 440;
const GROUND = 372;

const MOOD_COLORS = {
  joy: "#e2c56f",
  calm: "#9db89a",
  ache: "#7d94b8",
  fire: "#cf7250",
  wonder: "#a48ec4",
  nostalgia: "#c98da2",
  "": "#d8cfc0",
};

/** Tiny deterministic PRNG so each flower always grows the same way. */
function seeded(seedStr) {
  let s = 0;
  for (let i = 0; i < seedStr.length; i += 1) s = (s * 31 + seedStr.charCodeAt(i)) >>> 0;
  s = s || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function Flower({ moment, x }) {
  const navigate = useNavigate();
  const rand = seeded(String(moment.id));
  const words = (moment.content || "").split(/\s+/).filter(Boolean).length;
  const height = 70 + Math.min(words, 120) * 1.5 + rand() * 40;
  const lean = (rand() - 0.5) * 36;
  const bloomX = x + lean;
  const bloomY = GROUND - height;
  const color = MOOD_COLORS[moment.mood] || MOOD_COLORS[""];
  const petals = 5 + Math.floor(rand() * 4);
  const petalR = 9 + Math.min(words, 80) * 0.09 + rand() * 3;
  const sway = 6 + rand() * 4;
  const delay = rand() * -8;

  return (
    <g
      className="flower"
      style={{
        transformOrigin: `${x}px ${GROUND}px`,
        animationDuration: `${sway.toFixed(1)}s`,
        animationDelay: `${delay.toFixed(1)}s`,
      }}
      onClick={() => navigate(`/entry/${moment.id}`)}
      role="link"
      aria-label={`Moment from ${formatDate(moment.created_at)}`}
    >
      <title>
        {formatDate(moment.created_at)}
        {moment.mood ? ` · ${moment.mood}` : ""}
        {moment.content ? ` — ${moment.content.slice(0, 90)}${moment.content.length > 90 ? "…" : ""}` : " — a voice note"}
      </title>

      {/* stem */}
      <path
        d={`M ${x} ${GROUND} Q ${x + lean * 0.3} ${GROUND - height * 0.55} ${bloomX} ${bloomY + petalR * 0.6}`}
        fill="none"
        stroke="#5d6b52"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      {/* a leaf, sometimes two */}
      <ellipse
        cx={x + lean * 0.25 + 7}
        cy={GROUND - height * 0.4}
        rx="9"
        ry="3.6"
        fill="#5d6b52"
        opacity="0.85"
        transform={`rotate(${-24 + rand() * 12} ${x + lean * 0.25 + 7} ${GROUND - height * 0.4})`}
      />
      {rand() > 0.5 && (
        <ellipse
          cx={x + lean * 0.15 - 8}
          cy={GROUND - height * 0.24}
          rx="8"
          ry="3.2"
          fill="#556149"
          transform={`rotate(${200 + rand() * 14} ${x + lean * 0.15 - 8} ${GROUND - height * 0.24})`}
        />
      )}

      {moment.audio ? (
        // voice notes bloom as sound — concentric ripples
        <>
          <circle cx={bloomX} cy={bloomY} r={petalR * 1.5} fill="none" stroke={color} strokeWidth="1.4" opacity="0.4" />
          <circle cx={bloomX} cy={bloomY} r={petalR} fill="none" stroke={color} strokeWidth="1.8" opacity="0.7" />
          <circle cx={bloomX} cy={bloomY} r={petalR * 0.45} fill={color} />
        </>
      ) : (
        <>
          {Array.from({ length: petals }).map((_, i) => {
            const angle = (360 / petals) * i + rand() * 8;
            return (
              <ellipse
                key={i}
                cx={bloomX}
                cy={bloomY - petalR * 0.75}
                rx={petalR * 0.42}
                ry={petalR * 0.8}
                fill={color}
                opacity="0.88"
                transform={`rotate(${angle} ${bloomX} ${bloomY})`}
              />
            );
          })}
          <circle cx={bloomX} cy={bloomY} r={petalR * 0.32} fill="#f2ead9" opacity="0.95" />
        </>
      )}
    </g>
  );
}

export default function Garden() {
  const [moments, setMoments] = useState(null);

  useEffect(() => {
    resetAccent();
    let cancelled = false;
    // Gather the whole journal (up to a few hundred blooms).
    (async () => {
      const all = [];
      let page = 1;
      for (;;) {
        const res = await api.get("entries/", { params: { page } }).catch(() => null);
        if (!res) break;
        all.push(...(res.data.results ?? res.data));
        if (!res.data.next || all.length >= 300) break;
        page += 1;
      }
      if (!cancelled) setMoments(all.reverse()); // oldest first, left to right
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const layout = useMemo(() => {
    if (!moments?.length) return null;
    const times = moments.map((m) => new Date(m.created_at).getTime());
    const min = Math.min(...times);
    const max = Math.max(...times);
    const span = Math.max(max - min, 1);
    const monthMarks = [];
    let lastMonth = "";
    return {
      flowers: moments.map((m, i) => {
        const t = new Date(m.created_at);
        const base = 60 + ((times[i] - min) / span) * (W - 120);
        const jitter = (seeded(`x${m.id}`)() - 0.5) * 26;
        const month = t.toLocaleDateString(undefined, { month: "short", year: "2-digit" });
        if (month !== lastMonth) {
          lastMonth = month;
          monthMarks.push({ x: base, label: month });
        }
        return { moment: m, x: Math.max(40, Math.min(W - 40, base + jitter)) };
      }),
      monthMarks,
    };
  }, [moments]);

  return (
    <div className="page">
      <NavBar />
      <header style={{ marginBottom: 8 }}>
        <h1 style={{ fontSize: "2.2rem" }}>your garden</h1>
        <p className="muted" style={{ marginTop: 8 }}>
          everything you've planted, in bloom — one flower per moment, colored by how it felt.
          water it by writing.
        </p>
      </header>

      {moments === null && <div className="spinner" />}

      {moments?.length === 0 && (
        <div className="card" style={{ textAlign: "center", padding: 48, marginTop: 28 }}>
          <p style={{ fontFamily: "var(--serif)", fontSize: "1.2rem", margin: 0 }}>bare soil, full of promise</p>
          <p className="muted" style={{ marginTop: 8 }}>
            plant your first moment from <Link to="/home" style={{ textDecoration: "underline" }}>home</Link>.
          </p>
        </div>
      )}

      {layout && (
        <>
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="garden-svg"
            role="img"
            aria-label="A garden of your journal moments"
          >
            {/* night sky */}
            <defs>
              <radialGradient id="moonGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#efe9df" stopOpacity="0.5" />
                <stop offset="100%" stopColor="#efe9df" stopOpacity="0" />
              </radialGradient>
            </defs>
            {Array.from({ length: 26 }).map((_, i) => {
              const r = seeded(`star${i}`);
              return (
                <circle
                  key={i}
                  cx={r() * W}
                  cy={r() * (GROUND - 130)}
                  r={r() * 1.1 + 0.3}
                  fill="#efe9df"
                  opacity={0.12 + r() * 0.2}
                />
              );
            })}
            <circle cx={W - 110} cy={78} r={54} fill="url(#moonGlow)" />
            <circle cx={W - 110} cy={78} r={22} fill="#efe9df" opacity="0.75" />

            {/* soil */}
            <path
              d={`M 0 ${GROUND} Q ${W / 2} ${GROUND - 10} ${W} ${GROUND} L ${W} ${H} L 0 ${H} Z`}
              fill="#1b1713"
            />
            <path
              d={`M 0 ${GROUND} Q ${W / 2} ${GROUND - 10} ${W} ${GROUND}`}
              fill="none"
              stroke="#3a342c"
              strokeWidth="1.5"
            />

            {/* month markers in the soil */}
            {layout.monthMarks.map((mark) => (
              <text key={mark.label + mark.x} x={mark.x} y={GROUND + 26} className="garden-month">
                {mark.label}
              </text>
            ))}

            {layout.flowers.map(({ moment, x }) => (
              <Flower key={moment.id} moment={moment} x={x} />
            ))}
          </svg>

          <div className="garden-legend">
            {Object.entries(MOOD_COLORS).map(([mood, color]) => (
              <span key={mood || "unmarked"} className="garden-legend-item">
                <span className="garden-dot" style={{ background: color }} />
                {mood || "unmarked"}
              </span>
            ))}
            <span className="garden-legend-item">
              <span className="garden-dot" style={{ background: "none", border: "1.5px solid #d8cfc0" }} />
              voice
            </span>
          </div>
        </>
      )}
    </div>
  );
}

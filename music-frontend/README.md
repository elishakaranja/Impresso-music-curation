# Impresso — frontend

The React face of Impresso. See the repository root `README.md` for full setup;
the short version:

```bash
npm install
npm run dev
```

Open **http://127.0.0.1:5173** (loopback IP, not `localhost` — the Spotify
redirect depends on it). The backend is expected at `http://127.0.0.1:8000`;
override with `VITE_API_URL` in a `.env` file if needed.

## Map

- `src/pages/` — one file per screen. `RoomPage` is the heart: composer + timeline.
  `Garden` is the treat: your whole journal as a generative flowerbed (via `/garden`,
  linked from the timeline).
- `src/components/` — shared pieces. `PublicMomentCard` renders an opened moment
  identically everywhere it appears; `PrivacyControl` owns the three-state privacy UX.
- `src/lib/` — `palette.js` (album-art accent extraction), `shareCard.js`
  (canvas share images), `utils.js` (prompts, dates, drafts), `useKeepsakes.js`.
- `src/api.js` — the only axios instance: auth header + silent token refresh.
- `src/index.css` — the whole design system. Dark, serif, art-forward.

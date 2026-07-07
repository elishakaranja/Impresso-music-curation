/** Settings — small, honest, and mostly about your own sovereignty. */
import { useEffect, useState } from "react";
import api, { apiError } from "../api";
import NavBar from "../components/NavBar";
import { PrivacyMenu } from "../components/PrivacyControl";
import SpotifyConnect from "../components/SpotifyConnect";
import { useToast } from "../components/Toast";
import { useAuth } from "../context/AuthContext";
import { resetAccent } from "../lib/palette";
import { cacheDefaultPrivacy } from "../lib/utils";

export default function Settings() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const [defaultPrivacy, setDefaultPrivacy] = useState("private");
  const [spotifyConnected, setSpotifyConnected] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    resetAccent();
    api
      .get("users/me/")
      .then((res) => setDefaultPrivacy(res.data.default_privacy || "private"))
      .catch(() => {});
    api
      .get("spotify/is-authenticated/")
      .then((res) => setSpotifyConnected(res.data.is_authenticated))
      .catch(() => setSpotifyConnected(false));
  }, []);

  const changeDefault = async (value) => {
    setBusy(true);
    try {
      await api.patch("users/me/", { default_privacy: value });
      setDefaultPrivacy(value);
      cacheDefaultPrivacy(value);
      toast("new moments will be kept this way.");
    } catch (err) {
      toast(apiError(err, "Couldn't change that just now."));
    } finally {
      setBusy(false);
    }
  };

  const disconnectSpotify = async () => {
    try {
      await api.delete("spotify/disconnect/");
      setSpotifyConnected(false);
      toast("Spotify disconnected.");
    } catch {
      toast("Couldn't disconnect just now.");
    }
  };

  const exportJournal = async () => {
    try {
      const res = await api.get("me/export/", { responseType: "blob" });
      const url = URL.createObjectURL(res.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = "impresso-journal.md";
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      toast("Couldn't export just now.");
    }
  };

  return (
    <div className="page" style={{ maxWidth: 640 }}>
      <NavBar />
      <header style={{ marginBottom: 36 }}>
        <h1 style={{ fontSize: "2.2rem" }}>settings</h1>
        <p className="muted" style={{ marginTop: 8 }}>signed in as {user?.username}</p>
      </header>

      <div style={{ display: "grid", gap: 20 }}>
        <div className="card">
          <h3 style={{ fontSize: "1.1rem" }}>how new moments are kept</h3>
          <p className="muted" style={{ fontSize: "0.88rem", margin: "8px 0 16px" }}>
            applied silently every time you save. any single moment can still be changed on its own page.
          </p>
          <PrivacyMenu value={defaultPrivacy} onChange={changeDefault} busy={busy} />
        </div>

        <div className="card">
          <h3 style={{ fontSize: "1.1rem" }}>Spotify</h3>
          <p className="muted" style={{ fontSize: "0.88rem", margin: "8px 0 16px" }}>
            {spotifyConnected === null
              ? "checking…"
              : spotifyConnected
                ? "connected — your listening shapes your home screen."
                : "not connected."}
          </p>
          {spotifyConnected ? (
            <button className="btn-ghost" onClick={disconnectSpotify}>disconnect</button>
          ) : (
            spotifyConnected === false && <SpotifyConnect />
          )}
        </div>

        <div className="card">
          <h3 style={{ fontSize: "1.1rem" }}>your words are yours</h3>
          <p className="muted" style={{ fontSize: "0.88rem", margin: "8px 0 16px" }}>
            download your whole journal — every room, every moment — as one markdown file.
          </p>
          <button className="btn-ghost" onClick={exportJournal}>export journal</button>
        </div>

        <div className="card">
          <button className="btn-quiet danger" onClick={logout}>sign out</button>
        </div>
      </div>
    </div>
  );
}

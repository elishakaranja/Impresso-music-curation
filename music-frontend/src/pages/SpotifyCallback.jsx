/** Lands here after Spotify consent; finishes the token exchange, then home. */
import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import api, { apiError } from "../api";
import { useToast } from "../components/Toast";

export default function SpotifyCallback() {
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const [error, setError] = useState("");
  const ran = useRef(false); // StrictMode double-mount guard — the code is single-use

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;

    const params = new URLSearchParams(location.search);
    const code = params.get("code");
    const state = params.get("state");
    const denied = params.get("error");

    if (denied || !code) {
      navigate("/home", { replace: true });
      return;
    }

    api
      .post("spotify/callback/", { code, state })
      .then(() => {
        toast("Spotify connected.");
        navigate("/home", { replace: true });
      })
      .catch((err) => setError(apiError(err, "Connecting to Spotify didn't work this time.")));
  }, [location.search, navigate, toast]);

  return (
    <div className="page" style={{ paddingTop: 120, textAlign: "center" }}>
      {error ? (
        <>
          <p className="muted">{error}</p>
          <button className="btn-ghost" onClick={() => navigate("/home")}>back home</button>
        </>
      ) : (
        <>
          <div className="spinner" />
          <p className="muted">connecting your listening…</p>
        </>
      )}
    </div>
  );
}

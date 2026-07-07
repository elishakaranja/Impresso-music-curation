/** Your rooms — ongoing conversations with records, most recently visited first. */
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api";
import Cover from "../components/Cover";
import NavBar from "../components/NavBar";
import { timeAgo } from "../lib/utils";
import { resetAccent } from "../lib/palette";

export default function Library() {
  const [rooms, setRooms] = useState(null);

  useEffect(() => {
    resetAccent();
    api
      .get("rooms/")
      .then((res) => setRooms(res.data.results ?? res.data))
      .catch(() => setRooms([]));
  }, []);

  return (
    <div className="page">
      <NavBar />
      <header style={{ marginBottom: 36 }}>
        <h1 style={{ fontSize: "2.2rem" }}>your rooms</h1>
        <p className="muted" style={{ marginTop: 8 }}>
          every record you've spent time with keeps a room here. step back in any time.
        </p>
      </header>

      {rooms === null && <div className="spinner" />}

      {rooms?.length === 0 && (
        <div className="card" style={{ textAlign: "center", padding: 48 }}>
          <p style={{ fontFamily: "var(--serif)", fontSize: "1.2rem", margin: 0 }}>no rooms yet</p>
          <p className="muted" style={{ marginTop: 8 }}>
            tap any song on <Link to="/home" style={{ textDecoration: "underline" }}>home</Link> to step into your first one.
          </p>
        </div>
      )}

      <div style={{ display: "grid", gap: 16 }}>
        {rooms?.map((room) => {
          const music = room.song || room.album;
          const cover = room.song?.album?.cover_art_url || room.album?.cover_art_url;
          return (
            <Link key={room.id} to={`/room/${room.id}`} className="entry-card">
              <Cover src={cover} alt="" />
              <div style={{ minWidth: 0 }}>
                <div style={{ display: "flex", gap: 14, alignItems: "baseline", flexWrap: "wrap" }}>
                  <span style={{ fontWeight: 600, fontSize: "0.95rem" }}>
                    {room.title || music?.name}
                  </span>
                  <span className="faint" style={{ fontSize: "0.8rem" }}>
                    {room.title ? `${music?.name} · ` : ""}{music?.artist}
                  </span>
                </div>
                {room.last_words && (
                  <p className="e-excerpt" style={{ margin: "8px 0" }}>{room.last_words}</p>
                )}
                <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
                  <span className="faint" style={{ fontSize: "0.75rem" }}>
                    {room.moment_count} {room.moment_count === 1 ? "moment" : "moments"}
                  </span>
                  {room.last_moment_at && (
                    <span className="faint" style={{ fontSize: "0.75rem" }}>
                      last written {timeAgo(room.last_moment_at)}
                    </span>
                  )}
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

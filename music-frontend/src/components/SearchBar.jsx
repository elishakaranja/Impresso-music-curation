/**
 * Debounced Spotify search — artists, songs, and albums.
 * Artists open their page; songs and albums go straight to the writing room.
 */
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";
import Cover from "./Cover";
import { stashSubject } from "../lib/utils";

export default function SearchBar() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState(null);
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!query.trim()) {
      setResults(null);
      return undefined;
    }
    const t = setTimeout(async () => {
      try {
        const res = await api.get("spotify/search/", { params: { q: query } });
        setResults(res.data);
        setOpen(true);
      } catch {
        setResults(null);
      }
    }, 350);
    return () => clearTimeout(t);
  }, [query]);

  useEffect(() => {
    const close = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const done = () => {
    setOpen(false);
    setQuery("");
  };

  const enterRoom = (subject, kind) => {
    stashSubject({ ...subject, kind });
    done();
    navigate("/room");
  };

  const openArtist = (artist) => {
    done();
    navigate(`/artist/${artist.spotify_id}`);
  };

  const hasResults =
    results && (results.artists?.length || results.tracks?.length || results.albums?.length);

  return (
    <div className="search-wrap" ref={wrapRef}>
      <input
        type="search"
        placeholder="find an artist, song, or album…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onFocus={() => results && setOpen(true)}
        aria-label="Search for music"
      />
      {open && hasResults ? (
        <div className="search-results">
          {results.artists?.map((artist) => (
            <button key={artist.spotify_id} className="search-item" onClick={() => openArtist(artist)}>
              <Cover src={artist.image_url} style={{ borderRadius: "50%" }} />
              <span>
                <span className="s-name">{artist.name}</span>
                <br />
                <span className="s-sub">artist{artist.genres?.length ? ` · ${artist.genres[0]}` : ""}</span>
              </span>
            </button>
          ))}
          {results.tracks?.map((track) => (
            <button key={track.spotify_id} className="search-item" onClick={() => enterRoom(track, "song")}>
              <Cover src={track.album?.cover_art_url} />
              <span>
                <span className="s-name">{track.name}</span>
                <br />
                <span className="s-sub">
                  {track.artist} · song
                  {track.has_room && <span className="room-badge"> · ● your room</span>}
                </span>
              </span>
            </button>
          ))}
          {results.albums?.map((album) => (
            <button key={album.spotify_id} className="search-item" onClick={() => { done(); navigate(`/album/${album.spotify_id}`); }}>
              <Cover src={album.cover_art_url} />
              <span>
                <span className="s-name">{album.name}</span>
                <br />
                <span className="s-sub">
                  {album.artist} · album
                  {album.has_room && <span className="room-badge"> · ● your room</span>}
                </span>
              </span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

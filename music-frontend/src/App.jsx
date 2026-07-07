import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { ToastProvider } from "./components/Toast";
import Landing from "./pages/Landing";
import Home from "./pages/Home";
import RoomPage from "./pages/RoomPage";
import Timeline from "./pages/Timeline";
import Library from "./pages/Library";
import EntryView from "./pages/EntryView";
import ArtistPage from "./pages/ArtistPage";
import AlbumPage from "./pages/AlbumPage";
import Garden from "./pages/Garden";
import Stayed from "./pages/Stayed";
import PublicProfile from "./pages/PublicProfile";
import Settings from "./pages/Settings";
import SpotifyCallback from "./pages/SpotifyCallback";

function RequireAuth({ children }) {
  const { user } = useAuth();
  return user ? children : <Navigate to="/" replace />;
}

function AppRoutes() {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/" element={user ? <Navigate to="/home" replace /> : <Landing />} />
      <Route path="/home" element={<RequireAuth><Home /></RequireAuth>} />
      <Route path="/room" element={<RequireAuth><RoomPage /></RequireAuth>} />
      <Route path="/room/:id" element={<RequireAuth><RoomPage /></RequireAuth>} />
      <Route path="/timeline" element={<RequireAuth><Timeline /></RequireAuth>} />
      <Route path="/library" element={<RequireAuth><Library /></RequireAuth>} />
      <Route path="/entry/:id" element={<RequireAuth><EntryView /></RequireAuth>} />
      <Route path="/artist/:id" element={<RequireAuth><ArtistPage /></RequireAuth>} />
      <Route path="/album/:id" element={<RequireAuth><AlbumPage /></RequireAuth>} />
      <Route path="/garden" element={<RequireAuth><Garden /></RequireAuth>} />
      <Route path="/stayed" element={<RequireAuth><Stayed /></RequireAuth>} />
      <Route path="/u/:username" element={<RequireAuth><PublicProfile /></RequireAuth>} />
      <Route path="/settings" element={<RequireAuth><Settings /></RequireAuth>} />
      {/* Legacy path: writing now happens inside a room. */}
      <Route path="/write" element={<Navigate to="/room" replace />} />
      {/* Spotify redirect lands here (also keep the legacy path). */}
      <Route path="/spotify/callback" element={<RequireAuth><SpotifyCallback /></RequireAuth>} />
      <Route path="/api/spotify/callback" element={<RequireAuth><SpotifyCallback /></RequireAuth>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}

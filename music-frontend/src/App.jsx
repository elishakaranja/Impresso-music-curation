import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { ToastProvider } from "./components/Toast";
import Landing from "./pages/Landing";
import Home from "./pages/Home";
import Editor from "./pages/Editor";
import Library from "./pages/Library";
import EntryView from "./pages/EntryView";
import ArtistPage from "./pages/ArtistPage";
import AlbumPage from "./pages/AlbumPage";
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
      <Route path="/write" element={<RequireAuth><Editor /></RequireAuth>} />
      <Route path="/library" element={<RequireAuth><Library /></RequireAuth>} />
      <Route path="/entry/:id" element={<RequireAuth><EntryView /></RequireAuth>} />
      <Route path="/artist/:id" element={<RequireAuth><ArtistPage /></RequireAuth>} />
      <Route path="/album/:id" element={<RequireAuth><AlbumPage /></RequireAuth>} />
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

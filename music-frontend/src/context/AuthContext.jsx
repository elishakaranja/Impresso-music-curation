/**
 * Authentication state for the whole app.
 * Tokens persist in localStorage, so refreshing the page — or leaving to
 * Spotify's consent screen and coming back — never logs the user out.
 */
import { createContext, useCallback, useContext, useMemo, useState } from "react";
import api, { tokenStore } from "../api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() =>
    tokenStore.access ? { username: tokenStore.username } : null
  );

  const login = useCallback(async (username, password) => {
    const res = await api.post("token/", { username, password });
    tokenStore.save({ access: res.data.access, refresh: res.data.refresh, username });
    setUser({ username });
  }, []);

  const signup = useCallback(async (username, email, password) => {
    const res = await api.post("users/signup/", { username, email, password });
    tokenStore.save(res.data);
    setUser({ username: res.data.username });
  }, []);

  const logout = useCallback(() => {
    tokenStore.clear();
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, login, signup, logout }), [user, login, signup, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}

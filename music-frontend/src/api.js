/**
 * API client — one axios instance for the whole app.
 *
 * Responsibilities:
 *  - attach the access token to every request
 *  - transparently refresh an expired access token once, then retry
 *  - persist tokens so a page refresh never logs the user out
 */
import axios from "axios";

const BASE_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api/";

const STORAGE = {
  access: "impresso.access",
  refresh: "impresso.refresh",
  username: "impresso.username",
};

export const tokenStore = {
  get access() {
    return localStorage.getItem(STORAGE.access);
  },
  get refresh() {
    return localStorage.getItem(STORAGE.refresh);
  },
  get username() {
    return localStorage.getItem(STORAGE.username);
  },
  save({ access, refresh, username }) {
    if (access) localStorage.setItem(STORAGE.access, access);
    if (refresh) localStorage.setItem(STORAGE.refresh, refresh);
    if (username) localStorage.setItem(STORAGE.username, username);
  },
  clear() {
    Object.values(STORAGE).forEach((key) => localStorage.removeItem(key));
  },
};

const api = axios.create({ baseURL: BASE_URL });

api.interceptors.request.use((config) => {
  const token = tokenStore.access;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

/** Refresh the access token. Shared promise so parallel 401s refresh once. */
let refreshing = null;
async function refreshAccessToken() {
  refreshing ??= axios
    .post(`${BASE_URL}token/refresh/`, { refresh: tokenStore.refresh })
    .then((res) => {
      tokenStore.save({ access: res.data.access, refresh: res.data.refresh });
      return res.data.access;
    })
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const isAuthCall = original?.url?.includes("token/");
    if (error.response?.status === 401 && !original._retried && !isAuthCall && tokenStore.refresh) {
      original._retried = true;
      try {
        const access = await refreshAccessToken();
        original.headers.Authorization = `Bearer ${access}`;
        return api(original);
      } catch {
        tokenStore.clear();
        window.location.assign("/");
      }
    }
    return Promise.reject(error);
  }
);

/** Human-friendly message out of an axios error. */
export function apiError(err, fallback = "Something went wrong.") {
  const data = err?.response?.data;
  return data?.error || data?.detail || fallback;
}

export default api;

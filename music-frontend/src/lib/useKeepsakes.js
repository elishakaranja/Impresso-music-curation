/** Shared hook: which public moments you've kept, and toggling them. */
import { useCallback, useEffect, useState } from "react";
import api from "../api";

export function useKeepsakes() {
  const [keptIds, setKeptIds] = useState(() => new Set());

  useEffect(() => {
    api
      .get("keepsakes/")
      .then((res) => setKeptIds(new Set(res.data.map((k) => k.entry.id))))
      .catch(() => {});
  }, []);

  const toggleKeep = useCallback((entry) => {
    setKeptIds((prev) => {
      const next = new Set(prev);
      if (next.has(entry.id)) {
        next.delete(entry.id);
        api.delete(`keepsakes/${entry.id}/`).catch(() => {});
      } else {
        next.add(entry.id);
        api.post("keepsakes/", { entry: entry.id }).catch(() => {});
      }
      return next;
    });
  }, []);

  return { keptIds, toggleKeep };
}

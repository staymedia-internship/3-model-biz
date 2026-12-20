import { useCallback, useEffect, useState } from "react";
import { notificationsApi } from "../../../services/api";

// Loads the customer's notifications. Returns { notifications, unread, loading, error, markRead, markAllRead }.
export default function useNotifications() {
  const [state, setState] = useState({ notifications: [], unread: 0, loading: true, error: "" });

  const load = useCallback(() => {
    return notificationsApi
      .list()
      .then((data) => setState({ notifications: data.notifications ?? [], unread: data.unread ?? 0, loading: false, error: "" }))
      .catch((error) => setState({ notifications: [], unread: 0, loading: false, error: error.message ?? "Could not load notifications." }));
  }, []);

  useEffect(() => {
    load();
    // Tell the navbar badge in the portal tabs to refresh whenever something changes.
    const refresh = () => load();
    window.addEventListener("sarab:notifications", refresh);
    return () => window.removeEventListener("sarab:notifications", refresh);
  }, [load]);

  const markRead = useCallback(async (id) => {
    await notificationsApi.markRead(id);
    window.dispatchEvent(new Event("sarab:notifications"));
  }, []);

  const markAllRead = useCallback(async () => {
    await notificationsApi.markAllRead();
    window.dispatchEvent(new Event("sarab:notifications"));
  }, []);

  return { ...state, markRead, markAllRead };
}

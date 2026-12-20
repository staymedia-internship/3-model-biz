import { useCallback, useEffect, useState } from "react";
import { clubApi } from "../../../services/api";

// Loads the upcoming events once. Returns { events, loading, error, retry } (same idea as useMenu / useRooms).
export default function useEvents() {
  const [state, setState] = useState({ events: [], loading: true, error: "" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    clubApi
      .getEvents()
      .then((data) => {
        if (!cancelled) setState({ events: data.events ?? [], loading: false, error: "" });
      })
      .catch((error) => {
        if (!cancelled) setState({ events: [], loading: false, error: error.message ?? "Could not load the events." });
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setState({ events: [], loading: true, error: "" });
    setAttempt((count) => count + 1);
  }, []);

  return { ...state, retry };
}

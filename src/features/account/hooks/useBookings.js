import { useCallback, useEffect, useState } from "react";
import { bookingsApi } from "../../../services/api";

// Loads the logged-in customer's bookings. Returns { bookings, loading, error, retry }.
export default function useBookings() {
  const [state, setState] = useState({ bookings: [], loading: true, error: "" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    bookingsApi
      .list()
      .then((data) => {
        if (!cancelled) setState({ bookings: data.bookings ?? [], loading: false, error: "" });
      })
      .catch((error) => {
        if (!cancelled) setState({ bookings: [], loading: false, error: error.message ?? "Could not load your bookings." });
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setState({ bookings: [], loading: true, error: "" });
    setAttempt((count) => count + 1);
  }, []);

  return { ...state, retry };
}

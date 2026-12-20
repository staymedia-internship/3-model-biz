import { useEffect, useState } from "react";
import { paymentsApi } from "../../../services/api";

// Loads the customer's payment history. Returns { payments, loading, error }.
export default function usePayments() {
  const [state, setState] = useState({ payments: [], loading: true, error: "" });

  useEffect(() => {
    let cancelled = false;
    paymentsApi
      .history()
      .then((data) => !cancelled && setState({ payments: data.payments ?? [], loading: false, error: "" }))
      .catch((error) => !cancelled && setState({ payments: [], loading: false, error: error.message ?? "Could not load your payments." }));
    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}

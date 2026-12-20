import { useState } from "react";
import { FaCreditCard } from "react-icons/fa6";
import Button from "./Button";
import Alert from "./Alert";
import { formatPrice } from "../utils/format";

// TEST-ONLY payment screen shown in mock mode. When the backend is connected, the booking response contains a
// `paymentUrl` (Paystack / Flutterwave checkout) and the customer is sent there instead - this screen is not used.
export default function MockCheckout({ amount, reference, onPay }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const pay = async () => {
    setError("");
    setLoading(true);
    try {
      await onPay();
    } catch (err) {
      setError(err.message ?? "Payment failed. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="py-4 text-center">
      <FaCreditCard aria-hidden="true" className="mx-auto text-4xl text-brand" />
      <h3 className="mt-4 font-heading text-2xl font-bold">Complete your payment</h3>
      <p className="mt-1 text-sm text-gray-500">Booking {reference}</p>
      <p className="mt-4 font-heading text-4xl font-bold text-brand">{formatPrice(amount)}</p>
      <p className="mx-auto mt-3 max-w-sm rounded-xl bg-amber-50 p-3 text-xs text-amber-800">
        Test mode: no real money is taken. The real payment page (Paystack or Flutterwave) replaces this screen once the backend is connected.
      </p>
      <div className="mx-auto mt-4 max-w-sm"><Alert type="error">{error}</Alert></div>
      <Button loading={loading} onClick={pay} fullWidth={false} className="mt-5 rounded-full px-10">
        {loading ? "Processing..." : `Pay ${formatPrice(amount)}`}
      </Button>
    </div>
  );
}

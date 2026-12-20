import { Link } from "react-router-dom";
import Alert from "../../components/Alert";
import { formatPrice, prettyDate } from "../../utils/format";
import usePayments from "./hooks/usePayments";
import Badge from "./components/Badge";

const PAY_STATUS = { success: ["Successful", "green"], failed: ["Failed", "red"], pending: ["Pending", "amber"] };

// Customer portal: every payment the customer has made (or tried to make).
export default function PaymentsPage() {
  const { payments, loading, error } = usePayments();
  const sorted = payments.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const totalPaid = payments.filter((p) => p.status === "success").reduce((sum, p) => sum + p.amount, 0);

  if (loading) return <p role="status" className="py-12 text-center text-gray-500">Loading your payments…</p>;
  if (error) return <Alert type="error">{error}</Alert>;

  return (
    <div>
      <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
        <p className="text-xs font-semibold uppercase tracking-widest text-gray-400">Total paid</p>
        <p className="mt-1 font-heading text-3xl font-bold text-ink">{formatPrice(totalPaid)}</p>
      </div>

      {sorted.length === 0 ? (
        <p className="mt-8 rounded-2xl bg-white p-8 text-center text-gray-500 shadow-sm">
          You have not made any payments yet. When you pay for a room or a club table, the receipt shows up here.
        </p>
      ) : (
        <ul className="mt-6 space-y-3" aria-label="Payment history">
          {sorted.map((payment) => (
            <li key={payment.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
              <div>
                <p className="font-semibold text-ink">{formatPrice(payment.amount)}</p>
                <p className="text-xs text-gray-500">
                  {prettyDate(payment.createdAt.slice(0, 10))} · {payment.method} · Ref {payment.reference}
                </p>
                <p className="mt-1 text-sm text-gray-600">
                  For booking{" "}
                  <Link className="font-semibold text-brand hover:underline" to={`/account/bookings/${payment.bookingRef}`}>
                    {payment.bookingRef}
                  </Link>
                </p>
              </div>
              <Badge pair={PAY_STATUS[payment.status]} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

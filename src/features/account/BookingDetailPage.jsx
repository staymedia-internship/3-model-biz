import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { FaArrowLeft, FaPrint } from "react-icons/fa6";
import Alert from "../../components/Alert";
import Button from "../../components/Button";
import { bookingsApi } from "../../services/api";
import { SITE } from "../../data/site";
import { formatPrice } from "../../utils/format";
import Badge from "./components/Badge";
import { PAYMENT_LABELS, STATUS_LABELS, UNITS_META, balanceOf, canCancel, canPayBalance, displayStatus, whenText } from "./utils";

function Rows({ rows }) {
  return (
    <dl className="divide-y divide-gray-100 text-sm">
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-6 py-3">
          <dt className="text-gray-500">{label}</dt>
          <dd className="text-right font-semibold text-ink">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function BookingDetailPage() {
  const { reference } = useParams();
  const [booking, setBooking] = useState(null);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [busy, setBusy] = useState(false);
  const dialogRef = useRef(null);

  const load = useCallback(() => {
    return bookingsApi.get(reference).then(setBooking).catch((err) => setError(err.message ?? "Could not load this booking."));
  }, [reference]);

  useEffect(() => {
    load();
  }, [load]);

  if (error) {
    return (
      <div className="text-center">
        <Alert type="error">{error}</Alert>
        <Link to="/account/bookings" className="mt-4 inline-block font-semibold text-brand hover:underline">Back to my bookings</Link>
      </div>
    );
  }
  if (!booking) return <div role="status" aria-label="Loading booking" className="h-72 animate-pulse rounded-3xl bg-white" />;

  const { icon: Icon, label } = UNITS_META[booking.unit];
  const status = displayStatus(booking);
  const balance = balanceOf(booking);

  const run = async (action) => {
    setActionError("");
    setBusy(true);
    try {
      const data = await action();
      if (data?.paymentUrl) {
        window.location.assign(data.paymentUrl); // real backend: go to the Paystack / Flutterwave page
        return;
      }
      await load();
    } catch (err) {
      setActionError(err.message ?? "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
      dialogRef.current?.close();
    }
  };

  const rows = [
    ["Reference", booking.reference],
    ["Business", label],
    [booking.endDate ? "Stay" : "Date", whenText(booking)],
    ["Guests", String(booking.guests)],
    ...booking.details,
    ...(booking.requests ? [["Special requests", booking.requests]] : []),
    ["Booked by", `${booking.customer.name} (${booking.customer.email})`],
  ];

  return (
    <div>
      <Link to="/account/bookings" className="inline-flex items-center gap-2 text-sm font-semibold text-brand hover:underline print:hidden">
        <FaArrowLeft aria-hidden="true" /> All bookings
      </Link>

      <article className="mt-4 rounded-3xl bg-white p-6 shadow-xl shadow-black/5 sm:p-8">
        <header className="flex items-start gap-4">
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-brand/10 text-xl text-brand"><Icon aria-hidden="true" /></span>
          <div>
            <h2 className="font-heading text-2xl font-bold">{booking.title}</h2>
            <p className="mt-2 flex flex-wrap gap-2">
              <Badge pair={STATUS_LABELS[status]} />
              {booking.paymentStatus !== "not_required" && <Badge pair={PAYMENT_LABELS[booking.paymentStatus]} />}
            </p>
          </div>
        </header>

        <div className="mt-6"><Rows rows={rows} /></div>

        {booking.total > 0 && (
          <section aria-label="Payment" className="mt-6 rounded-2xl bg-sand p-5">
            <h3 className="text-sm font-bold uppercase tracking-widest text-brand">Payment</h3>
            <Rows rows={[["Total", formatPrice(booking.total)], ["Paid so far", formatPrice(booking.amountPaid)], ["Balance", formatPrice(balance)]]} />
            {booking.paymentStatus === "refund_pending" && (
              <p className="mt-2 text-xs text-gray-500">Your refund is being reviewed. We will contact you about it.</p>
            )}
          </section>
        )}

        <Alert type="error">{actionError}</Alert>

        <div className="mt-6 flex flex-wrap gap-3 print:hidden">
          {canPayBalance(booking) && (
            <Button fullWidth={false} loading={busy} className="rounded-full" onClick={() => run(() => bookingsApi.payBalance(booking.reference))}>
              Pay balance {formatPrice(balance)}
            </Button>
          )}
          <Button variant="outline" fullWidth={false} className="rounded-full" onClick={() => window.print()}>
            <FaPrint aria-hidden="true" /> Print
          </Button>
          {(booking.status === "pending" || booking.status === "confirmed") && status !== "completed" && (
            canCancel(booking) ? (
              <Button variant="outline" fullWidth={false} className="rounded-full !border-red-300 !text-red-600" onClick={() => dialogRef.current.showModal()}>
                Cancel booking
              </Button>
            ) : (
              <p className="self-center text-xs text-gray-500">
                Online cancellation closes {SITE.cancelHoursBefore} hours before the booking. <Link to="/contact" className="font-semibold text-brand hover:underline">Contact us</Link> for changes.
              </p>
            )
          )}
        </div>
        <p className="mt-4 text-xs text-gray-400 print:hidden">Free online cancellation until {SITE.cancelHoursBefore} hours before the booking starts. Refund rules are confirmed by the business.</p>
      </article>

      <dialog ref={dialogRef} aria-labelledby="cancel-title" className="m-auto w-[min(92vw,26rem)] rounded-3xl p-0 shadow-2xl backdrop:bg-black/60">
        <div className="p-6 text-center">
          <h3 id="cancel-title" className="font-heading text-xl font-bold">Cancel this booking?</h3>
          <p className="mt-2 text-sm text-gray-500">{booking.title} · {booking.reference}. This cannot be undone.</p>
          <div className="mt-6 flex gap-3">
            <Button variant="outline" fullWidth={false} className="flex-1 rounded-full" onClick={() => dialogRef.current.close()}>Keep booking</Button>
            <Button fullWidth={false} loading={busy} className="flex-1 rounded-full" onClick={() => run(() => bookingsApi.cancel(booking.reference))}>Yes, cancel</Button>
          </div>
        </div>
      </dialog>
    </div>
  );
}

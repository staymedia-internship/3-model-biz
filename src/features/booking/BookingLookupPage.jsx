import { useState } from "react";
import { Link } from "react-router-dom";
import SiteLayout from "../../layouts/SiteLayout";
import PageHeader from "../../components/PageHeader";
import Seo from "../../components/Seo";
import Input from "../../components/Input";
import Button from "../../components/Button";
import Alert from "../../components/Alert";
import { bookingsApi } from "../../services/api";
import { PAYMENT_LABELS, STATUS_LABELS, UNITS_META, balanceOf, canCancel, displayStatus } from "../account/utils";
import { formatPrice, prettyDate } from "../../utils/format";
import { SITE } from "../../data/site";

// "Find my booking" (/booking-lookup): booking without an account. The booking reference + the e-mail used is the key.
export default function BookingLookupPage() {
  const [form, setForm] = useState({ reference: "", email: "" });
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");

  const change = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));

  const find = async (event) => {
    event.preventDefault();
    setError("");
    setNote("");
    if (!form.reference.trim() || !form.email.trim()) return setError("Enter your booking reference and the email you booked with.");
    setLoading(true);
    try {
      setBooking(await bookingsApi.lookup({ reference: form.reference.trim(), email: form.email.trim() }));
    } catch (err) {
      setBooking(null);
      setError(err.message ?? "Could not find that booking.");
    } finally {
      setLoading(false);
    }
  };

  const cancel = async () => {
    setError("");
    setLoading(true);
    try {
      const updated = await bookingsApi.cancel(booking.reference, { email: form.email.trim() });
      setBooking(updated?.reference ? updated : { ...booking, status: "cancelled" });
      setNote("Your booking was cancelled. We have emailed you the details.");
    } catch (err) {
      setError(err.message ?? "Could not cancel this booking.");
    } finally {
      setLoading(false);
    }
  };

  const meta = booking && UNITS_META[booking.unit];
  const status = booking && STATUS_LABELS[displayStatus(booking)];
  const payment = booking && PAYMENT_LABELS[booking.paymentStatus];

  return (
    <SiteLayout>
      <Seo title="Find my booking" path="/booking-lookup" description="Look up a booking with its reference and the email you used." noindex />
      <PageHeader eyebrow="Bookings" title="Find My Booking" subtitle="Enter the reference from your confirmation and the email you booked with." />
      <section className="bg-white pb-20 pt-4">
        <div className="container-x max-w-xl">
          <form onSubmit={find} noValidate className="space-y-5 rounded-3xl bg-white p-6 shadow-xl shadow-black/5 ring-1 ring-black/5 sm:p-8">
            <Alert type="error">{error}</Alert>
            <Alert type="success">{note}</Alert>
            <Input label="Booking reference" name="reference" placeholder="e.g. BKG-1234" value={form.reference} onChange={change} />
            <Input label="Email address" name="email" type="email" autoComplete="email" placeholder="you@email.com" value={form.email} onChange={change} />
            <Button type="submit" loading={loading}>{loading ? "Searching..." : "Find booking"}</Button>
            <p className="text-center text-xs text-gray-500">
              Have an account? <Link to="/login" className="font-semibold text-brand hover:underline">Log in</Link> to see all your bookings in one place.
            </p>
          </form>

          {booking && (
            <article className="mt-8 rounded-3xl bg-sand p-6 sm:p-8" aria-label="Booking details">
              <p className="text-xs font-bold uppercase tracking-widest text-brand">{meta?.label} · {booking.reference}</p>
              <h2 className="mt-1 font-heading text-2xl font-bold">{booking.title}</h2>
              <dl className="mt-4 divide-y divide-gray-200 text-sm">
                <div className="flex justify-between gap-4 py-2.5"><dt className="text-gray-500">Date</dt><dd className="font-semibold">{prettyDate(booking.startDate)}{booking.endDate ? ` to ${prettyDate(booking.endDate)}` : ""}</dd></div>
                {booking.time && <div className="flex justify-between gap-4 py-2.5"><dt className="text-gray-500">Time</dt><dd className="font-semibold">{booking.time}</dd></div>}
                <div className="flex justify-between gap-4 py-2.5"><dt className="text-gray-500">Status</dt><dd className="font-semibold">{status?.[0]}</dd></div>
                {booking.total > 0 && (
                  <>
                    <div className="flex justify-between gap-4 py-2.5"><dt className="text-gray-500">Total</dt><dd className="font-semibold">{formatPrice(booking.total)}</dd></div>
                    <div className="flex justify-between gap-4 py-2.5"><dt className="text-gray-500">Payment</dt><dd className="font-semibold">{payment?.[0]}{balanceOf(booking) > 0 ? ` (${formatPrice(balanceOf(booking))} due)` : ""}</dd></div>
                  </>
                )}
              </dl>
              {canCancel(booking) ? (
                <Button variant="outline" fullWidth={false} className="mt-5" loading={loading} onClick={cancel}>Cancel this booking</Button>
              ) : (
                booking.status !== "cancelled" && <p className="mt-5 text-xs text-gray-500">Online cancellation closes {SITE.cancelHoursBefore} hours before the booking. Please contact us for changes.</p>
              )}
            </article>
          )}
        </div>
      </section>
    </SiteLayout>
  );
}

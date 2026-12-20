import { useState } from "react";
import { Link } from "react-router-dom";
import { FaChevronRight } from "react-icons/fa6";
import Alert from "../../components/Alert";
import Button from "../../components/Button";
import { formatPrice } from "../../utils/format";
import useBookings from "./hooks/useBookings";
import Badge from "./components/Badge";
import { PAYMENT_LABELS, STATUS_LABELS, UNITS_META, balanceOf, displayStatus, scopeOf, whenText } from "./utils";

const SCOPES = [["upcoming", "Upcoming"], ["past", "Past"], ["cancelled", "Cancelled"]];
const UNIT_FILTERS = [["all", "All"], ["restaurant", "Restaurant"], ["hotel", "Hotel"], ["club", "Club"]];

function BookingCard({ booking }) {
  const { icon: Icon, label } = UNITS_META[booking.unit];
  const balance = balanceOf(booking);
  return (
    <li>
      <Link
        to={`/account/bookings/${booking.reference}`}
        className="flex items-center gap-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5 transition hover:shadow-lg"
        aria-label={`${label} booking ${booking.reference}: ${booking.title}`}
      >
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-brand/10 text-lg text-brand">
          <Icon aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-heading text-lg font-bold text-ink">{booking.title}</span>
          <span className="block text-xs text-gray-500">{label} · {booking.reference}</span>
          <span className="mt-1 block text-sm text-gray-600">{whenText(booking)} · {booking.guests} {booking.guests === 1 ? "guest" : "guests"}</span>
          <span className="mt-2 flex flex-wrap items-center gap-2">
            <Badge pair={STATUS_LABELS[displayStatus(booking)]} />
            {booking.paymentStatus !== "not_required" && <Badge pair={PAYMENT_LABELS[booking.paymentStatus]} />}
            {balance > 0 && displayStatus(booking) !== "cancelled" && <span className="text-xs font-semibold text-brand">Balance {formatPrice(balance)}</span>}
          </span>
        </span>
        <FaChevronRight aria-hidden="true" className="shrink-0 text-gray-300" />
      </Link>
    </li>
  );
}

// Customer portal: every booking the customer made, across all three businesses.
export default function BookingsPage() {
  const { bookings, loading, error, retry } = useBookings();
  const [scope, setScope] = useState("upcoming");
  const [unit, setUnit] = useState("all");

  const inUnit = bookings.filter((booking) => unit === "all" || booking.unit === unit);
  const shown = inUnit
    .filter((booking) => scopeOf(booking) === scope)
    .sort((a, b) => (scope === "upcoming" ? a.startDate.localeCompare(b.startDate) : b.startDate.localeCompare(a.startDate)));

  return (
    <div>
      <div role="tablist" aria-label="Booking status" className="flex gap-6 border-b border-gray-200">
        {SCOPES.map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={scope === id}
            onClick={() => setScope(id)}
            className={`-mb-px border-b-2 pb-3 text-sm font-semibold transition ${scope === id ? "border-brand text-brand" : "border-transparent text-gray-500 hover:text-ink"}`}
          >
            {label} <span className="text-xs text-gray-400">({inUnit.filter((booking) => scopeOf(booking) === id).length})</span>
          </button>
        ))}
      </div>

      <div role="group" aria-label="Filter by business" className="mt-5 flex flex-wrap gap-2">
        {UNIT_FILTERS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            aria-pressed={unit === id}
            onClick={() => setUnit(id)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${unit === id ? "bg-ink text-white" : "bg-white text-gray-600 hover:bg-brand/10"}`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading && (
        <ul role="status" aria-label="Loading bookings" className="mt-6 space-y-3">
          {[0, 1, 2].map((n) => <li key={n} className="h-28 animate-pulse rounded-2xl bg-white" />)}
        </ul>
      )}
      {error && (
        <div className="mt-8 text-center">
          <Alert type="error">{error}</Alert>
          <Button variant="outline" fullWidth={false} className="mt-4" onClick={retry}>Try again</Button>
        </div>
      )}
      {!loading && !error && shown.length === 0 && (
        <div className="mt-10 rounded-2xl bg-white p-10 text-center shadow-sm">
          <p className="font-semibold text-ink">No {scope} bookings{unit !== "all" ? ` for the ${UNITS_META[unit].label.toLowerCase()}` : ""}.</p>
          {scope === "upcoming" && (
            <p className="mt-3 text-sm text-gray-500">
              Ready for your next visit? <Link to="/restaurant#reservation" className="font-semibold text-brand hover:underline">Reserve a table</Link>,{" "}
              <Link to="/hotel" className="font-semibold text-brand hover:underline">book a room</Link> or{" "}
              <Link to="/club#reserve" className="font-semibold text-brand hover:underline">plan a night out</Link>.
            </p>
          )}
        </div>
      )}
      {!loading && !error && shown.length > 0 && <ul className="mt-6 space-y-3">{shown.map((booking) => <BookingCard key={booking.reference} booking={booking} />)}</ul>}
    </div>
  );
}

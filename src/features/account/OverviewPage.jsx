import { Link } from "react-router-dom";
import { FaBell, FaCalendarCheck, FaChevronRight, FaCreditCard, FaUser } from "react-icons/fa6";
import Alert from "../../components/Alert";
import { useAuth } from "../../context/AuthContext";
import { formatPrice } from "../../utils/format";
import useBookings from "./hooks/useBookings";
import useNotifications from "./hooks/useNotifications";
import Badge from "./components/Badge";
import { PAYMENT_LABELS, STATUS_LABELS, UNITS_META, balanceOf, displayStatus, scopeOf, whenText } from "./utils";

function Tile({ icon: Icon, label, value, to }) {
  return (
    <Link to={to} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5 transition hover:shadow-lg">
      <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand/10 text-brand">
        <Icon aria-hidden="true" />
      </span>
      <span className="mt-3 block font-heading text-2xl font-bold text-ink">{value}</span>
      <span className="text-xs font-semibold uppercase tracking-widest text-gray-400">{label}</span>
    </Link>
  );
}

function MiniBooking({ booking }) {
  const { icon: Icon, label } = UNITS_META[booking.unit];
  return (
    <li>
      <Link to={`/account/bookings/${booking.reference}`} className="flex items-center gap-3 rounded-xl p-3 transition hover:bg-sand">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-brand/10 text-brand">
          <Icon aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-ink">{booking.title}</span>
          <span className="block text-xs text-gray-500">{label} · {whenText(booking)}</span>
        </span>
        <Badge pair={STATUS_LABELS[displayStatus(booking)]} />
        <FaChevronRight aria-hidden="true" className="text-xs text-gray-300" />
      </Link>
    </li>
  );
}

// Customer portal home: welcome, profile summary, upcoming and previous bookings, outstanding balances and notifications.
export default function OverviewPage() {
  const { user } = useAuth();
  const { bookings, loading, error } = useBookings();
  const { notifications, unread } = useNotifications();

  if (loading) return <p role="status" className="py-12 text-center text-gray-500">Loading your account…</p>;
  if (error) return <Alert type="error">{error}</Alert>;

  const upcoming = bookings.filter((b) => scopeOf(b) === "upcoming").sort((a, b) => a.startDate.localeCompare(b.startDate));
  const previous = bookings.filter((b) => scopeOf(b) !== "upcoming").sort((a, b) => b.startDate.localeCompare(a.startDate));
  const owing = upcoming.filter((b) => balanceOf(b) > 0 && b.paymentStatus !== "unpaid");
  const owed = owing.reduce((sum, b) => sum + balanceOf(b), 0);

  return (
    <div className="space-y-8">
      <div className="rounded-3xl bg-ink p-6 text-white sm:p-8">
        <h2 className="font-heading text-2xl font-bold">Welcome back, {user?.name?.split(" ")[0]}!</h2>
        <p className="mt-2 text-sm text-white/70">
          {upcoming.length > 0 ? `You have ${upcoming.length} upcoming ${upcoming.length === 1 ? "booking" : "bookings"}.` : "You have nothing booked yet. Ready for your next visit?"}
        </p>
        <div className="mt-5 flex flex-wrap gap-3 text-sm font-semibold">
          <Link to="/restaurant#reservation" className="rounded-full bg-cta px-5 py-2.5 text-primary-800 hover:bg-cta-hover">Book a table</Link>
          <Link to="/hotel" className="rounded-full bg-white/10 px-5 py-2.5 hover:bg-white/20">Book a room</Link>
          <Link to="/club" className="rounded-full bg-white/10 px-5 py-2.5 hover:bg-white/20">Club events</Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Tile icon={FaCalendarCheck} label="Upcoming" value={upcoming.length} to="/account/bookings" />
        <Tile icon={FaCreditCard} label="Balance due" value={formatPrice(owed)} to="/account/payments" />
        <Tile icon={FaBell} label="Unread" value={unread} to="/account/notifications" />
        <Tile icon={FaUser} label="Profile" value="Edit" to="/account/profile" />
      </div>

      {owing.length > 0 && (
        <Alert type="info">
          You have {formatPrice(owed)} left to pay on {owing.length === 1 ? "one booking" : `${owing.length} bookings`}.{" "}
          <Link to={`/account/bookings/${owing[0].reference}`} className="font-semibold underline">Pay the balance</Link>
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="up-title" className="min-w-0 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
          <h3 id="up-title" className="font-heading text-lg font-bold text-ink">Upcoming bookings</h3>
          {upcoming.length === 0 ? <p className="mt-3 text-sm text-gray-500">Nothing coming up.</p> : <ul className="mt-2">{upcoming.slice(0, 4).map((b) => <MiniBooking key={b.reference} booking={b} />)}</ul>}
        </section>
        <section aria-labelledby="prev-title" className="min-w-0 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
          <h3 id="prev-title" className="font-heading text-lg font-bold text-ink">Previous bookings</h3>
          {previous.length === 0 ? <p className="mt-3 text-sm text-gray-500">No past bookings yet.</p> : <ul className="mt-2">{previous.slice(0, 4).map((b) => <MiniBooking key={b.reference} booking={b} />)}</ul>}
        </section>
      </div>

      <section aria-labelledby="notif-title" className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
        <div className="flex items-center justify-between">
          <h3 id="notif-title" className="font-heading text-lg font-bold text-ink">Latest notifications</h3>
          <Link to="/account/notifications" className="text-sm font-semibold text-brand hover:underline">See all</Link>
        </div>
        {notifications.length === 0 ? (
          <p className="mt-3 text-sm text-gray-500">No notifications yet.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {notifications.slice(0, 3).map((n) => (
              <li key={n.id} className="text-sm">
                <span className={n.read ? "text-gray-600" : "font-semibold text-ink"}>{n.title}</span>
                <span className="text-gray-500"> — {n.text}</span>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-4 text-xs text-gray-400">{PAYMENT_LABELS.paid[0]} bookings and receipts are in <Link className="underline" to="/account/payments">Payments</Link>.</p>
      </section>
    </div>
  );
}

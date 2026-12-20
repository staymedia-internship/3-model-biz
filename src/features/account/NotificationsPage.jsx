import { Link } from "react-router-dom";
import { FaBell, FaCalendarCheck, FaCreditCard } from "react-icons/fa6";
import Alert from "../../components/Alert";
import useNotifications from "./hooks/useNotifications";

const ICONS = { payment: FaCreditCard, booking: FaCalendarCheck };

function timeAgo(iso) {
  const minutes = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.round(hours / 24);
  return `${days} ${days === 1 ? "day" : "days"} ago`;
}

// Customer portal: updates about bookings and payments. Unread ones are highlighted.
export default function NotificationsPage() {
  const { notifications, unread, loading, error, markRead, markAllRead } = useNotifications();

  if (loading) return <p role="status" className="py-12 text-center text-gray-500">Loading notifications…</p>;
  if (error) return <Alert type="error">{error}</Alert>;

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-gray-600">{unread > 0 ? `${unread} unread` : "You are all caught up."}</p>
        {unread > 0 && (
          <button type="button" onClick={markAllRead} className="text-sm font-semibold text-brand hover:underline">
            Mark all as read
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <p className="mt-6 rounded-2xl bg-white p-8 text-center text-gray-500 shadow-sm">No notifications yet. Updates about your bookings and payments appear here.</p>
      ) : (
        <ul className="mt-4 space-y-3" aria-label="Notifications">
          {notifications.map((item) => {
            const Icon = ICONS[item.type] ?? FaBell;
            return (
              <li key={item.id}>
                <Link
                  to={item.link ?? "/account/bookings"}
                  onClick={() => !item.read && markRead(item.id)}
                  className={`flex items-start gap-4 rounded-2xl p-5 shadow-sm ring-1 transition hover:shadow-lg ${item.read ? "bg-white ring-black/5" : "bg-cream ring-brand/30"}`}
                >
                  <span className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand">
                    <Icon aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2 font-semibold text-ink">
                      {item.title}
                      {!item.read && <span className="rounded-full bg-brand px-2 py-0.5 text-[10px] font-bold uppercase text-white">New</span>}
                    </span>
                    <span className="mt-0.5 block text-sm text-gray-600">{item.text}</span>
                    <span className="mt-1 block text-xs text-gray-400">{timeAgo(item.createdAt)}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

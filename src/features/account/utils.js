import { FaBed, FaMartiniGlassCitrus, FaUtensils } from "react-icons/fa6";
import { SITE } from "../../data/site";
import { todayString } from "../../utils/format";

export const UNITS_META = {
  restaurant: { label: "Restaurant", icon: FaUtensils },
  hotel: { label: "Hotel", icon: FaBed },
  club: { label: "Club", icon: FaMartiniGlassCitrus },
};

export const PAYMENT_LABELS = {
  not_required: ["No payment needed", "gray"],
  unpaid: ["Unpaid", "red"],
  deposit_paid: ["Deposit paid", "amber"],
  paid: ["Paid in full", "green"],
  refund_pending: ["Refund pending", "amber"],
  refunded: ["Refunded", "gray"],
};

export const STATUS_LABELS = {
  pending: ["Pending confirmation", "amber"],
  confirmed: ["Confirmed", "green"],
  completed: ["Completed", "gray"],
  cancelled: ["Cancelled", "red"],
};

// A confirmed/pending booking whose date has passed counts as "completed" for display.
export function displayStatus(booking) {
  if (booking.status === "cancelled" || booking.status === "completed") return booking.status;
  const last = booking.endDate ?? booking.startDate;
  return last < todayString() ? "completed" : booking.status;
}

// Which tab a booking belongs to: upcoming, past or cancelled.
export function scopeOf(booking) {
  const status = displayStatus(booking);
  if (status === "cancelled") return "cancelled";
  if (status === "completed") return "past";
  return "upcoming";
}

export const balanceOf = (booking) => Math.max(0, booking.total - booking.amountPaid);

export function hoursUntilStart(booking) {
  const [year, month, day] = booking.startDate.split("-").map(Number);
  return (new Date(year, month - 1, day).getTime() - Date.now()) / 3600000;
}

export const canCancel = (booking) =>
  (booking.status === "pending" || booking.status === "confirmed") && hoursUntilStart(booking) >= SITE.cancelHoursBefore;

export const canPayBalance = (booking) =>
  (booking.status === "pending" || booking.status === "confirmed") && balanceOf(booking) > 0 && booking.paymentStatus !== "not_required";

// "Sat 5 Dec 2026" (+ "- Mon 7 Dec 2026" for hotel stays)
export function shortDate(value) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-NG", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
}

export const whenText = (booking) =>
  booking.endDate ? `${shortDate(booking.startDate)} - ${shortDate(booking.endDate)}` : `${shortDate(booking.startDate)}${booking.time ? `, ${booking.time}` : ""}`;

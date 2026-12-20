import { SITE } from "../../data/site";
import { formatPrice, prettyDate } from "../../utils/format";

/*
  CONFIRMATION E-MAIL TEMPLATES (PRD: booking confirmations by email).

  The browser cannot send e-mail - the BACKEND sends these. This file is the single source of the wording and design:
    - the preview page (/dev/emails, mock mode only) renders them so you can review the text,
    - `npm run export:emails` writes each one to emails/*.html for the backend developer to copy.
  Placeholders such as {{name}} are shown for the backend; the preview fills them with sample data.

  E-mail HTML rules: inline styles only, tables for layout, ~600px wide (e-mail apps ignore most CSS).
*/

const BRAND = "#ff7a00";

const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function layout({ preheader, heading, intro, rows = [], note = "", cta = null }) {
  const rowsHtml = rows
    .map(
      ([label, value]) =>
        `<tr><td style="padding:10px 0;border-bottom:1px solid #eee;color:#777;font-size:14px;">${esc(label)}</td><td style="padding:10px 0;border-bottom:1px solid #eee;text-align:right;font-weight:600;font-size:14px;color:#0b1f26;">${esc(value)}</td></tr>`,
    )
    .join("");
  const button = cta
    ? `<p style="margin:28px 0 0;text-align:center;"><a href="${esc(cta.url)}" style="background:${BRAND};color:#143642;text-decoration:none;font-weight:700;padding:14px 28px;border-radius:999px;display:inline-block;font-size:14px;">${esc(cta.label)}</a></p>`
    : "";
  return `<!doctype html>
<html><body style="margin:0;background:#f7fafc;font-family:Arial,Helvetica,sans-serif;">
<span style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7fafc;padding:24px 12px;"><tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fff;border-radius:16px;overflow:hidden;">
<tr><td style="background:#143642;padding:22px 28px;color:#fff;font-size:22px;font-weight:700;font-family:Georgia,serif;">${esc(SITE.name)}<span style="display:block;font-size:11px;letter-spacing:2px;color:#7cc6fe;font-family:Arial,sans-serif;margin-top:4px;">RESTAURANT · HOTEL · CLUB</span></td></tr>
<tr><td style="padding:32px 28px;color:#0b1f26;">
<h1 style="margin:0 0 12px;font-size:24px;font-family:Georgia,serif;">${esc(heading)}</h1>
<p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#444;">${intro}</p>
${rows.length ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rowsHtml}</table>` : ""}
${note ? `<p style="margin:20px 0 0;font-size:13px;line-height:1.6;color:#777;">${note}</p>` : ""}
${button}
</td></tr>
<tr><td style="background:#edf3f5;padding:20px 28px;font-size:12px;color:#888;line-height:1.6;">${esc(SITE.fullAddress)}<br>${esc(SITE.phone)} · ${esc(SITE.email)}</td></tr>
</table></td></tr></table></body></html>`;
}

const UNIT_LABEL = { restaurant: "restaurant reservation", hotel: "hotel booking", club: "club reservation" };

function bookingRows(b) {
  const rows = [["Reference", b.reference], [b.unit === "hotel" ? "Room" : "Booking", b.title]];
  if (b.unit === "hotel") rows.push(["Check-in", prettyDate(b.startDate)], ["Check-out", prettyDate(b.endDate)]);
  else rows.push(["Date", `${prettyDate(b.startDate)}${b.time ? `, ${b.time}` : ""}`]);
  rows.push(["Guests", String(b.guests)]);
  return rows;
}

const money = (n) => formatPrice(n);
const portal = (b) => ({ label: "View my booking", url: `${SITE.url}/account/bookings/${b.reference}` });

export const EMAIL_TEMPLATES = [
  {
    id: "welcome",
    label: "Welcome (after registering)",
    when: "Right after a customer creates an account.",
    build: ({ user }) => ({
      subject: `Welcome to ${SITE.name}, ${user.name.split(" ")[0]}!`,
      html: layout({
        preheader: "Your account is ready.",
        heading: `Welcome, ${esc(user.name.split(" ")[0])}!`,
        intro: "Your account is ready. One login lets you book a table at our restaurant, a room at our hotel or a night at our club, and keeps all your bookings in one place.",
        cta: { label: "See what's on", url: SITE.url },
      }),
    }),
  },
  {
    id: "otp",
    label: "Password reset code",
    when: "When a customer asks to reset their password (code is valid for a short time).",
    build: ({ user, code = "1234" }) => ({
      subject: `Your ${SITE.name} password reset code`,
      html: layout({
        preheader: "Use this code to reset your password.",
        heading: "Reset your password",
        intro: `Hi ${esc(user.name.split(" ")[0])}, use this code to reset your password:<br><br><span style="font-size:32px;letter-spacing:8px;font-weight:700;color:#143642;">${esc(code)}</span>`,
        note: "The code expires in 10 minutes. If you did not ask for it, you can ignore this email.",
      }),
    }),
  },
  {
    id: "booking_received",
    label: "Booking received (no payment needed)",
    when: "A booking is saved and nothing needs to be paid online (restaurant tables, free-entry club nights). The business confirms it later.",
    build: ({ booking }) => ({
      subject: `We received your ${UNIT_LABEL[booking.unit]} (${booking.reference})`,
      html: layout({
        preheader: `Reference ${booking.reference}`,
        heading: "We received your booking",
        intro: `Hi ${esc(booking.customer.name.split(" ")[0])}, thank you! Your ${UNIT_LABEL[booking.unit]} is <b>pending confirmation</b>. We will email you again as soon as it is confirmed.`,
        rows: bookingRows(booking),
        cta: portal(booking),
      }),
    }),
  },
  {
    id: "payment_received",
    label: "Payment received / booking confirmed",
    when: "When the payment gateway confirms a payment (deposit or full amount). Acts as the receipt.",
    build: ({ booking, paid = booking.amountPaid }) => ({
      subject: `Payment received - ${booking.reference}`,
      html: layout({
        preheader: `We received ${money(paid)}.`,
        heading: "Payment received - thank you!",
        intro: `Hi ${esc(booking.customer.name.split(" ")[0])}, we received your payment and your ${UNIT_LABEL[booking.unit]} is <b>confirmed</b>.`,
        rows: [
          ...bookingRows(booking),
          ["Total", money(booking.total)],
          ["Paid now", money(paid)],
          [booking.unit === "hotel" ? "Balance due at check-in" : "Balance due on the night", money(Math.max(0, booking.total - booking.amountPaid))],
        ],
        note: booking.unit === "restaurant" ? "" : "Please bring a valid government ID. Keep this email as your receipt.",
        cta: portal(booking),
      }),
    }),
  },
  {
    id: "booking_confirmed",
    label: "Booking confirmed by the business",
    when: "When staff change a pending booking to confirmed in the admin dashboard.",
    build: ({ booking }) => ({
      subject: `Your ${UNIT_LABEL[booking.unit]} is confirmed (${booking.reference})`,
      html: layout({
        preheader: "See you soon!",
        heading: "Your booking is confirmed",
        intro: `Hi ${esc(booking.customer.name.split(" ")[0])}, good news - your ${UNIT_LABEL[booking.unit]} is confirmed. We look forward to seeing you.`,
        rows: bookingRows(booking),
        cta: portal(booking),
      }),
    }),
  },
  {
    id: "booking_cancelled",
    label: "Booking cancelled",
    when: "When a customer cancels, or staff cancel a booking.",
    build: ({ booking }) => ({
      subject: `Booking cancelled (${booking.reference})`,
      html: layout({
        preheader: "Your booking has been cancelled.",
        heading: "Your booking was cancelled",
        intro: `Hi ${esc(booking.customer.name.split(" ")[0])}, your ${UNIT_LABEL[booking.unit]} has been cancelled.${booking.amountPaid > 0 ? ` Any refund due will be handled according to our cancellation policy and we will contact you about it.` : ""}`,
        rows: bookingRows(booking),
        cta: { label: "Book again", url: SITE.url },
      }),
    }),
  },
  {
    id: "reminder",
    label: "Reminder (day before)",
    when: "Scheduled job: about 24 hours before the booking starts.",
    build: ({ booking }) => ({
      subject: `Reminder: your booking is tomorrow (${booking.reference})`,
      html: layout({
        preheader: "See you tomorrow!",
        heading: "See you tomorrow!",
        intro: `Hi ${esc(booking.customer.name.split(" ")[0])}, this is a friendly reminder about your ${UNIT_LABEL[booking.unit]}.`,
        rows: bookingRows(booking),
        note: booking.total - booking.amountPaid > 0 ? `Remember the remaining balance of ${money(booking.total - booking.amountPaid)} is paid on arrival.` : "",
        cta: portal(booking),
      }),
    }),
  },
];

export const emailById = (id) => EMAIL_TEMPLATES.find((template) => template.id === id);

// Sample data used by the preview page and the export script.
export const SAMPLE_USER = { name: "Ada Obi", email: "ada@example.com" };
export const SAMPLE_BOOKING = {
  reference: "HTL-2041",
  unit: "hotel",
  title: "Deluxe Room",
  startDate: "2026-12-14",
  endDate: "2026-12-16",
  time: null,
  guests: 2,
  total: 130000,
  amountPaid: 39000,
  customer: { name: "Ada Obi", email: "ada@example.com" },
};

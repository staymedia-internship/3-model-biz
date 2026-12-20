import { emailById } from "../features/emails/templates";
import { nextId, readCollection, resetDatabase, writeCollection } from "./mockDb";

/*
  MOCK-MODE ONLY. Pretends to be the bookings table and the e-mail server so the customer portal can be tested
  before the PHP backend exists. Data lives in this browser's localStorage (so a refresh keeps your test bookings).
  Real mode never uses this file - tree-shaken out of the production build when VITE_USE_MOCK=false.
*/

const OUTBOX_KEY = "sarab_mock_outbox";
let memoryOutbox = [];

// Bookings, payments and notifications live in the shared mock database (services/mockDb.js).
export const readBookings = () => readCollection("bookings");
export const writeBookings = (list) => writeCollection("bookings", list);
export const findBooking = (reference) => readBookings().find((booking) => booking.reference === reference);

export function addBooking(booking) {
  const record = { userId: currentMockUser()?.id ?? null, adminNote: "", roomId: null, ...booking };
  writeBookings([record, ...readBookings()]);
  return record;
}

export function updateBooking(reference, patch) {
  let updated = null;
  writeBookings(
    readBookings().map((booking) => {
      if (booking.reference !== reference) return booking;
      updated = { ...booking, ...patch };
      return updated;
    }),
  );
  return updated;
}

export const newReference = (prefix) => `${prefix}-${Math.floor(1000 + Math.random() * 9000)}`;

// Who is logged in right now (mock logins always create user id 1; the admin login is id 99).
export function currentMockUser() {
  try {
    return JSON.parse(localStorage.getItem("sarab_user")) ?? null;
  } catch {
    return null;
  }
}

export function addPayment(payment) {
  const list = readCollection("payments");
  const record = { id: nextId(list), reference: `PAY-${Math.floor(10000 + Math.random() * 90000)}`, createdAt: new Date().toISOString(), method: "card", ...payment };
  writeCollection("payments", [record, ...list]);
  return record;
}

export function addNotification(notification) {
  const list = readCollection("notifications");
  writeCollection("notifications", [{ id: nextId(list), read: false, createdAt: new Date().toISOString(), ...notification }, ...list]);
  try {
    window.dispatchEvent(new Event("sarab:notifications"));
  } catch {
    // not in a browser
  }
}

/* ---- fake e-mail outbox: what the backend WOULD have sent ---- */

export function readOutbox() {
  try {
    const raw = localStorage.getItem(OUTBOX_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return memoryOutbox;
}

// templateId = one of the ids in features/emails/templates.js
export function sendMockEmail(templateId, data, to) {
  const { subject, html } = emailById(templateId).build(data);
  memoryOutbox = [{ id: Date.now() + Math.random(), template: templateId, to, subject, html, sentAt: new Date().toISOString() }, ...readOutbox()].slice(0, 30);
  try {
    localStorage.setItem(OUTBOX_KEY, JSON.stringify(memoryOutbox));
  } catch {
    // ignore
  }
}

export function clearMockData() {
  memoryOutbox = [];
  resetDatabase();
  try {
    localStorage.removeItem(OUTBOX_KEY);
  } catch {
    // ignore
  }
}

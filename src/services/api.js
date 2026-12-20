import axios from "axios";
import { addDays, nightsBetween } from "../utils/format";
import { splitPayment } from "../utils/payment";
import { SITE } from "../data/site";
import { formatPrice } from "../utils/format";
import { addBooking, addNotification, addPayment, currentMockUser, findBooking, newReference, readBookings, sendMockEmail, updateBooking } from "./mockBookings";
import { nextId, readCollection, writeCollection } from "./mockDb";

/*
  THE ONLY FILE THAT TALKS TO THE BACKEND.
  Pages never call axios directly - they call `authApi.login(...)` etc.
  That way, if the backend URL or response shape changes, you fix it here once.

  Two switches live in the .env file:
    VITE_API_URL   -> where the PHP server lives, e.g. http://localhost:8000
    VITE_USE_MOCK  -> "true" = fake responses so you can test the screens
                      before the backend exists. Set to "false" to go live.
*/

const USE_MOCK = import.meta.env.VITE_USE_MOCK === "true";
export const IS_MOCK = USE_MOCK; // pages use this to show test-only things (like the e-mail preview)

export const TOKEN_KEY = "sarab_token";

// If the backend developer names the routes differently, change them here.
// Auth endpoints below match the backend developer's API documentation v1.1 (PHP files, session cookie + CSRF).
const ENDPOINTS = {
  csrf: "/api/security/csrf.php",
  login: "/api/auth/login.php",
  register: "/api/auth/register.php",
  me: "/api/auth/me.php",
  verifyEmail: "/api/auth/verify-email.php",
  resendVerification: "/api/auth/resend-verification.php",
  forgotPassword: "/api/auth/forgot-password.php",
  verifyOtp: "/api/auth/verify-otp", // mock only - the real backend resets by e-mail link, not a code
  resetPassword: "/api/auth/reset-password.php",
  logout: "/api/auth/logout.php",
  authProfile: "/api/auth/profile.php",
  authChangePassword: "/api/auth/change-password.php",
  menu: "/api/menu",
  menuItem: (id) => `/api/menu/${id}`,
  bookings: "/api/bookings",
  payments: "/api/payments",
  paymentVerify: "/api/payments/verify",
  myBookings: "/api/bookings/mine",
  bookingLookup: "/api/bookings/lookup", // guests: reference + email
  booking: (reference) => `/api/bookings/${reference}`,
  cancelBooking: (reference) => `/api/bookings/${reference}/cancel`,
  payBalance: (reference) => `/api/bookings/${reference}/pay-balance`,
  hotelRooms: "/api/hotel/rooms",
  clubEvents: "/api/club/events",
  hotelAvailability: "/api/hotel/availability",
  contact: "/api/contact",
  newsletter: "/api/newsletter",
  content: (name) => `/api/content/${name}`,
  myPayments: "/api/payments/mine",
  notifications: "/api/notifications",
  readNotification: (id) => `/api/notifications/${id}/read`,
  readAllNotifications: "/api/notifications/read-all",
};

const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: { "Content-Type": "application/json", Accept: "application/json" },
  timeout: 15000,
  // The backend logs customers in with a PHP SESSION COOKIE (not a token), so the browser must send cookies.
  withCredentials: true,
});

// CSRF: every state-changing request (POST/PATCH/DELETE) needs the header X-CSRF-Token.
// We fetch the token once from csrf.php, keep it in memory (never in storage) and refetch after login/logout,
// because the backend ties the token to the session and the session id changes at login.
let csrfToken = null;
export const clearCsrf = () => {
  csrfToken = null;
};
async function getCsrf() {
  if (csrfToken) return csrfToken;
  const { data } = await client.get(ENDPOINTS.csrf);
  csrfToken = data?.csrf_token ?? data?.token ?? data?.data?.csrf_token ?? data?.data?.token ?? (typeof data === "string" ? data : null);
  return csrfToken;
}
const SAFE_METHODS = ["get", "head", "options"];

client.interceptors.request.use(async (config) => {
  if (!USE_MOCK && !SAFE_METHODS.includes((config.method ?? "get").toLowerCase())) {
    const token = await getCsrf();
    if (token) config.headers["X-CSRF-Token"] = token;
  }
  return config;
});

client.interceptors.response.use(undefined, async (error) => {
  const { response, config } = error;
  // Stale CSRF token (403): fetch a fresh one and retry the request once.
  if (response?.status === 403 && config && !config._retried && !SAFE_METHODS.includes((config.method ?? "get").toLowerCase())) {
    config._retried = true;
    clearCsrf();
    return client(config);
  }
  // Session expired / invalidated (401) on a normal call: tell AuthContext to log the customer out locally.
  if (response?.status === 401 && !String(config?.url ?? "").includes("/auth/login") && !String(config?.url ?? "").includes("/auth/me")) {
    window.dispatchEvent(new Event("auth:unauthorized"));
  }
  return Promise.reject(error);
});

// Turns any axios failure into one predictable shape the pages can show:
//   { message: "text for the user", fieldErrors: { email: "..." }, status: 401 }
function toApiError(error) {
  if (error.response) {
    const { data, status } = error.response;
    return {
      message: data?.message || "Something went wrong. Please try again.",
      fieldErrors: data?.errors || {},
      status,
    };
  }
  if (error.request) {
    return {
      message: "Can't reach the server. Check your internet connection and try again.",
      fieldErrors: {},
      status: 0,
    };
  }
  return { message: error.message || "Unexpected error.", fieldErrors: {}, status: 0 };
}

export async function get(url, params) {
  try {
    const response = await client.get(url, { params });
    return response.data?.data ?? {};
  } catch (error) {
    throw toApiError(error);
  }
}

export async function post(url, body) {
  try {
    const response = await client.post(url, body);
    // Backend replies { success, message, data: {...} } - pages only need `data`.
    return response.data?.data ?? {};
  } catch (error) {
    throw toApiError(error);
  }
}

export async function put(url, body) {
  try {
    const response = await client.put(url, body);
    return response.data?.data ?? {};
  } catch (error) {
    throw toApiError(error);
  }
}

export async function del(url) {
  try {
    const response = await client.delete(url);
    return response.data?.data ?? {};
  } catch (error) {
    throw toApiError(error);
  }
}

// The auth endpoints reply { success, message, user } (no `data` wrapper), so they need the whole body.
async function request(method, url, body) {
  try {
    const response = await client.request({ method, url, data: body });
    return response.data ?? {};
  } catch (error) {
    throw toApiError(error);
  }
}

/* ---------------- MOCK MODE (fake backend for testing the UI) ---------------- */

export const wait = (ms = 700) => new Promise((resolve) => setTimeout(resolve, ms));
export const fail = (message, status = 400, fieldErrors = {}) => ({ message, status, fieldErrors });

const mockUser = (overrides = {}) => ({
  id: 1,
  name: "Demo Customer",
  email: "demo@sarab.test",
  phone: "+2348031234567",
  role: "customer",
  ...overrides,
});

const mockApi = {
  async login({ email, password }) {
    await wait();
    // Try password "wrong" to see the error state.
    if (password === "wrong") throw fail("Invalid email or password.", 401);
    // The test admin: log in as admin@test.com (any password) to open /admin.
    if (email.trim().toLowerCase() === "admin@test.com") {
      return { token: "mock-admin-token", user: { id: 99, name: "Site Admin", email: "admin@test.com", phone: "", role: "admin" } };
    }
    const known = readCollection("customers").find((c) => c.email.toLowerCase() === email.trim().toLowerCase());
    if (known && !known.active) throw fail("This account has been deactivated. Please contact us.", 403);
    if (known) return { token: "mock-token-123", user: mockUser({ id: known.id, name: known.name, email: known.email, phone: known.phone }) };
    return { token: "mock-token-123", user: mockUser({ email }) };
  },
  async register({ name, email, phone }) {
    await wait();
    // Try email "taken@test.com" to see a field-level server error.
    if (email === "taken@test.com") {
      throw fail("Please fix the highlighted fields.", 422, { email: "This email is already registered." });
    }
    sendMockEmail("welcome", { user: { name } }, email);
    const customers = readCollection("customers");
    const id = nextId(customers);
    writeCollection("customers", [...customers, { id, name, email, phone, active: true, createdAt: new Date().toISOString() }]);
    return { token: "mock-token-123", user: mockUser({ id, name, email, phone }) };
  },
  async forgotPassword({ email } = {}) {
    await wait();
    sendMockEmail("otp", { user: { name: "Demo Customer" }, code: "1234" }, email ?? "demo@sarab.test");
    return {};
  },
  async verifyOtp({ otp }) {
    await wait();
    // In mock mode the correct code is always 1234.
    if (otp !== "1234") throw fail("That code is incorrect or has expired.", 400);
    return { resetToken: "mock-reset-token" };
  },
  async resetPassword() {
    await wait();
    return {};
  },
  async logout() {
    return {};
  },
  async verifyEmail({ token }) {
    await wait();
    if (token === "bad") throw fail("Invalid verification token.", 400);
    return {};
  },
  async resendVerification() {
    await wait();
    return {};
  },
};

/* ---------------- REAL API ---------------- */

// Backend users have first_name / last_name; the whole site uses one `name`. Convert at this border only.
const fromBackendUser = (u) =>
  u && {
    id: u.id,
    name: [u.first_name, u.last_name].filter(Boolean).join(" ").trim(),
    email: u.email,
    phone: u.phone ?? "",
    role: u.role ?? "customer",
  };
const splitName = (full = "") => {
  const [first = "", ...rest] = full.trim().split(/\s+/);
  return { first_name: first, last_name: rest.join(" ") };
};
// The documented phone format is local (08012345678); our forms hold +234XXXXXXXXXX.
const toLocalPhone = (phone = "") => phone.replace(/^\+234/, "0");
// Backend field names -> our form field names, so server errors land under the right input.
const FIELD_MAP = { first_name: "name", last_name: "name", password_confirmation: "confirm", current_password: "currentPassword", new_password: "newPassword" };
const mapFieldErrors = (error) => ({
  ...error,
  fieldErrors: Object.fromEntries(Object.entries(error.fieldErrors ?? {}).map(([key, value]) => [FIELD_MAP[key] ?? key, Array.isArray(value) ? value[0] : value])),
});

const realApi = {
  async login({ email, password }) {
    const body = await request("post", ENDPOINTS.login, { email, password }).catch((e) => {
      throw mapFieldErrors(e);
    });
    clearCsrf(); // the session id was regenerated, so the old CSRF token is dead
    return { user: fromBackendUser(body.user) };
  },
  // Registering does NOT log the customer in - the e-mail must be verified first.
  async register({ name, email, phone, password }) {
    await request("post", ENDPOINTS.register, {
      ...splitName(name),
      email,
      phone: toLocalPhone(phone),
      password,
      password_confirmation: password,
    }).catch((e) => {
      throw mapFieldErrors(e);
    });
    return { needsVerification: true };
  },
  async me() {
    const body = await request("get", ENDPOINTS.me);
    return { user: fromBackendUser(body.user) };
  },
  verifyEmail: ({ token }) => request("post", ENDPOINTS.verifyEmail, { token }),
  resendVerification: ({ email }) => request("post", ENDPOINTS.resendVerification, { email }),
  forgotPassword: ({ email }) => request("post", ENDPOINTS.forgotPassword, { email }),
  verifyOtp: async () => {
    throw fail("The real backend resets passwords with an e-mail link, not a code.", 400);
  },
  resetPassword: ({ token, password }) =>
    request("post", ENDPOINTS.resetPassword, { token, password, password_confirmation: password }).catch((e) => {
      throw mapFieldErrors(e);
    }),
  async logout() {
    try {
      await request("post", ENDPOINTS.logout, {});
    } finally {
      clearCsrf();
    }
    return {};
  },
};

export const authApi = USE_MOCK ? mockApi : realApi;

/* ---------------- RESTAURANT (menu, reservations, contact, newsletter) ---------------- */

const mockRestaurantApi = {
  async getMenu() {
    await wait(600);
    const items = readCollection("menuItems").filter((item) => !item.hidden);
    const categories = readCollection("menuCategories")
      .slice()
      .sort((x, y) => (x.order ?? 0) - (y.order ?? 0))
      .map((category) => ({ ...category, count: items.filter((item) => item.category === category.id).length }));
    return { totalItems: items.length, categories, items };
  },
  async getMenuItem(id) {
    await wait(400);
    const item = readCollection("menuItems").find((entry) => String(entry.id) === String(id));
    if (!item) throw fail("This dish could not be found.", 404);
    return item;
  },
  async createReservation(payload) {
    await wait();
    const booking = addBooking({
      reference: newReference("BKG"), unit: "restaurant", title: `Table for ${payload.guests}`,
      startDate: payload.date, endDate: null, time: payload.time, guests: Number(payload.guests),
      total: 0, amountPaid: 0, status: "pending", paymentStatus: "not_required",
      details: payload.category ? [["Seating", payload.category]] : [], requests: payload.requests ?? "",
      customer: { name: payload.name, email: payload.email, phone: payload.phone }, createdAt: new Date().toISOString(),
    });
    sendMockEmail("booking_received", { booking }, payload.email);
    addNotification({ userId: booking.userId, type: "booking", title: "Reservation received", text: `We received your table request ${booking.reference}. We will confirm it soon.`, link: `/account/bookings/${booking.reference}` });
    return { reference: booking.reference };
  },
  async sendMessage() {
    await wait();
    return {};
  },
  async subscribe({ email }) {
    await wait(500);
    // Try the email "fail@test.com" to see the error state.
    if (email === "fail@test.com") throw fail("We couldn't subscribe you right now. Please try again.", 500);
    return {};
  },
};

const realRestaurantApi = {
  getMenu: () => get(ENDPOINTS.menu),
  getMenuItem: (id) => get(ENDPOINTS.menuItem(id)),
  createReservation: (payload) => post(ENDPOINTS.bookings, { businessUnit: "restaurant", ...payload }),
  sendMessage: (payload) => post(ENDPOINTS.contact, payload),
  subscribe: (payload) => post(ENDPOINTS.newsletter, payload),
};

export const restaurantApi = USE_MOCK ? mockRestaurantApi : realRestaurantApi;

/* ---------------- HOTEL (rooms, availability, bookings) ---------------- */

const addDay = (date) => addDays(date, 1); // block end dates are inclusive
const overlaps = (aStart, aEnd, bStart, bEnd) => aStart < bEnd && aEnd > bStart;

const mockHotelApi = {
  async getRooms() {
    await wait(600);
    return { rooms: readCollection("rooms").filter((room) => !room.hidden) };
  },
  // Returns one entry per room: can it be booked for these dates and this many guests, and what would it cost?
  // A room is "sold out" when the admin blocked those dates, or when every room of that type is already booked.
  async checkAvailability({ checkIn, checkOut, guests }) {
    await wait(700);
    const nights = nightsBetween(checkIn, checkOut);
    if (nights < 1) throw fail("Check-out must be after check-in.", 422, { checkOut: "Choose a later date." });
    const blocks = readCollection("roomBlocks");
    const bookings = readBookings().filter((b) => b.unit === "hotel" && b.status !== "cancelled" && b.roomId);
    const rooms = readCollection("rooms").filter((room) => !room.hidden).map((room) => {
      const blocked = blocks.some((block) => block.roomId === room.id && overlaps(checkIn, checkOut, block.startDate, addDay(block.endDate)));
      const taken = bookings.filter((b) => b.roomId === room.id && overlaps(checkIn, checkOut, b.startDate, b.endDate)).length;
      const left = Math.max(0, room.roomsTotal - taken);
      let reason = null;
      if (Number(guests) > room.maxGuests) reason = "too_many_guests";
      else if (blocked || left === 0) reason = "sold_out";
      return {
        id: room.id,
        available: reason === null,
        reason,
        roomsLeft: reason === null ? left : 0,
        nights,
        totalPrice: room.pricePerNight * nights,
      };
    });
    return { checkIn, checkOut, nights, rooms };
  },
  async createBooking(payload) {
    await wait();
    const room = readCollection("rooms").find((entry) => entry.id === payload.roomId);
    const nights = nightsBetween(payload.checkIn, payload.checkOut);
    const total = room.pricePerNight * nights;
    const split = splitPayment(total, payload.paymentOption);
    const booking = addBooking({
      reference: newReference("HTL"), unit: "hotel", roomId: room.id, title: room.name, startDate: payload.checkIn, endDate: payload.checkOut, time: null,
      guests: Number(payload.guests), total, amountPaid: 0, status: "pending", paymentStatus: "unpaid", amountDue: split.pay,
      details: [["Nights", String(nights)], ["Bed", room.bed]], requests: payload.requests ?? "",
      customer: { name: payload.name, email: payload.email, phone: payload.phone }, createdAt: new Date().toISOString(),
    });
    return { reference: booking.reference, nights, totalPrice: total, amountDue: split.pay, balance: split.balance };
  },
};

const realHotelApi = {
  getRooms: () => get(ENDPOINTS.hotelRooms),
  checkAvailability: (params) => get(ENDPOINTS.hotelAvailability, params),
  createBooking: (payload) => post(ENDPOINTS.bookings, { businessUnit: "hotel", ...payload }),
};

export const hotelApi = USE_MOCK ? mockHotelApi : realHotelApi;

/* ---------------- CLUB (events and table reservations) ---------------- */

const mockClubApi = {
  async getEvents() {
    await wait(600);
    const today = new Date().toISOString().slice(0, 10);
    const events = readCollection("events").filter((event) => event.active !== false && event.date >= today).sort((x, y) => x.date.localeCompare(y.date));
    return { events, tables: readCollection("clubTables") };
  },
  async createReservation(payload) {
    await wait();
    const event = readCollection("events").find((entry) => String(entry.id) === String(payload.eventId));
    const table = readCollection("clubTables").find((entry) => entry.id === payload.tableType);
    const total = table.minSpend > 0 ? table.minSpend : event.entryFee * Number(payload.guests);
    const split = splitPayment(total, payload.paymentOption);
    const free = total === 0;
    const booking = addBooking({
      reference: newReference("CLB"), unit: "club", eventId: event.id, title: event.title, startDate: event.date, endDate: null, time: event.time,
      guests: Number(payload.guests), total, amountPaid: 0, status: "pending", paymentStatus: free ? "not_required" : "unpaid", amountDue: split.pay,
      details: [["Table", table.label]], requests: payload.requests ?? "",
      customer: { name: payload.name, email: payload.email, phone: payload.phone }, createdAt: new Date().toISOString(),
    });
    if (free) {
      sendMockEmail("booking_received", { booking }, payload.email);
      addNotification({ userId: booking.userId, type: "booking", title: "Reservation received", text: `We received your reservation ${booking.reference}.`, link: `/account/bookings/${booking.reference}` });
    }
    return { reference: booking.reference, amountDue: split.pay, balance: split.balance };
  },
};

const realClubApi = {
  getEvents: () => get(ENDPOINTS.clubEvents),
  createReservation: (payload) => post(ENDPOINTS.bookings, { businessUnit: "club", ...payload }),
};

export const clubApi = USE_MOCK ? mockClubApi : realClubApi;

/* ---------------- PAYMENTS ---------------- */

// Mock only: pretends the customer paid on the gateway. With the real backend the booking response carries a
// `paymentUrl` and the gateway tells the server (webhook) that the payment succeeded - the site never marks a booking paid itself.
export const paymentsApi = {
  async pay({ reference, amount }) {
    if (!USE_MOCK) throw fail("Online payment is handled by the payment page.", 400);
    await wait(900);
    const booking = findBooking(reference);
    if (!booking) throw fail("Booking not found.", 404);
    const amountPaid = Math.min(booking.total, booking.amountPaid + amount);
    const updated = updateBooking(reference, {
      amountPaid,
      status: booking.status === "pending" ? "confirmed" : booking.status,
      paymentStatus: amountPaid >= booking.total ? "paid" : "deposit_paid",
    });
    sendMockEmail("payment_received", { booking: updated, paid: amount }, updated.customer.email);
    const payment = addPayment({
      bookingRef: reference, unit: booking.unit, customerName: booking.customer.name, customerEmail: booking.customer.email, amount, status: "success",
    });
    addNotification({ userId: booking.userId, type: "payment", title: "Payment received", text: `We received ${formatPrice(amount)} for ${reference}.`, link: `/account/bookings/${reference}` });
    if (booking.status === "pending") {
      addNotification({ userId: booking.userId, type: "booking", title: "Booking confirmed", text: `Your booking ${reference} is confirmed.`, link: `/account/bookings/${reference}` });
    }
    return { reference, amount, paymentReference: payment.reference };
  },
  // The logged-in customer's own payments (mock: matched through their bookings).
  async history() {
    if (!USE_MOCK) return get(ENDPOINTS.myPayments);
    await wait(400);
    const mine = new Set(mineBookings().map((b) => b.reference));
    return { payments: readCollection("payments").filter((payment) => mine.has(payment.bookingRef)) };
  },
};

/* ---------------- CUSTOMER PORTAL (my bookings, profile) ---------------- */

const hoursUntil = (booking) => {
  const [y, m, d] = booking.startDate.split("-").map(Number);
  return (new Date(y, m - 1, d).getTime() - Date.now()) / 3600000;
};

// Mock: a customer only sees their own bookings (the real server does this from the login token).
const mineBookings = () => {
  const user = currentMockUser();
  return readBookings().filter((booking) => booking.userId === (user?.id ?? 1));
};

const mockBookingsApi = {
  async list() {
    await wait(500);
    return { bookings: mineBookings() };
  },
  async get(reference) {
    await wait(400);
    const booking = findBooking(reference);
    if (!booking) throw fail("We could not find this booking.", 404);
    return booking;
  },
  // Guests (no account) find a booking with its reference + the e-mail used to book.
  async lookup({ reference, email }) {
    await wait(500);
    const booking = findBooking(String(reference).trim().toUpperCase());
    if (!booking || booking.customer?.email?.toLowerCase() !== String(email).trim().toLowerCase()) {
      throw fail("We could not find a booking with those details. Check the reference and the email you used.", 404);
    }
    return booking;
  },
  async cancel(reference) {
    await wait();
    const booking = findBooking(reference);
    if (!booking) throw fail("We could not find this booking.", 404);
    if (booking.status === "cancelled" || booking.status === "completed") throw fail("This booking can no longer be cancelled.", 409);
    if (hoursUntil(booking) < SITE.cancelHoursBefore) {
      throw fail(`Online cancellation closes ${SITE.cancelHoursBefore} hours before the booking. Please contact us.`, 409);
    }
    const updated = updateBooking(reference, { status: "cancelled", paymentStatus: booking.amountPaid > 0 ? "refund_pending" : booking.paymentStatus });
    sendMockEmail("booking_cancelled", { booking: updated }, updated.customer.email);
    addNotification({ userId: booking.userId, type: "booking", title: "Booking cancelled", text: `Your booking ${reference} was cancelled.`, link: `/account/bookings/${reference}` });
    return updated;
  },
  // Real backend: returns { paymentUrl } for the gateway. Mock: pays the balance straight away.
  async payBalance(reference) {
    const booking = findBooking(reference);
    if (!booking) throw fail("We could not find this booking.", 404);
    await paymentsApi.pay({ reference, amount: booking.total - booking.amountPaid });
    return { reference };
  },
  // The page the gateway sends the customer back to calls this. The SERVER checks with the gateway - never trust the URL alone.
  async verifyPayment(reference) {
    await wait(900);
    const booking = findBooking(reference);
    if (!booking) throw fail("We could not find a payment for this booking.", 404);
    return { booking, paid: booking.amountPaid > 0 };
  },
};

const realBookingsApi = {
  list: () => get(ENDPOINTS.myBookings),
  get: (reference) => get(ENDPOINTS.booking(reference)),
  lookup: ({ reference, email }) => get(ENDPOINTS.bookingLookup, { reference, email }),
  cancel: (reference, extra = {}) => post(ENDPOINTS.cancelBooking(reference), extra),
  payBalance: (reference) => post(ENDPOINTS.payBalance(reference), {}),
  verifyPayment: (reference) => get(ENDPOINTS.paymentVerify, { reference }),
};

export const bookingsApi = USE_MOCK ? mockBookingsApi : realBookingsApi;

const mockAccountApi = {
  async updateProfile({ name, phone }) {
    await wait();
    const me = currentMockUser();
    const customers = readCollection("customers");
    writeCollection("customers", customers.map((c) => (c.id === me?.id ? { ...c, name, phone } : c)));
    return { user: mockUser({ id: me?.id ?? 1, email: me?.email ?? "demo@sarab.test", name, phone }) };
  },
  async changePassword({ currentPassword }) {
    await wait();
    // Try the current password "wrong" to see the error state.
    if (currentPassword === "wrong") throw fail("Your current password is incorrect.", 422, { currentPassword: "Incorrect password." });
    return {};
  },
};

const realAccountApi = {
  // PATCH profile.php edits first_name, last_name and phone only (e-mail cannot be changed here).
  async updateProfile({ name, phone }) {
    const names = splitName(name);
    await request("patch", ENDPOINTS.authProfile, { ...names, phone: toLocalPhone(phone) }).catch((e) => {
      throw mapFieldErrors(e);
    });
    return { user: { name: `${names.first_name} ${names.last_name}`.trim(), phone } };
  },
  changePassword: ({ currentPassword, newPassword }) =>
    request("post", ENDPOINTS.authChangePassword, {
      current_password: currentPassword,
      new_password: newPassword,
      password_confirmation: newPassword,
    }).catch((e) => {
      throw mapFieldErrors(e);
    }),
};

export const accountApi = USE_MOCK ? mockAccountApi : realAccountApi;

/* ---------------- WEBSITE CONTENT (what the admin edits) + NOTIFICATIONS ---------------- */

export const contentApi = {
  // Mock: the shared test database answers straight away. Real: GET /api/content/{name} -> { items: [...] }
  readNow: (name) => readCollection(name),
  get: (name) => get(ENDPOINTS.content(name)),
};

const mineNotifications = () => {
  const user = currentMockUser();
  return readCollection("notifications").filter((n) => n.userId === (user?.id ?? 1));
};

const mockNotificationsApi = {
  async list() {
    await wait(300);
    const notifications = mineNotifications().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return { notifications, unread: notifications.filter((n) => !n.read).length };
  },
  async markRead(id) {
    writeCollection("notifications", readCollection("notifications").map((n) => (n.id === id ? { ...n, read: true } : n)));
    return {};
  },
  async markAllRead() {
    const ids = new Set(mineNotifications().map((n) => n.id));
    writeCollection("notifications", readCollection("notifications").map((n) => (ids.has(n.id) ? { ...n, read: true } : n)));
    return {};
  },
};

const realNotificationsApi = {
  list: () => get(ENDPOINTS.notifications),
  markRead: (id) => post(ENDPOINTS.readNotification(id), {}),
  markAllRead: () => post(ENDPOINTS.readAllNotifications, {}),
};

export const notificationsApi = USE_MOCK ? mockNotificationsApi : realNotificationsApi;

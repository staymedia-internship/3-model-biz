import { addDays, nightsBetween, todayString } from "../utils/format";
import { del, fail, get, hotelApi, IS_MOCK, post, put, wait } from "./api";
import { addBooking, addNotification, addPayment, newReference, readBookings, sendMockEmail, updateBooking, writeBookings } from "./mockBookings";
import { nextId, readCollection, writeCollection } from "./mockDb";

/*
  EVERYTHING THE ADMIN DASHBOARD CAN DO.
  Test mode: works on the shared test database (services/mockDb.js).
  Real mode: calls the /api/admin/... routes listed in API_CONTRACT.md section 25. The server must check that the
  logged-in user has role "admin" on EVERY one of them - hiding the screens in the browser is not security.
*/

const A = "/api/admin";
const MANAGED = [
  "menuCategories", "menuItems", "rooms", "roomBlocks", "events", "clubTables", "clubFacilities", "clubRules",
  "hotelFacilities", "hotelRules", "restaurantFacilities", "restaurantServices", "openingHours", "gallery",
  "posts", "reviews", "faqs", "timeline", "team", "pages", "siteInfo",
];

const inRange = (iso, from, to) => (!from || iso.slice(0, 10) >= from) && (!to || iso.slice(0, 10) <= to);

function bookingFilter(rows, f = {}) {
  const q = (f.q ?? "").trim().toLowerCase();
  return rows.filter(
    (b) =>
      (!f.unit || f.unit === "all" || b.unit === f.unit) &&
      (!f.status || f.status === "all" || b.status === f.status) &&
      (!f.roomId || b.roomId === f.roomId) &&
      (!f.eventId || String(b.eventId) === String(f.eventId)) &&
      (!f.payment || f.payment === "all" || b.paymentStatus === f.payment) &&
      inRange(b.createdAt, f.from, f.to) &&
      (!q || [b.reference, b.title, b.customer.name, b.customer.email, b.customer.phone].some((x) => String(x ?? "").toLowerCase().includes(q))),
  );
}

const sum = (rows, pick) => rows.reduce((total, row) => total + (pick(row) || 0), 0);

const mockAdmin = {
  async overview() {
    await wait(400);
    const bookings = readBookings();
    const payments = readCollection("payments").filter((p) => p.status === "success");
    const customers = readCollection("customers");
    const today = todayString();
    const days = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13));
    const month = today.slice(0, 7);
    return {
      totals: {
        bookings: bookings.length,
        pending: bookings.filter((b) => b.status === "pending").length,
        revenue: sum(payments, (p) => p.amount),
        revenueThisMonth: sum(payments.filter((p) => p.createdAt.startsWith(month)), (p) => p.amount),
        customers: customers.length,
        outstanding: sum(bookings.filter((b) => b.status !== "cancelled"), (b) => b.total - b.amountPaid),
        todayArrivals: bookings.filter((b) => b.startDate === today && b.status !== "cancelled").length,
      },
      byUnit: ["restaurant", "hotel", "club"].map((unit) => ({
        unit,
        bookings: bookings.filter((b) => b.unit === unit).length,
        revenue: sum(payments.filter((p) => p.unit === unit), (p) => p.amount),
      })),
      byStatus: ["pending", "confirmed", "completed", "cancelled"].map((status) => ({ status, count: bookings.filter((b) => b.status === status).length })),
      daily: days.map((date) => ({
        date,
        bookings: bookings.filter((b) => b.createdAt.startsWith(date)).length,
        revenue: sum(payments.filter((p) => p.createdAt.startsWith(date)), (p) => p.amount),
      })),
      recent: bookings.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6),
    };
  },

  async bookings(filters) {
    await wait(300);
    return { bookings: bookingFilter(readBookings(), filters).sort((a, b) => b.createdAt.localeCompare(a.createdAt)) };
  },
  async booking(reference) {
    await wait(200);
    const booking = readBookings().find((b) => b.reference === reference);
    if (!booking) throw fail("Booking not found.", 404);
    return { booking, payments: readCollection("payments").filter((p) => p.bookingRef === reference) };
  },
  // patch can hold: status, paymentStatus, adminNote
  async updateBooking(reference, patch) {
    await wait(400);
    const before = readBookings().find((b) => b.reference === reference);
    if (!before) throw fail("Booking not found.", 404);
    const updated = updateBooking(reference, patch);
    if (patch.status && patch.status !== before.status) {
      if (patch.status === "confirmed") sendMockEmail("booking_confirmed", { booking: updated }, updated.customer.email);
      if (patch.status === "cancelled") sendMockEmail("booking_cancelled", { booking: updated }, updated.customer.email);
      addNotification({ userId: updated.userId, type: "booking", title: `Booking ${patch.status}`, text: `Your booking ${reference} is now ${patch.status}.`, link: `/account/bookings/${reference}` });
    }
    return { booking: updated };
  },
  // Cash / bank transfer taken at the desk.
  async recordPayment(reference, { amount, method }) {
    await wait(400);
    const booking = readBookings().find((b) => b.reference === reference);
    if (!booking) throw fail("Booking not found.", 404);
    const value = Number(amount);
    if (!(value > 0)) throw fail("Enter an amount above zero.", 422, { amount: "Enter an amount above zero." });
    if (value > booking.total - booking.amountPaid) throw fail("That is more than the balance.", 422, { amount: "More than the balance due." });
    const amountPaid = booking.amountPaid + value;
    const updated = updateBooking(reference, {
      amountPaid,
      paymentStatus: amountPaid >= booking.total ? "paid" : "deposit_paid",
      status: booking.status === "pending" ? "confirmed" : booking.status,
    });
    addPayment({ bookingRef: reference, unit: booking.unit, customerName: booking.customer.name, customerEmail: booking.customer.email, amount: value, status: "success", method });
    addNotification({ userId: booking.userId, type: "payment", title: "Payment received", text: `We recorded a payment of ₦${value.toLocaleString()} for ${reference}.`, link: `/account/bookings/${reference}` });
    return { booking: updated };
  },

  // Walk-in / phone booking created by staff on a customer's behalf.
  async createBooking(p) {
    await wait(500);
    const errors = {};
    if (!["restaurant", "hotel", "club"].includes(p.unit)) errors.unit = "Choose a business.";
    if (p.customerId === undefined || p.customerId === "") {
      if (!p.name?.trim()) errors.name = "Enter the customer's name.";
      if (!/^\S+@\S+\.\S+$/.test(p.email ?? "")) errors.email = "Enter a valid email.";
      if (!p.phone?.trim()) errors.phone = "Enter a phone number.";
      if (!errors.email && readCollection("customers").some((c) => c.email.toLowerCase() === p.email.toLowerCase())) errors.email = "A customer with this email exists. Choose them from the list.";
    }
    const guests = Number(p.guests);
    if (!(guests >= 1)) errors.guests = "Enter at least 1 guest.";
    if (p.unit === "restaurant") {
      if (!p.date) errors.date = "Choose a date.";
      if (!p.time) errors.time = "Choose a time.";
    }
    if (p.unit === "hotel") {
      if (!p.roomId) errors.roomId = "Choose a room.";
      if (!p.checkIn) errors.checkIn = "Choose check-in.";
      if (!p.checkOut) errors.checkOut = "Choose check-out.";
      else if (p.checkIn && nightsBetween(p.checkIn, p.checkOut) < 1) errors.checkOut = "Must be after check-in.";
    }
    if (p.unit === "club") {
      if (!p.eventId) errors.eventId = "Choose an event.";
      if (!p.tableType) errors.tableType = "Choose a table option.";
    }
    if (Object.keys(errors).length) throw fail("Please fix the highlighted fields.", 422, errors);

    let customer;
    if (p.customerId !== undefined && p.customerId !== "") {
      customer = readCollection("customers").find((c) => c.id === Number(p.customerId));
      if (!customer) throw fail("Customer not found.", 404);
    } else {
      const list = readCollection("customers");
      customer = { id: nextId(list), name: p.name.trim(), email: p.email.trim(), phone: p.phone.trim(), active: true, createdAt: new Date().toISOString() };
      writeCollection("customers", [...list, customer]);
    }

    let record;
    if (p.unit === "restaurant") {
      record = { unit: "restaurant", title: `Table for ${guests}`, startDate: p.date, time: p.time, total: 0, details: p.seating ? [["Seating", p.seating]] : [] };
    } else if (p.unit === "hotel") {
      const room = readCollection("rooms").find((r) => r.id === p.roomId);
      if (guests > room.maxGuests) throw fail(`${room.name} sleeps ${room.maxGuests} guests at most.`, 422, { guests: `Maximum ${room.maxGuests}.` });
      const check = await hotelApi.checkAvailability({ checkIn: p.checkIn, checkOut: p.checkOut, guests });
      const free = check.rooms.find((r) => r.id === room.id);
      if (!free?.available) throw fail("That room is not available for those dates.", 409, { roomId: "Not available for these dates." });
      const nights = nightsBetween(p.checkIn, p.checkOut);
      record = { unit: "hotel", roomId: room.id, title: room.name, startDate: p.checkIn, endDate: p.checkOut, total: room.pricePerNight * nights, details: [["Nights", String(nights)], ["Bed", room.bed]] };
    } else {
      const event = readCollection("events").find((e) => String(e.id) === String(p.eventId));
      const table = readCollection("clubTables").find((t) => t.id === p.tableType);
      if (guests > table.maxGuests) throw fail(`${table.label} fits ${table.maxGuests} guests at most.`, 422, { guests: `Maximum ${table.maxGuests}.` });
      record = { unit: "club", eventId: event.id, title: event.title, startDate: event.date, time: event.time, total: table.minSpend > 0 ? table.minSpend : event.entryFee * guests, details: [["Table", table.label]] };
    }
    const received = Number(p.amountReceived) || 0;
    if (received < 0 || received > record.total) throw fail("Amount received can't be more than the total.", 422, { amountReceived: "More than the total." });
    const prefix = { restaurant: "BKG", hotel: "HTL", club: "CLB" }[p.unit];
    const booking = addBooking({
      reference: newReference(prefix), endDate: null, time: null, requests: p.requests ?? "", adminNote: "Created by staff", userId: customer.id,
      guests, amountPaid: received, status: p.status || "confirmed",
      paymentStatus: record.total === 0 ? "not_required" : received >= record.total ? "paid" : received > 0 ? "deposit_paid" : "unpaid",
      customer: { name: customer.name, email: customer.email, phone: customer.phone }, createdAt: new Date().toISOString(),
      ...record,
    });
    if (received > 0) {
      addPayment({ bookingRef: booking.reference, unit: booking.unit, customerName: customer.name, customerEmail: customer.email, amount: received, status: "success", method: p.method || "cash" });
    }
    sendMockEmail("booking_received", { booking }, customer.email);
    addNotification({ userId: customer.id, type: "booking", title: "Booking created for you", text: `We booked ${booking.title} for you (${booking.reference}).`, link: `/account/bookings/${booking.reference}` });
    return { booking };
  },
  // Only bookings with no money taken can be deleted. Otherwise cancel and refund, so the financial records stay correct.
  async deleteBooking(reference) {
    await wait(300);
    const booking = readBookings().find((b) => b.reference === reference);
    if (!booking) throw fail("Booking not found.", 404);
    if (booking.amountPaid > 0 && booking.paymentStatus !== "refunded") throw fail("This booking has payments on it. Cancel it and refund instead of deleting.", 409);
    writeBookings(readBookings().filter((b) => b.reference !== reference));
    return {};
  },

  async createCustomer({ name, email, phone }) {
    await wait(400);
    const errors = {};
    if (!name?.trim()) errors.name = "Enter a name.";
    if (!/^\S+@\S+\.\S+$/.test(email ?? "")) errors.email = "Enter a valid email.";
    else if (readCollection("customers").some((c) => c.email.toLowerCase() === email.trim().toLowerCase())) errors.email = "A customer with this email already exists.";
    if (!phone?.trim()) errors.phone = "Enter a phone number.";
    if (Object.keys(errors).length) throw fail("Please fix the highlighted fields.", 422, errors);
    const list = readCollection("customers");
    const customer = { id: nextId(list), name: name.trim(), email: email.trim(), phone: phone.trim(), active: true, createdAt: new Date().toISOString() };
    writeCollection("customers", [...list, customer]);
    return { customer };
  },
  async deleteCustomer(id) {
    await wait(300);
    if (readBookings().some((b) => b.userId === Number(id))) throw fail("This customer has bookings, so the record can't be deleted. Deactivate the account instead.", 409);
    writeCollection("customers", readCollection("customers").filter((c) => c.id !== Number(id)));
    return {};
  },
  async get(name, id) {
    if (!MANAGED.includes(name)) throw fail("Unknown section.", 404);
    await wait(150);
    const item = readCollection(name).find((entry) => String(entry.id) === String(id));
    if (!item) throw fail("Not found.", 404);
    return { item };
  },

  async payments(filters = {}) {
    await wait(300);
    const q = (filters.q ?? "").trim().toLowerCase();
    return {
      payments: readCollection("payments").filter(
        (p) =>
          (!filters.status || filters.status === "all" || p.status === filters.status) &&
          (!filters.unit || filters.unit === "all" || p.unit === filters.unit) &&
          inRange(p.createdAt, filters.from, filters.to) &&
          (!q || [p.reference, p.bookingRef, p.customerName, p.customerEmail].some((x) => String(x).toLowerCase().includes(q))),
      ),
    };
  },
  async markRefunded(reference) {
    await wait(400);
    const updated = updateBooking(reference, { paymentStatus: "refunded" });
    if (!updated) throw fail("Booking not found.", 404);
    return { booking: updated };
  },

  async customers(filters = {}) {
    await wait(300);
    const q = (filters.q ?? "").trim().toLowerCase();
    const bookings = readBookings();
    const customers = readCollection("customers")
      .filter((c) => !q || [c.name, c.email, c.phone].some((x) => String(x ?? "").toLowerCase().includes(q)))
      .map((c) => {
        const mine = bookings.filter((b) => b.userId === c.id);
        return { ...c, bookingCount: mine.length, totalSpent: sum(mine, (b) => b.amountPaid) };
      });
    return { customers };
  },
  async customer(id) {
    await wait(250);
    const customer = readCollection("customers").find((c) => c.id === Number(id));
    if (!customer) throw fail("Customer not found.", 404);
    return { customer, bookings: readBookings().filter((b) => b.userId === customer.id) };
  },
  async updateCustomer(id, patch) {
    await wait(300);
    writeCollection("customers", readCollection("customers").map((c) => (c.id === Number(id) ? { ...c, ...patch } : c)));
    return {};
  },

  // ---- editable content (menu, rooms, events, blog...) ----
  async list(name) {
    if (!MANAGED.includes(name)) throw fail("Unknown section.", 404);
    await wait(150);
    return { items: readCollection(name) };
  },
  async save(name, record) {
    if (!MANAGED.includes(name)) throw fail("Unknown section.", 404);
    await wait(350);
    const list = readCollection(name);
    if (record.id !== undefined && list.some((item) => item.id === record.id)) {
      writeCollection(name, list.map((item) => (item.id === record.id ? { ...item, ...record } : item)));
      return { item: record };
    }
    const item = { ...record, id: record.id ?? nextId(list) };
    writeCollection(name, [...list, item]);
    return { item };
  },
  async remove(name, id) {
    if (!MANAGED.includes(name)) throw fail("Unknown section.", 404);
    await wait(250);
    writeCollection(name, readCollection(name).filter((item) => item.id !== id));
    return {};
  },
  // Test mode shrinks the picture and keeps it inside the record. Real mode uploads the file and gets back a web address.
  async upload(file) {
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(fail("Could not read that file."));
      reader.readAsDataURL(file);
    });
    const image = await new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(fail("That file is not a picture we can use."));
      img.src = dataUrl;
    });
    const scale = Math.min(1, 900 / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(image.width * scale);
    canvas.height = Math.round(image.height * scale);
    canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
    return { url: canvas.toDataURL("image/jpeg", 0.8) };
  },

  // ---- reports ----
  async report(type, { from, to } = {}) {
    await wait(400);
    const bookings = bookingFilter(readBookings(), { from, to });
    const payments = readCollection("payments").filter((p) => inRange(p.createdAt, from, to));
    const customers = readCollection("customers").filter((c) => inRange(c.createdAt, from, to));
    if (type === "bookings") {
      return {
        summary: [["Bookings", bookings.length], ["Confirmed", bookings.filter((b) => b.status === "confirmed").length], ["Cancelled", bookings.filter((b) => b.status === "cancelled").length], ["Guests", sum(bookings, (b) => b.guests)]],
        columns: ["Reference", "Business", "Booking", "Customer", "Date", "Guests", "Status", "Total"],
        rows: bookings.map((b) => [b.reference, b.unit, b.title, b.customer.name, b.startDate, b.guests, b.status, b.total]),
      };
    }
    if (type === "payments") {
      const ok = payments.filter((p) => p.status === "success");
      return {
        summary: [["Successful", ok.length], ["Failed", payments.length - ok.length], ["Money received", sum(ok, (p) => p.amount)]],
        columns: ["Payment ref", "Booking", "Customer", "Business", "Method", "Status", "Amount", "Date"],
        rows: payments.map((p) => [p.reference, p.bookingRef, p.customerName, p.unit, p.method, p.status, p.amount, p.createdAt.slice(0, 10)]),
      };
    }
    if (type === "customers") {
      return {
        summary: [["New customers", customers.length], ["Active", customers.filter((c) => c.active).length]],
        columns: ["Name", "Email", "Phone", "Joined", "Bookings", "Total paid", "Active"],
        rows: readCollection("customers").map((c) => {
          const mine = readBookings().filter((b) => b.userId === c.id);
          return [c.name, c.email, c.phone, c.createdAt.slice(0, 10), mine.length, sum(mine, (b) => b.amountPaid), c.active ? "yes" : "no"];
        }),
      };
    }
    // business activity: one row per business
    const units = ["restaurant", "hotel", "club"];
    return {
      summary: [["Bookings", bookings.length], ["Revenue", sum(payments.filter((p) => p.status === "success"), (p) => p.amount)]],
      columns: ["Business", "Bookings", "Cancelled", "Guests", "Booked value", "Money received"],
      rows: units.map((u) => {
        const mine = bookings.filter((b) => b.unit === u);
        return [u, mine.length, mine.filter((b) => b.status === "cancelled").length, sum(mine, (b) => b.guests), sum(mine, (b) => b.total), sum(payments.filter((p) => p.unit === u && p.status === "success"), (p) => p.amount)];
      }),
    };
  },
};

const qs = (params = {}) => Object.fromEntries(Object.entries(params).filter(([, v]) => v !== "" && v != null));

const realAdmin = {
  overview: () => get(`${A}/overview`),
  bookings: (f) => get(`${A}/bookings`, qs(f)),
  booking: (ref) => get(`${A}/bookings/${ref}`),
  updateBooking: (ref, patch) => put(`${A}/bookings/${ref}`, patch),
  recordPayment: (ref, body) => post(`${A}/bookings/${ref}/payments`, body),
  payments: (f) => get(`${A}/payments`, qs(f)),
  markRefunded: (ref) => post(`${A}/bookings/${ref}/refund`, {}),
  createBooking: (body) => post(`${A}/bookings`, body),
  deleteBooking: (ref) => del(`${A}/bookings/${ref}`),
  createCustomer: (body) => post(`${A}/customers`, body),
  deleteCustomer: (id) => del(`${A}/customers/${id}`),
  get: (name, id) => get(`${A}/content/${name}/${id}`),
  customers: (f) => get(`${A}/customers`, qs(f)),
  customer: (id) => get(`${A}/customers/${id}`),
  updateCustomer: (id, patch) => put(`${A}/customers/${id}`, patch),
  list: (name) => get(`${A}/content/${name}`),
  save: (name, record) => (record.id === undefined ? post(`${A}/content/${name}`, record) : put(`${A}/content/${name}/${record.id}`, record)),
  remove: (name, id) => del(`${A}/content/${name}/${id}`),
  upload: async (file) => {
    const form = new FormData();
    form.append("file", file);
    return post(`${A}/uploads`, form);
  },
  report: (type, range) => get(`${A}/reports/${type}`, qs(range)),
};

export const adminApi = IS_MOCK ? mockAdmin : realAdmin;

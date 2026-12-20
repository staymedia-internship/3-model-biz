import { SITE } from "../data/site";
import { REVIEWS, BLOG_POSTS, GALLERY_ALL, TIMELINE, CHEFS } from "../data/content";
import { PRIVACY, TERMS, FAQS, BLOG_BODIES } from "../features/info/data/pages";
import { MENU_DATA, MENU_DETAILS } from "../features/restaurant/data/menu";
import { FACILITIES, SERVICES, HOURS } from "../features/restaurant/data/content";
import { ROOMS, HOTEL_FACILITIES, HOTEL_POLICIES } from "../features/hotel/data/rooms";
import { CLUB_FACILITIES, CLUB_RULES, TABLE_TYPES, buildEvents } from "../features/club/data/club";
import { addDays, todayString } from "../utils/format";

/*
  STARTING DATA for the test database (mock mode only). Everything the admin dashboard can edit starts here,
  built from the same sample content the public pages used before. The real backend replaces all of this with a database.
*/

const withIds = (list) => list.map((item, index) => ({ id: item.id ?? index + 1, ...item }));

const MONTHS = { Jan: "01", Feb: "02", Mar: "03", Apr: "04", May: "05", Jun: "06", Jul: "07", Aug: "08", Sep: "09", Oct: "10", Nov: "11", Dec: "12" };

// ---- website content ----
function posts() {
  return withIds(
    BLOG_POSTS.map(({ day, month, ...post }) => ({
      ...post,
      date: `2026-${MONTHS[month]}-${day}`,
      published: true,
      body: (BLOG_BODIES[post.slug] ?? [post.excerpt]).join("\n\n"),
    })),
  );
}

const pageToText = (page) => ({
  title: page.title,
  updated: page.updated,
  intro: page.intro,
  // Editable as plain text: "## Heading" starts a section, blank lines separate paragraphs.
  text: page.sections.map((section) => `## ${section.heading}\n\n${section.body.join("\n\n")}`).join("\n\n"),
});

export const SEEDS = {
  menuCategories: () =>
    MENU_DATA.categories.map(({ count: _n, ...category }, index) => ({ ...category, order: index + 1 })),
  menuItems: () => MENU_DATA.items.map((item) => ({ ...item, ...MENU_DETAILS[item.id], available: MENU_DETAILS[item.id]?.available ?? true })),
  rooms: () => ROOMS.map((room) => ({ ...room })),
  roomBlocks: () => {
    // Sample: the Executive Room is full over Christmas week. Admins add/remove blocks on the Availability page.
    const year = new Date().getFullYear();
    const startYear = todayString() > `${year}-12-31` ? year + 1 : year;
    return [{ id: 1, roomId: "executive", startDate: `${startYear}-12-24`, endDate: `${startYear}-12-31`, reason: "Christmas week (sample block)" }];
  },
  events: () => withIds(buildEvents().map((event) => ({ ...event, active: true }))),
  clubTables: () => TABLE_TYPES.map((table) => ({ ...table })),
  clubFacilities: () => withIds(CLUB_FACILITIES),
  clubRules: () => withIds(CLUB_RULES),
  hotelFacilities: () => withIds(HOTEL_FACILITIES),
  hotelRules: () => withIds(HOTEL_POLICIES),
  restaurantFacilities: () => withIds(FACILITIES),
  restaurantServices: () => withIds(SERVICES),
  openingHours: () => withIds(HOURS.map((row) => ({ ...row, time: row.time ?? "" }))),
  gallery: () => withIds(GALLERY_ALL),
  posts,
  reviews: () => withIds(REVIEWS.map((review) => ({ ...review, published: true }))),
  faqs: () => withIds(FAQS.map((faq) => ({ ...faq, question: faq.q, answer: faq.a, q: undefined, a: undefined }))),
  timeline: () => withIds(TIMELINE),
  team: () => withIds(CHEFS),
  pages: () => [{ id: "privacy", ...pageToText(PRIVACY) }, { id: "terms", ...pageToText(TERMS) }],
  siteInfo: () => [
    {
      id: "site",
      name: SITE.name,
      tagline: SITE.tagline,
      phone: SITE.phone,
      email: SITE.email,
      address: SITE.address,
      fullAddress: SITE.fullAddress,
      hours: SITE.hours,
      whatsapp: SITE.whatsapp,
      promo: SITE.promo,
      description: SITE.description,
      homeHeading: "Dine. Stay. Celebrate.",
      homeText: "A restaurant, a hotel and a club in one place. Choose where you're headed and book online in minutes.",
      depositPercent: SITE.depositPercent,
      cancelHoursBefore: SITE.cancelHoursBefore,
    },
  ],

  // ---- people, bookings, money ----
  customers: () => {
    const t = todayString();
    return [
      { id: 1, name: "Demo Customer", email: "demo@sarab.test", phone: "+2348031234567", active: true, createdAt: `${addDays(t, -60)}T09:00:00` },
      { id: 2, name: "Chioma Eze", email: "chioma.eze@example.com", phone: "+2348027654321", active: true, createdAt: `${addDays(t, -45)}T11:30:00` },
      { id: 3, name: "Tunde Bakare", email: "tunde.bakare@example.com", phone: "+2347012345678", active: true, createdAt: `${addDays(t, -30)}T16:10:00` },
      { id: 4, name: "Amaka Obi", email: "amaka.obi@example.com", phone: "+2349011122233", active: true, createdAt: `${addDays(t, -21)}T08:45:00` },
      { id: 5, name: "Ibrahim Musa", email: "ibrahim.musa@example.com", phone: "+2348066677788", active: true, createdAt: `${addDays(t, -12)}T19:20:00` },
      { id: 6, name: "Folake Adeyemi", email: "folake.adeyemi@example.com", phone: "+2348133344455", active: false, createdAt: `${addDays(t, -9)}T13:05:00` },
      { id: 7, name: "Emeka Nwosu", email: "emeka.nwosu@example.com", phone: "+2348099988877", active: true, createdAt: `${addDays(t, -3)}T10:15:00` },
    ];
  },
  bookings: () => {
    const t = todayString();
    const customers = SEEDS.customers();
    const make = (userId, o) => {
      const c = customers.find((x) => x.id === userId);
      return {
        endDate: null, time: null, requests: "", details: [], adminNote: "", roomId: null,
        customer: { name: c.name, email: c.email, phone: c.phone }, userId,
        createdAt: `${addDays(t, -o.ago)}T${o.at ?? "12:00"}:00`,
        ...o,
      };
    };
    return [
      // Demo Customer (the account used when you log in during testing)
      make(1, { reference: "HTL-2041", unit: "hotel", title: "Deluxe Room", roomId: "deluxe", startDate: addDays(t, 14), endDate: addDays(t, 16), guests: 2, total: 130000, amountPaid: 39000, status: "confirmed", paymentStatus: "deposit_paid", details: [["Nights", "2"], ["Bed", "1 King bed"]], ago: 10 }),
      make(1, { reference: "BKG-3310", unit: "restaurant", title: "Table for 4", startDate: addDays(t, 3), time: "19:30", guests: 4, total: 0, amountPaid: 0, status: "pending", paymentStatus: "not_required", details: [["Seating", "Indoor"]], requests: "Window table please", ago: 1 }),
      make(1, { reference: "CLB-5120", unit: "club", title: "Afrobeats Friday", startDate: addDays(t, 5), time: "10:00 PM", guests: 6, total: 150000, amountPaid: 150000, status: "confirmed", paymentStatus: "paid", details: [["Table", "VIP table"]], ago: 4 }),
      make(1, { reference: "HTL-1187", unit: "hotel", title: "Standard Room", roomId: "standard", startDate: addDays(t, -40), endDate: addDays(t, -38), guests: 1, total: 90000, amountPaid: 90000, status: "completed", paymentStatus: "paid", details: [["Nights", "2"], ["Bed", "1 Queen bed"]], ago: 50 }),
      make(1, { reference: "BKG-2987", unit: "restaurant", title: "Table for 2", startDate: addDays(t, -20), time: "20:00", guests: 2, total: 0, amountPaid: 0, status: "cancelled", paymentStatus: "not_required", details: [["Seating", "Outdoor"]], ago: 25 }),
      // other customers (visible to admins only)
      make(2, { reference: "HTL-2102", unit: "hotel", title: "Executive Room", roomId: "executive", startDate: addDays(t, 6), endDate: addDays(t, 9), guests: 2, total: 255000, amountPaid: 255000, status: "confirmed", paymentStatus: "paid", details: [["Nights", "3"], ["Bed", "1 King bed"]], ago: 6 }),
      make(2, { reference: "CLB-5098", unit: "club", title: "Live Band Night", startDate: addDays(t, 2), time: "9:00 PM", guests: 4, total: 50000, amountPaid: 15000, status: "confirmed", paymentStatus: "deposit_paid", details: [["Table", "Standard table"]], ago: 3 }),
      make(3, { reference: "BKG-3302", unit: "restaurant", title: "Table for 6", startDate: addDays(t, 1), time: "13:00", guests: 6, total: 0, amountPaid: 0, status: "pending", paymentStatus: "not_required", details: [["Seating", "Private dining room"]], requests: "Birthday lunch", ago: 0, at: "08:30" }),
      make(3, { reference: "HTL-2088", unit: "hotel", title: "Family Room", roomId: "family", startDate: addDays(t, -9), endDate: addDays(t, -6), guests: 4, total: 330000, amountPaid: 330000, status: "completed", paymentStatus: "paid", details: [["Nights", "3"], ["Bed", "2 Queen beds"]], ago: 20 }),
      make(4, { reference: "CLB-5060", unit: "club", title: "Amapiano Saturday", startDate: addDays(t, -12), time: "10:00 PM", guests: 8, total: 300000, amountPaid: 300000, status: "completed", paymentStatus: "paid", details: [["Table", "VIP booth"]], ago: 18 }),
      make(4, { reference: "BKG-3275", unit: "restaurant", title: "Table for 2", startDate: addDays(t, -5), time: "19:00", guests: 2, total: 0, amountPaid: 0, status: "completed", paymentStatus: "not_required", details: [["Seating", "Indoor"]], ago: 8 }),
      make(5, { reference: "HTL-2110", unit: "hotel", title: "Presidential Suite", roomId: "suite", startDate: addDays(t, 20), endDate: addDays(t, 22), guests: 3, total: 360000, amountPaid: 0, status: "pending", paymentStatus: "unpaid", amountDue: 108000, details: [["Nights", "2"], ["Bed", "1 King bed + lounge"]], ago: 0, at: "09:10" }),
      make(5, { reference: "CLB-5111", unit: "club", title: "Comedy & Cocktails", startDate: addDays(t, 11), time: "7:30 PM", guests: 2, total: 20000, amountPaid: 20000, status: "confirmed", paymentStatus: "paid", details: [["Table", "Entry only (no table)"]], ago: 2 }),
      make(6, { reference: "HTL-2050", unit: "hotel", title: "Deluxe Room", roomId: "deluxe", startDate: addDays(t, -15), endDate: addDays(t, -14), guests: 2, total: 65000, amountPaid: 65000, status: "cancelled", paymentStatus: "refund_pending", details: [["Nights", "1"], ["Bed", "1 King bed"]], ago: 22 }),
      make(7, { reference: "BKG-3318", unit: "restaurant", title: "Table for 3", startDate: addDays(t, 4), time: "20:30", guests: 3, total: 0, amountPaid: 0, status: "confirmed", paymentStatus: "not_required", details: [["Seating", "Outdoor"]], ago: 0, at: "11:40" }),
    ];
  },
  payments: () => {
    const rows = SEEDS.bookings().filter((b) => b.amountPaid > 0);
    const methods = ["card", "bank transfer", "card", "card"];
    const list = rows.map((b, index) => ({
      id: index + 1,
      reference: `PAY-${40000 + index * 137}`,
      bookingRef: b.reference,
      unit: b.unit,
      customerName: b.customer.name,
      customerEmail: b.customer.email,
      amount: b.amountPaid,
      status: "success",
      method: methods[index % methods.length],
      createdAt: b.createdAt,
    }));
    // a couple of failed attempts so the admin can see unsuccessful transactions too
    list.push(
      { id: list.length + 1, reference: "PAY-39211", bookingRef: "HTL-2110", unit: "hotel", customerName: "Ibrahim Musa", customerEmail: "ibrahim.musa@example.com", amount: 108000, status: "failed", method: "card", createdAt: `${addDays(todayString(), 0)}T09:12:00` },
      { id: list.length + 2, reference: "PAY-39190", bookingRef: "CLB-5098", unit: "club", customerName: "Chioma Eze", customerEmail: "chioma.eze@example.com", amount: 15000, status: "failed", method: "bank transfer", createdAt: `${addDays(todayString(), -3)}T18:40:00` },
    );
    return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((p, i) => ({ ...p, id: i + 1 }));
  },
  notifications: () => {
    const t = todayString();
    return [
      { id: 1, userId: 1, type: "payment", title: "Payment received", text: "We received your deposit of ₦39,000 for HTL-2041.", createdAt: `${addDays(t, -10)}T10:05:00`, read: true, link: "/account/bookings/HTL-2041" },
      { id: 2, userId: 1, type: "booking", title: "Booking confirmed", text: "Your club reservation CLB-5120 is confirmed. See you on the night!", createdAt: `${addDays(t, -4)}T14:20:00`, read: false, link: "/account/bookings/CLB-5120" },
      { id: 3, userId: 1, type: "booking", title: "Reservation received", text: "We received your table request BKG-3310. We will confirm it soon.", createdAt: `${addDays(t, -1)}T12:00:00`, read: false, link: "/account/bookings/BKG-3310" },
    ];
  },
};

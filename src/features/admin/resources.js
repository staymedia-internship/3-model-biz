import { AMENITY_LABELS } from "../hotel/data/rooms";
import { EVENT_TYPES } from "../club/data/club";
import { formatPrice } from "../../utils/format";

/*
  DESCRIBES every editable list in the dashboard (menu, rooms, events, blog...).
  One generic screen (ResourceManager) reads these descriptions and builds the table, the form and the buttons.
  To make a new list editable: add a description here + the collection to seeds.js (and the same name on the server).

  field types: text, textarea, number, select, checkbox, image, images, date, tags (comma list), amenities, rows (small table of sub-items)
*/

const slug = (text) => String(text).toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const FACILITY_ICONS = {
  restaurant: ["ac", "outdoor", "wifi", "parking", "kids", "access", "table", "private", "party", "group", "events", "catering"],
  hotel: ["reception", "wifi", "breakfast", "parking", "dining", "laundry", "power", "airport"],
  club: ["music", "vip", "bar", "party", "sound", "security"],
};
const iconOptions = (unit) => FACILITY_ICONS[unit].map((value) => ({ value, label: value }));

const facilityManager = (collection, unit, title) => ({
  collection,
  title,
  itemLabel: "item",
  columns: [["title", "Name"], ["text", "Description"]],
  fields: [
    { key: "icon", label: "Icon", type: "select", options: iconOptions(unit), required: true },
    { key: "title", label: "Name", type: "text", required: true },
    { key: "text", label: "Description", type: "textarea", required: true },
  ],
  defaults: { icon: FACILITY_ICONS[unit][0] },
});

const ruleManager = (collection, title) => ({
  collection,
  title,
  itemLabel: "rule",
  columns: [["title", "Rule"], ["text", "Details"]],
  fields: [
    { key: "title", label: "Rule", type: "text", required: true },
    { key: "text", label: "Details", type: "textarea", required: true },
  ],
  defaults: {},
});

const BADGES = ["", "Hot", "New", "Best Seller", "Chef's Pick"].map((value) => ({ value, label: value || "None" }));

export const SECTIONS = {
  menu: {
    title: "Menu items",
    group: "Restaurant",
    intro: "Add, edit or hide dishes. Changes show on the Restaurant page straight away.",
    managers: [
      {
        collection: "menuItems",
        itemLabel: "dish",
        detailPath: (row) => `/admin/menu/${row.id}`,
        searchKeys: ["name", "description"],
        filter: { key: "category", label: "Category", from: "menuCategories" },
        columns: [
          ["image", "Photo", "image"],
          ["name", "Dish"],
          ["category", "Category"],
          ["price", "Price", (v) => formatPrice(v)],
          ["hidden", "On website", (v) => (v ? "Hidden" : "Visible")],
        ],
        fields: [
          { key: "name", label: "Dish name", type: "text", required: true },
          { key: "category", label: "Category", type: "select", from: "menuCategories", required: true },
          { key: "description", label: "Short description", type: "textarea", required: true },
          { key: "price", label: "Price (₦)", type: "number", required: true, min: 0 },
          { key: "oldPrice", label: "Old price (₦) — optional, shows a discount", type: "number", min: 0 },
          { key: "badge", label: "Badge", type: "select", options: BADGES },
          { key: "image", label: "Photo", type: "image" },
          { key: "longDescription", label: "Full description (shown when a customer opens the dish)", type: "textarea" },
          { key: "ingredients", label: "Ingredients (separate with commas)", type: "tags" },
          { key: "allergens", label: "Allergens (separate with commas)", type: "tags" },
          { key: "tags", label: "Tags, e.g. Spicy, Vegetarian (separate with commas)", type: "tags" },
          { key: "spiceLevel", label: "Spice level (0 to 3)", type: "number", min: 0, max: 3 },
          { key: "calories", label: "Calories", type: "number", min: 0 },
          { key: "prepTime", label: "Preparation time, e.g. 15 min", type: "text" },
          {
            key: "sizes", label: "Sizes (optional — e.g. Small / Large with their own prices)", type: "rows",
            cols: [["label", "Size name", "text"], ["serves", "Serves", "text"], ["price", "Price ₦", "number"], ["oldPrice", "Old price ₦", "number"]],
          },
          { key: "extras", label: "Extras (optional — e.g. Extra cheese)", type: "rows", cols: [["name", "Extra", "text"], ["price", "Price ₦", "number"]] },
          { key: "available", label: "Available today (untick when sold out)", type: "checkbox" },
          { key: "hidden", label: "Hide this dish from the website", type: "checkbox" },
        ],
        defaults: { available: true, hidden: false, badge: "", rating: 0, reviews: 0, images: [], sizes: [], extras: [], tags: [], allergens: [], ingredients: [] },
        beforeSave: (record) => {
          const sizes = (record.sizes ?? []).filter((s) => s.label).map((s, i) => ({ ...s, id: s.id ?? slug(s.label) ?? String(i), price: Number(s.price) || 0 }));
          const extras = (record.extras ?? []).filter((x) => x.name).map((x) => ({ ...x, id: x.id ?? slug(x.name), price: Number(x.price) || 0 }));
          return {
            ...record,
            badge: record.badge || null,
            oldPrice: record.oldPrice ? Number(record.oldPrice) : null,
            sizes,
            extras,
            priceFrom: sizes.length > 1,
            images: record.images?.length ? record.images : record.image ? [record.image] : [],
          };
        },
      },
    ],
  },
  categories: {
    title: "Menu categories",
    group: "Restaurant",
    intro: "The groups dishes sit in (Burgers, Pizza...). The order number decides where it appears.",
    managers: [
      {
        collection: "menuCategories",
        itemLabel: "category",
        columns: [["image", "Photo", "image"], ["name", "Name"], ["order", "Order"], ["hidden", "Card", (v) => (v ? "No card" : "Has card")]],
        fields: [
          { key: "name", label: "Name", type: "text", required: true },
          { key: "pill", label: "Short filter label", type: "text", hint: "Shown on the filter buttons, e.g. Chicken" },
          { key: "order", label: "Order", type: "number", min: 1 },
          { key: "image", label: "Photo", type: "image" },
          { key: "hidden", label: "Don't show a card for this category", type: "checkbox" },
        ],
        defaults: { hidden: false },
        idFrom: "name",
        beforeSave: (r) => ({ ...r, pill: r.pill || r.name }),
      },
    ],
  },
  "restaurant-info": {
    title: "Opening hours & offerings",
    group: "Restaurant",
    intro: "Opening times, facilities and services shown on the Restaurant page.",
    managers: [
      {
        collection: "openingHours",
        title: "Opening hours",
        itemLabel: "row",
        columns: [["days", "Days"], ["time", "Hours", (v) => v || "Closed"]],
        fields: [
          { key: "days", label: "Days, e.g. Monday – Friday", type: "text", required: true },
          { key: "time", label: "Hours, e.g. 10:00 AM – 10:00 PM (leave empty if closed)", type: "text" },
        ],
        defaults: { time: "" },
      },
      facilityManager("restaurantFacilities", "restaurant", "Facilities"),
      facilityManager("restaurantServices", "restaurant", "Services"),
    ],
  },
  rooms: {
    title: "Rooms",
    group: "Hotel",
    intro: "Room categories, prices, pictures and descriptions.",
    managers: [
      {
        collection: "rooms",
        itemLabel: "room",
        detailPath: (row) => `/admin/rooms/${row.id}`,
        columns: [["images", "Photo", "firstImage"], ["name", "Room"], ["pricePerNight", "Per night", (v) => formatPrice(v)], ["roomsTotal", "Rooms"], ["maxGuests", "Max guests"], ["hidden", "On website", (v) => (v ? "Hidden" : "Visible")]],
        fields: [
          { key: "name", label: "Room name", type: "text", required: true },
          { key: "pricePerNight", label: "Price per night (₦)", type: "number", required: true, min: 0 },
          { key: "roomsTotal", label: "How many of this room you have", type: "number", required: true, min: 1 },
          { key: "maxGuests", label: "Maximum guests", type: "number", required: true, min: 1 },
          { key: "sizeSqm", label: "Size (square metres)", type: "number", min: 0 },
          { key: "bed", label: "Bed, e.g. 1 King bed", type: "text" },
          { key: "badge", label: "Badge, e.g. Popular (optional)", type: "text" },
          { key: "description", label: "Short description", type: "textarea", required: true },
          { key: "longDescription", label: "Full description", type: "textarea" },
          { key: "amenities", label: "What's included", type: "amenities" },
          { key: "images", label: "Pictures", type: "images" },
          { key: "hidden", label: "Hide this room from the website", type: "checkbox" },
        ],
        defaults: { amenities: ["ac", "wifi", "bath"], images: [], badge: null, hidden: false, roomsTotal: 1, maxGuests: 2 },
        idFrom: "name",
        beforeSave: (r) => ({ ...r, badge: r.badge || null }),
      },
    ],
  },
  availability: {
    title: "Room availability",
    group: "Hotel",
    intro: "Block dates when a room can't be booked (maintenance, private event, fully booked offline). Guests see it as sold out. Bookings made online also reduce availability automatically.",
    managers: [
      {
        collection: "roomBlocks",
        itemLabel: "block",
        columns: [["roomId", "Room", "roomName"], ["startDate", "From"], ["endDate", "To (inclusive)"], ["reason", "Reason"]],
        fields: [
          { key: "roomId", label: "Room", type: "select", from: "rooms", valueKey: "id", labelKey: "name", required: true },
          { key: "startDate", label: "First blocked night", type: "date", required: true },
          { key: "endDate", label: "Last blocked night", type: "date", required: true },
          { key: "reason", label: "Reason (only you see this)", type: "text" },
        ],
        defaults: {},
        validate: (r) => (r.endDate < r.startDate ? { endDate: "Must be on or after the first night." } : null),
      },
    ],
  },
  "hotel-info": {
    title: "Accommodation info",
    group: "Hotel",
    intro: "Hotel facilities and the house rules (check-in, check-out, policies).",
    managers: [facilityManager("hotelFacilities", "hotel", "Hotel facilities"), ruleManager("hotelRules", "House rules & policies")],
  },
  events: {
    title: "Events",
    group: "Club",
    intro: "Nights and shows customers can reserve for. Hidden or past events don't appear on the website.",
    managers: [
      {
        collection: "events",
        itemLabel: "event",
        detailPath: (row) => `/admin/events/${row.id}`,
        columns: [["title", "Event"], ["type", "Type"], ["date", "Date"], ["time", "Time"], ["entryFee", "Entry", (v) => (v ? formatPrice(v) : "Free")], ["active", "On website", (v) => (v === false ? "Hidden" : "Visible")]],
        fields: [
          { key: "title", label: "Event name", type: "text", required: true },
          { key: "type", label: "Type", type: "select", options: EVENT_TYPES.filter((t) => t !== "All").map((value) => ({ value, label: value })), required: true },
          { key: "date", label: "Date", type: "date", required: true },
          { key: "time", label: "Time, e.g. 10:00 PM", type: "text", required: true },
          { key: "lineup", label: "Line-up / host", type: "text" },
          { key: "entryFee", label: "Entry fee per person (₦, 0 = free)", type: "number", min: 0 },
          { key: "description", label: "Description", type: "textarea" },
          { key: "image", label: "Poster / picture", type: "image" },
          { key: "active", label: "Show on the website", type: "checkbox" },
        ],
        defaults: { type: "DJ Night", entryFee: 0, active: true },
      },
    ],
  },
  "club-info": {
    title: "Club info & tables",
    group: "Club",
    intro: "Club facilities, rules and the table options guests choose from.",
    managers: [
      facilityManager("clubFacilities", "club", "Club facilities & services"),
      ruleManager("clubRules", "Club rules"),
      {
        collection: "clubTables",
        title: "Table options",
        itemLabel: "table option",
        columns: [["label", "Option"], ["minSpend", "Minimum spend", (v) => (v ? formatPrice(v) : "—")], ["maxGuests", "Max guests"]],
        fields: [
          { key: "label", label: "Name", type: "text", required: true },
          { key: "minSpend", label: "Minimum spend (₦, 0 = entry only)", type: "number", min: 0 },
          { key: "maxGuests", label: "Maximum guests", type: "number", min: 1, required: true },
          { key: "text", label: "Short description", type: "textarea" },
        ],
        defaults: { minSpend: 0, maxGuests: 6 },
        idFrom: "label",
      },
    ],
  },
  gallery: {
    title: "Gallery",
    group: "Website",
    intro: "Pictures for the Gallery page and each business page.",
    managers: [
      {
        collection: "gallery",
        itemLabel: "picture",
        filter: { key: "unit", label: "Business", options: [["restaurant", "Restaurant"], ["hotel", "Hotel"], ["club", "Club"]] },
        columns: [["src", "Picture", "image"], ["alt", "Description"], ["unit", "Business"]],
        fields: [
          { key: "src", label: "Picture", type: "image", required: true },
          { key: "alt", label: "Description (for visually-impaired visitors)", type: "text", required: true },
          { key: "unit", label: "Business", type: "select", options: [{ value: "restaurant", label: "Restaurant" }, { value: "hotel", label: "Hotel" }, { value: "club", label: "Club" }], required: true },
        ],
        defaults: { unit: "restaurant" },
      },
    ],
  },
  blog: {
    title: "Blog posts",
    group: "Website",
    intro: "News and articles. Leave a blank line between paragraphs.",
    managers: [
      {
        collection: "posts",
        itemLabel: "post",
        searchKeys: ["title", "author"],
        columns: [["image", "Picture", "image"], ["title", "Title"], ["category", "Category"], ["date", "Date"], ["published", "Status", (v) => (v === false ? "Draft" : "Published")]],
        fields: [
          { key: "title", label: "Title", type: "text", required: true },
          { key: "category", label: "Category", type: "text", required: true },
          { key: "author", label: "Author", type: "text", required: true },
          { key: "date", label: "Date", type: "date", required: true },
          { key: "excerpt", label: "Short summary", type: "textarea", required: true },
          { key: "body", label: "Article text", type: "textarea", rows: 10 },
          { key: "image", label: "Picture", type: "image" },
          { key: "published", label: "Published (untick to keep as a draft)", type: "checkbox" },
        ],
        defaults: { published: true, comments: 0 },
        beforeSave: (r) => ({ ...r, slug: r.slug || slug(r.title) }),
      },
    ],
  },
  reviews: {
    title: "Testimonials",
    group: "Website",
    intro: "Customer reviews shown on the homepage.",
    managers: [
      {
        collection: "reviews",
        itemLabel: "testimonial",
        columns: [["image", "Photo", "image"], ["name", "Name"], ["role", "Role"], ["text", "Review"], ["published", "Status", (v) => (v === false ? "Hidden" : "Shown")]],
        fields: [
          { key: "name", label: "Customer name", type: "text", required: true },
          { key: "role", label: "Role / where from", type: "text" },
          { key: "text", label: "Review", type: "textarea", required: true },
          { key: "image", label: "Photo (optional)", type: "image" },
          { key: "published", label: "Show on the website", type: "checkbox" },
        ],
        defaults: { published: true },
      },
    ],
  },
  faqs: {
    title: "FAQs",
    group: "Website",
    intro: "Questions and answers on the FAQ page.",
    managers: [
      {
        collection: "faqs",
        itemLabel: "question",
        columns: [["question", "Question"], ["answer", "Answer"]],
        fields: [
          { key: "question", label: "Question", type: "text", required: true },
          { key: "answer", label: "Answer", type: "textarea", required: true },
        ],
        defaults: {},
      },
    ],
  },
  pages: {
    title: "Info pages",
    group: "Website",
    intro: "Privacy Policy and Terms. Start a section with “## Heading”; blank lines separate paragraphs. Get these reviewed by a lawyer before launch.",
    managers: [
      {
        collection: "pages",
        itemLabel: "page",
        noAdd: true,
        noDelete: true,
        columns: [["title", "Page"], ["updated", "Last updated"]],
        fields: [
          { key: "title", label: "Title", type: "text", required: true },
          { key: "updated", label: "Last updated, e.g. 1 March 2026", type: "text", required: true },
          { key: "intro", label: "Introduction", type: "textarea" },
          { key: "text", label: "Content", type: "textarea", rows: 16 },
        ],
        defaults: {},
      },
    ],
  },
  about: {
    title: "About page",
    group: "Website",
    intro: "Our story timeline and the team shown on the About page.",
    managers: [
      {
        collection: "timeline",
        title: "Our story (timeline)",
        itemLabel: "milestone",
        columns: [["year", "Year"], ["title", "Title"], ["text", "Text"]],
        fields: [
          { key: "year", label: "Year", type: "text", required: true },
          { key: "title", label: "Title", type: "text", required: true },
          { key: "text", label: "Text", type: "textarea", required: true },
        ],
        defaults: {},
      },
      {
        collection: "team",
        title: "Team",
        itemLabel: "team member",
        columns: [["image", "Photo", "image"], ["name", "Name"], ["role", "Role"], ["years", "Years"]],
        fields: [
          { key: "name", label: "Name", type: "text", required: true },
          { key: "role", label: "Role", type: "text", required: true },
          { key: "years", label: "Years of experience", type: "number", min: 0 },
          { key: "image", label: "Photo", type: "image" },
        ],
        defaults: {},
      },
    ],
  },
};

export const AMENITIES = Object.entries(AMENITY_LABELS);

export const SITE_FIELDS = [
  { key: "name", label: "Business name", type: "text", required: true },
  { key: "tagline", label: "Tagline", type: "text" },
  { key: "description", label: "Short description (used by Google)", type: "textarea" },
  { key: "phone", label: "Phone", type: "text", required: true },
  { key: "email", label: "Email", type: "text", required: true },
  { key: "whatsapp", label: "WhatsApp number (digits only, with country code)", type: "text" },
  { key: "address", label: "Short address", type: "text" },
  { key: "fullAddress", label: "Full address", type: "text" },
  { key: "hours", label: "Opening hours line (top bar)", type: "text" },
  { key: "promo", label: "Promo message (top bar)", type: "text" },
  { key: "homeHeading", label: "Homepage heading", type: "text" },
  { key: "homeText", label: "Homepage intro text", type: "textarea" },
  { key: "depositPercent", label: "Deposit to book (% of the total)", type: "number", min: 1, max: 99, required: true },
  { key: "cancelHoursBefore", label: "Customers can cancel online up to (hours before)", type: "number", min: 0, required: true },
];

export { slug };

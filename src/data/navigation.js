// ONE place for the site menu. The navbar dropdown and the footer both read from here.
// Five top-level items: Home, Business (drop-down), Gallery, Blog, FAQs.
export const BUSINESS_MENU = [
  {
    id: "restaurant",
    label: "Restaurant",
    to: "/restaurant",
    items: [
      { label: "Menu", to: "/menu" },
      { label: "Facilities & Services", to: "/restaurant/facilities" },
      { label: "Reserve a table", to: "/restaurant#reservation" },
      { label: "Enquiry", to: "/restaurant/enquiry" },
    ],
  },
  {
    id: "hotel",
    label: "Hotel",
    to: "/hotel",
    items: [
      { label: "Rooms", to: "/hotel#rooms" },
      { label: "Facilities & Services", to: "/hotel/facilities" },
      { label: "Book a stay", to: "/hotel#booking" },
      { label: "Enquiry", to: "/hotel/enquiry" },
    ],
  },
  {
    id: "club",
    label: "Club",
    to: "/club",
    items: [
      { label: "Events", to: "/club#events" },
      { label: "Facilities & Services", to: "/club/facilities" },
      { label: "Reserve a table", to: "/club#reserve" },
      { label: "Enquiry", to: "/club/enquiry" },
    ],
  },
];

export const MAIN_LINKS = [
  { to: "/hotel", label: "Hotel" },
  { to: "/club", label: "Club" },
  { to: "/restaurant", label: "Restaurants" },
  { to: "/about", label: "About" },
  {
    label: "More",
    more: [
      { to: "/gallery", label: "Gallery" },
      { to: "/blog", label: "Blog" },
      { to: "/faq", label: "FAQs" },
      { to: "/contact", label: "Contact" },
      { to: "/booking-lookup", label: "View your bookings" },
    ],
  },
];

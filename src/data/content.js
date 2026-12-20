import { SITE } from "./site";
import { IMAGES } from "./images";
import { GALLERY } from "../features/restaurant/data/content";

/*
  Sample content for the homepage sections (template filler - replace with real content).
  REPLACE THESE with the real restaurant's information before launch -
  names, years, awards, reviews and blog posts below are NOT real.
*/

// Photos for the site-wide Gallery page (/gallery): all three businesses.
// Add a photo = drop the file into public/images/gallery/ and add one line here (file name + a short description).
// Until a file exists, a placeholder shows instead, so nothing looks broken.
const photos = (unit, items) => items.map(([file, alt]) => ({ unit, src: `/images/gallery/${file}`, alt }));

export const GALLERY_ALL = [
  ...GALLERY.map((photo) => ({ ...photo, unit: "restaurant" })),
  ...photos("restaurant", [
    ["restaurant-dining-room.jpg", "The main dining room"],
    ["restaurant-kitchen.jpg", "Chefs at work in the kitchen"],
    ["restaurant-terrace.jpg", "The outdoor terrace"],
    ["restaurant-grill.jpg", "Grilled specials"],
  ]),
  ...photos("hotel", [
    ["hotel-room-1.jpg", "Standard room"],
    ["hotel-room-2.jpg", "Deluxe room"],
    ["hotel-room-3.jpg", "Executive suite"],
    ["hotel-bathroom.jpg", "Room bathroom"],
    ["hotel-reception.jpg", "Reception and lobby"],
    ["hotel-breakfast.jpg", "Breakfast area"],
    ["hotel-pool.jpg", "The pool"],
    ["hotel-exterior.jpg", "The hotel at dusk"],
  ]),
  ...photos("club", [
    ["club-dance-floor.jpg", "The dance floor"],
    ["club-bar.jpg", "The main bar"],
    ["club-vip.jpg", "VIP lounge"],
    ["club-dj.jpg", "Resident DJ"],
    ["club-crowd.jpg", "A full house on Friday night"],
    ["club-lights.jpg", "Stage and lighting"],
    ["club-bottle-service.jpg", "Bottle service"],
    ["club-entrance.jpg", "The club entrance"],
  ]),
];

export const TIMELINE = [
  {
    year: "2012",
    title: "Evolution of Restaurants",
    text: `${SITE.name} opens its first 20-seat diner on Flavor Street. Within 3 months, lines stretch around the block every evening as word of our food spreads.`,
  },
  {
    year: "2015",
    title: "Fine Dining & The Concept",
    text: "Expanding the vision - we introduced our signature tasting menu and hired our first Michelin-trained chef, elevating our craft to remarkable new heights.",
  },
  {
    year: "2019",
    title: "Our Signature Menu",
    text: "Launched our signature menu, merging gourmet quality with speed and convenience. Within 6 months we won 3 prestigious culinary awards nationally.",
  },
  {
    year: "2026",
    title: "National Expansion",
    text: "A growing team, a refreshed menu and thousands of happy guests - and we are only getting started.",
  },
];

export const CHEFS = [
  { name: "Alice Mortal", role: "Head Chef", years: 12, image: IMAGES.chef1 },
  { name: "Michael Corn", role: "Grill Master", years: 8, image: IMAGES.chef2 },
  { name: "Faz Chowdel", role: "Pastry Chef", years: 10, image: IMAGES.chef3 },
  { name: "William Latnum", role: "Pizza Artisan", years: 9, image: IMAGES.chef4 },
];

export const REVIEWS = [
  {
    name: "Cameron Fox",
    role: "Food Blogger",
    image: "https://res.cloudinary.com/wgix4ofp/image/upload/v1796821178/avatar-2.jpg.jpg",
    text: `Booked a table for the family and the food arrived hot and fresh. Portions are generous. ${SITE.name} has become my go-to comfort food spot without question.`,
  },
  {
    name: "Priya Sharma",
    role: "Food Enthusiast",
    image: "https://res.cloudinary.com/wgix4ofp/image/upload/v1796821240/avatar-3.jpg.jpg",
    text: "The truffle pasta blew my mind. I didn't expect that quality from such a relaxed spot. Great ambiance, super friendly staff. Highly recommended!",
  },
  {
    name: "David Park",
    role: "Corporate Client",
    image: "https://res.cloudinary.com/wgix4ofp/image/upload/v1796821185/avatar-1.jpg.jpg",
    text: "Catered our office party of 50 people and everything was flawless. Fresh, delicious, on time and well presented. Nashville chicken was the absolute star!",
  },
    {
    name: "Adaeze Okafor",
    role: "Weekend guest",
    image: "https://res.cloudinary.com/wgix4ofp/image/upload/v1796821240/avatar-3.jpg.jpg",
    text: "Dinner, a room upstairs and the club night after. Everything was easy to book and the staff were lovely.",
  },
];

export const BLOG_POSTS = [
  {
    slug: "healthy-eating-out-myth-or-reality",
    day: "14",
    month: "Mar",
    category: "Food & Health",
    title: "Healthy Eating Out: A Myth or Beautiful Reality",
    excerpt: "Fresh ingredients and smarter cooking are changing what a quick meal can be.",
    author: "James Writer",
    comments: 24,
    image: IMAGES.menuSmashBurger,
  },
  {
    slug: "is-eating-out-getting-healthier",
    day: "28",
    month: "Feb",
    category: "Food Science",
    title: "Is Eating Out Getting Healthier? Here's What We Found",
    excerpt: "Menus are evolving. Here is what is changing and why it matters.",
    author: "Sarah Grain",
    comments: 18,
    image: IMAGES.menuMargherita,
  },
  {
    slug: "hot-chickpeas-flake-recipe",
    day: "05",
    month: "Jan",
    category: "Recipes",
    title: "Innovative Hot Chickpeas Flake Crackin' Recipe at Home",
    excerpt: "A crispy, spicy snack you can make in minutes.",
    author: "Chef Marcus",
    comments: 32,
    image: IMAGES.menuNashville,
  },
];

// ---------- reservation form options ----------

export const SUBJECT_OPTIONS = [
  { value: "general", label: "General Inquiry" },
  { value: "reservation", label: "Restaurant Reservation" },
  { value: "accommodation", label: "Hotel / Accommodation" },
  { value: "event", label: "Club & Events" },
  { value: "feedback", label: "Feedback" },
  { value: "other", label: "Other" },
];


import { addDays, todayString } from "../../../utils/format";

/*
  SAMPLE club content (PRD 4.4) - replace with the real club's events, prices and photos.
  The real events come from the backend (GET /api/club/events, see API_CONTRACT.md section 13).
  In mock mode we build the sample dates from today so the page never shows events that are already over.
*/

const SAMPLE = [
  { id: "afro-friday", title: "Afrobeats Friday", type: "DJ Night", offset: 3, time: "10:00 PM", lineup: "DJ Spinall & guests", entryFee: 5000,
    description: "Afrobeats, amapiano and the biggest hits all night. Doors open at 9 PM." },
  { id: "live-band", title: "Live Band Night", type: "Live Music", offset: 5, time: "9:00 PM", lineup: "The Lagos Sessions Band", entryFee: 7000,
    description: "A full live band playing highlife, soul and Afro-fusion classics." },
  { id: "ladies-night", title: "Ladies Night", type: "Special", offset: 10, time: "9:30 PM", lineup: "DJ Tay", entryFee: 0,
    description: "Free entry for ladies before midnight, with drinks specials all evening." },
  { id: "amapiano-sat", title: "Amapiano Saturday", type: "DJ Night", offset: 12, time: "10:00 PM", lineup: "DJ Kaycee", entryFee: 5000,
    description: "Smooth amapiano grooves and a packed dance floor." },
  { id: "comedy-live", title: "Comedy & Cocktails", type: "Special", offset: 17, time: "7:30 PM", lineup: "Top stand-up comedians", entryFee: 10000,
    description: "An evening of stand-up comedy, with a cocktail on arrival." },
  { id: "new-year", title: "Countdown Party", type: "Special", offset: 33, time: "9:00 PM", lineup: "Headline DJ + live act", entryFee: 20000,
    description: "Ring in the new year with us. Limited tickets and tables, so reserve early." },
];

export function buildEvents() {
  const today = todayString();
  return SAMPLE.map(({ offset, ...event }) => ({ ...event, date: addDays(today, offset), image: null }));
}

export const EVENT_TYPES = ["All", "DJ Night", "Live Music", "Special"];

// SAMPLE table options. `minSpend` is the least a table must spend on drinks/food (naira). Confirm with the club.
export const TABLE_TYPES = [
  { id: "entry", label: "Entry only (no table)", minSpend: 0, maxGuests: 10, text: "Just buy your way in and enjoy the night." },
  { id: "standard", label: "Standard table", minSpend: 50000, maxGuests: 6, text: "A table for up to 6 guests." },
  { id: "vip", label: "VIP table", minSpend: 150000, maxGuests: 8, text: "Prime spot near the stage, with bottle service." },
  { id: "booth", label: "VIP booth", minSpend: 300000, maxGuests: 10, text: "A private booth with a dedicated host." },
];

export const CLUB_FACILITIES = [
  { icon: "music", title: "Live Entertainment", text: "DJs, live music and themed nights." },
  { icon: "vip", title: "VIP Tables", text: "Reserve a table for you and your guests." },
  { icon: "bar", title: "Bar & Lounge", text: "Cocktails, spirits and bottle service." },
  { icon: "party", title: "Private Events", text: "Birthdays and celebrations hosted with care." },
  { icon: "sound", title: "Sound & Lighting", text: "A professional stage and sound system." },
  { icon: "security", title: "Secure Entry", text: "Safe, well-managed access and security." },
];

// SAMPLE house rules - confirm with the client.
export const CLUB_RULES = [
  { title: "Age", text: "18 and above only. A valid government ID is required at the door." },
  { title: "Dress code", text: "Smart and stylish. No slippers, singlets or sportswear." },
  { title: "Table holding time", text: "Reserved tables are held until 11:30 PM. Please arrive before then." },
  { title: "Payment", text: "Table minimum spend is paid on the night. We will confirm your reservation by email." },
];

// The questions each business asks in its own enquiry form. To add a question later, add one line to the right list.
//   kind: "select" | "date" | "number" | "text"     required: true makes it compulsory
const TYPE = (options) => ({ name: "type", label: "What is your enquiry about? *", kind: "select", required: true, options: [{ value: "", label: "Choose one" }, ...options.map((label) => ({ value: label, label }))] });

export const ENQUIRY = {
  restaurant: {
    title: "Restaurant Enquiry",
    subtitle: "Private dining, catering, large groups or questions about the menu and allergies.",
    intro: "Tell us about your plans and the restaurant team will reply.",
    fields: [
      TYPE(["Private dining", "Catering", "Large group booking", "Menu or allergy question", "Something else"]),
      { name: "date", label: "Preferred date", kind: "date" },
      { name: "guests", label: "Number of guests", kind: "number", placeholder: "e.g. 12" },
      { name: "occasion", label: "Occasion", kind: "text", placeholder: "Birthday, anniversary, corporate lunch..." },
    ],
  },
  hotel: {
    title: "Hotel Enquiry",
    subtitle: "Group bookings, long stays, hosting an event or a special request for your room.",
    intro: "Tell us what you need and the front desk will reply.",
    fields: [
      TYPE(["Group booking", "Long stay", "Hosting an event", "Special request", "Something else"]),
      { name: "checkIn", label: "Check-in date", kind: "date" },
      { name: "checkOut", label: "Check-out date", kind: "date" },
      { name: "guests", label: "Number of guests", kind: "number", placeholder: "e.g. 4" },
      { name: "roomPreference", label: "Room preference", kind: "text", placeholder: "Deluxe, suite, two rooms next to each other..." },
    ],
  },
  club: {
    title: "Club Enquiry",
    subtitle: "Private parties, VIP tables, corporate events or performing at the club.",
    intro: "Tell us about your night and the events team will reply.",
    fields: [
      TYPE(["Private party", "VIP table", "Corporate event", "DJ or promoter", "Something else"]),
      { name: "eventDate", label: "Event date", kind: "date" },
      { name: "groupSize", label: "Group size", kind: "number", placeholder: "e.g. 20" },
      {
        name: "budget",
        label: "Budget range",
        kind: "select",
        options: [
          { value: "", label: "Not sure yet" },
          { value: "Under ₦100,000", label: "Under ₦100,000" },
          { value: "₦100,000 - ₦300,000", label: "₦100,000 - ₦300,000" },
          { value: "₦300,000 - ₦700,000", label: "₦300,000 - ₦700,000" },
          { value: "Above ₦700,000", label: "Above ₦700,000" },
        ],
      },
    ],
  },
};

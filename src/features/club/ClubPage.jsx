import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import SiteLayout from "../../layouts/SiteLayout";
import Seo from "../../components/Seo";
import ContactCta from "../../sections/ContactCta";
import { SITE } from "../../data/site";
import useEvents from "./hooks/useEvents";
import ClubHero from "./sections/ClubHero";
import Events from "./sections/Events";
import ClubFacilities from "./sections/ClubFacilities";
import ClubGallery from "./sections/ClubGallery";
import ClubReservation from "./sections/ClubReservation";

// The Club page owns the chosen event so an event card's "Reserve" button can fill in the reservation form.
export default function ClubPage() {
  const { events, loading, error, retry } = useEvents();
  // /club?event=ID comes from an event's own page: pre-select it and jump to the reservation form.
  const [params] = useSearchParams();
  const [selectedId, setSelectedId] = useState(() => params.get("event"));
  const wanted = params.get("event");

  useEffect(() => {
    if (wanted) requestAnimationFrame(() => document.getElementById("reserve")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }, [wanted]);

  const reserve = (event) => {
    setSelectedId(event.id);
    requestAnimationFrame(() => document.getElementById("reserve")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  return (
    <SiteLayout>
      <Seo
        title="Club"
        path="/club"
        description="Music, drinks and unforgettable nights in Lagos. See upcoming events and reserve a table online."
        schema={{
          "@type": "NightClub",
          name: `${SITE.name} Club`,
          url: `${SITE.url}/club`,
          telephone: SITE.phone,
          email: SITE.email,
          address: { "@type": "PostalAddress", streetAddress: SITE.address, addressLocality: "Lagos", addressCountry: "NG" },
        }}
      />
      <ClubHero />
      <Events events={events} loading={loading} error={error} onRetry={retry} onReserve={reserve} />
      <ClubFacilities compact />
      <ClubGallery />
      <ClubReservation events={events} selectedId={selectedId} onSelectEvent={setSelectedId} />
      <ContactCta unit="club" title="Planning a private event or a big night out? Send an enquiry" text="Birthdays, corporate events and large groups - tell us what you need." />
    </SiteLayout>
  );
}

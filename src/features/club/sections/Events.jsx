import { useState } from "react";
import { Link } from "react-router-dom";
import { FaCalendarDay, FaClock, FaMusic } from "react-icons/fa6";
import Photo from "../../../components/Photo";
import SectionHeading from "../../../components/SectionHeading";
import Button from "../../../components/Button";
import Alert from "../../../components/Alert";
import { formatPrice, prettyDate } from "../../../utils/format";
import { EVENT_TYPES } from "../data/club";

// PRD 4.4: upcoming events. Filter chips on top; "Reserve" sends the chosen event to the reservation form.
export default function Events({ events, loading, error, onRetry, onReserve }) {
  const [type, setType] = useState("All");
  const shown = type === "All" ? events : events.filter((event) => event.type === type);

  return (
    <section id="events" className="scroll-mt-22 bg-white py-20">
      <div className="container-x">
        <SectionHeading
          eyebrow="What's On"
          title={<>Upcoming <span className="text-brand">Events</span></>}
          subtitle="Pick a night, then reserve your table."
        />

        <div role="group" aria-label="Filter events" className="mt-8 flex flex-wrap justify-center gap-2">
          {EVENT_TYPES.map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={type === name}
              onClick={() => setType(name)}
              className={`rounded-full px-5 py-2 text-sm font-semibold transition ${
                type === name ? "bg-brand text-white shadow-md shadow-brand/30" : "bg-sand text-gray-600 hover:bg-brand/10"
              }`}
            >
              {name}
            </button>
          ))}
        </div>

        {loading && (
          <ul role="status" aria-label="Loading events" className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }, (_, index) => (
              <li key={index} className="h-80 animate-pulse rounded-3xl bg-sand" />
            ))}
          </ul>
        )}
        {error && (
          <div className="mx-auto mt-10 max-w-md text-center">
            <Alert type="error">{error}</Alert>
            <Button variant="outline" fullWidth={false} className="mt-4" onClick={onRetry}>Try again</Button>
          </div>
        )}
        {!loading && !error && shown.length === 0 && (
          <p className="mt-10 text-center text-gray-500">No events in this category right now. Check back soon!</p>
        )}

        {!loading && !error && shown.length > 0 && (
          <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((event) => (
              <li key={event.id}>
                <article className="flex h-full flex-col overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-black/5 transition hover:shadow-xl">
                  <div className="relative h-44 overflow-hidden">
                    <Photo src={event.image} alt={event.title} className="h-full w-full object-cover" />
                    <span className="absolute left-3.5 top-3.5 rounded-md bg-brand px-2.5 py-1 text-[11px] font-bold text-white">{event.type}</span>
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="font-heading text-xl font-bold">{event.title}</h3>
                    <ul className="mt-2 space-y-1 text-xs text-gray-500">
                      <li className="flex items-center gap-2"><FaCalendarDay aria-hidden="true" className="text-brand" /> {prettyDate(event.date)}</li>
                      <li className="flex items-center gap-2"><FaClock aria-hidden="true" className="text-brand" /> {event.time}</li>
                      <li className="flex items-center gap-2"><FaMusic aria-hidden="true" className="text-brand" /> {event.lineup}</li>
                    </ul>
                    <p className="mt-3 text-sm leading-relaxed text-gray-500">{event.description}</p>
                    <div className="mt-auto flex items-center justify-between gap-3 pt-5">
                      <p className="font-heading text-lg font-bold text-brand">
                        {event.entryFee === 0 ? "Free entry" : formatPrice(event.entryFee)}
                        {event.entryFee > 0 && <span className="font-body text-xs font-normal text-gray-500"> entry</span>}
                      </p>
                      <div className="flex gap-2">
                        <Link to={`/club/events/${event.id}`} className="inline-flex items-center rounded-full border-[1.5px] border-primary-800 px-4 py-2.5 text-xs font-semibold text-primary-800 transition hover:bg-primary-100" aria-label={`View details of ${event.title}`}>
                          View Details
                        </Link>
                        <Button fullWidth={false} className="rounded-full px-5 py-2.5 text-xs" onClick={() => onReserve(event)} aria-label={`Reserve a table for ${event.title}`}>
                          Reserve
                        </Button>
                      </div>
                    </div>
                  </div>
                </article>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

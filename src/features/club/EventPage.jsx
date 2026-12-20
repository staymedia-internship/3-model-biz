import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { FaArrowLeft, FaCalendarDay, FaClock, FaMusic } from "react-icons/fa6";
import SiteLayout from "../../layouts/SiteLayout";
import Seo from "../../components/Seo";
import Photo from "../../components/Photo";
import Alert from "../../components/Alert";
import Button from "../../components/Button";
import useEvents from "./hooks/useEvents";
import { formatPrice, prettyDate } from "../../utils/format";

// One event on its own page (/club/events/:id): picture(s), date, time, line-up, price and a Reserve button.
export default function EventPage() {
  const { id } = useParams();
  const { events, loading, error, retry } = useEvents();
  const [active, setActive] = useState(0);
  const event = events.find((entry) => String(entry.id) === String(id));
  const photos = event?.images?.length ? event.images : [event?.image];

  return (
    <SiteLayout>
      <Seo title={event?.title ?? "Event"} path={`/club/events/${id}`} description={event?.description} />
      <section className="bg-cream py-10">
        <div className="container-x">
          <Link to="/club#events" className="inline-flex items-center gap-2 text-sm font-semibold text-brand hover:underline">
            <FaArrowLeft aria-hidden="true" /> Back to all events
          </Link>

          {loading && <div role="status" aria-label="Loading event" className="mt-6 h-96 animate-pulse rounded-3xl bg-white" />}

          {error && (
            <div className="mx-auto mt-8 max-w-md rounded-2xl bg-white p-8 text-center shadow-sm">
              <Alert type="error">{error}</Alert>
              <Button className="mt-4" onClick={retry}>Try again</Button>
            </div>
          )}

          {!loading && !error && !event && (
            <div className="mx-auto mt-8 max-w-md rounded-2xl bg-white p-8 text-center shadow-sm">
              <p className="font-semibold">This event is no longer listed.</p>
              <Link to="/club#events" className="mt-3 inline-block text-sm font-semibold text-brand hover:underline">See upcoming events</Link>
            </div>
          )}

          {event && (
            <article className="mt-6 overflow-hidden rounded-3xl bg-white shadow-sm">
              <div className="grid lg:grid-cols-[1.2fr_1fr]">
                <div className="bg-primary-900">
                  <Photo src={photos[active]} alt={event.title} className="h-72 w-full object-cover sm:h-[26rem]" />
                  {photos.length > 1 && (
                    <ul className="flex flex-wrap gap-2 p-3" aria-label="Event photos">
                      {photos.map((src, index) => (
                        <li key={src ?? index}>
                          <button type="button" onClick={() => setActive(index)} aria-label={`Show photo ${index + 1}`} aria-pressed={active === index} className={`overflow-hidden rounded-lg ring-2 ${active === index ? "ring-sky-500" : "ring-transparent"}`}>
                            <Photo src={src} alt="" className="h-14 w-20 object-cover" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="p-6 sm:p-8">
                  <span className="rounded-md bg-brand px-2.5 py-1 text-[11px] font-bold text-white">{event.type}</span>
                  <h1 className="mt-3 font-heading text-3xl font-bold">{event.title}</h1>
                  <ul className="mt-4 space-y-2 text-sm text-gray-600">
                    <li className="flex items-center gap-2"><FaCalendarDay aria-hidden="true" className="text-brand" /> {prettyDate(event.date)}</li>
                    <li className="flex items-center gap-2"><FaClock aria-hidden="true" className="text-brand" /> {event.time}</li>
                    <li className="flex items-center gap-2"><FaMusic aria-hidden="true" className="text-brand" /> {event.lineup}</li>
                  </ul>
                  <h2 className="mt-6 text-sm font-bold uppercase tracking-widest text-brand">About this night</h2>
                  <p className="mt-2 leading-relaxed text-gray-600">{event.longDescription ?? event.description}</p>
                  {event.dressCode && <p className="mt-4 text-sm text-gray-600"><b>Dress code:</b> {event.dressCode}</p>}
                  <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-gray-100 pt-6">
                    <p className="font-heading text-2xl font-bold text-brand">
                      {event.entryFee === 0 ? "Free entry" : formatPrice(event.entryFee)}
                      {event.entryFee > 0 && <span className="font-body text-sm font-normal text-gray-500"> entry</span>}
                    </p>
                    <Link to={`/club?event=${event.id}`} className="rounded-full bg-cta px-7 py-3.5 text-sm font-bold text-primary-800 transition hover:-translate-y-0.5 hover:bg-cta-hover">
                      Reserve a table
                    </Link>
                  </div>
                </div>
              </div>
            </article>
          )}
        </div>
      </section>
    </SiteLayout>
  );
}

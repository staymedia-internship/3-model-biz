import { Link, useParams } from "react-router-dom";
import { FaArrowLeft } from "react-icons/fa6";
import SiteLayout from "../../layouts/SiteLayout";
import Seo from "../../components/Seo";
import Photo from "../../components/Photo";
import Alert from "../../components/Alert";
import Button from "../../components/Button";
import { FALLBACK_ROOM } from "../../data/images";
import Amenities from "./components/Amenities";
import useRooms from "./hooks/useRooms";
import { formatPrice } from "../../utils/format";

// One room on its own page (/hotel/rooms/:id). It replaces the old pop-up window.
export default function RoomPage() {
  const { id } = useParams();
  const { rooms, loading, error, retry } = useRooms();
  const room = rooms.find((entry) => String(entry.id) === String(id));
  const photos = room?.images?.length ? room.images : [null];

  return (
    <SiteLayout>
      <Seo title={room?.name ?? "Room"} path={`/hotel/rooms/${id}`} description={room?.description} />
      <section className="bg-cream py-10">
        <div className="container-x">
          <Link to="/hotel#rooms" className="inline-flex items-center gap-2 text-sm font-semibold text-brand hover:underline">
            <FaArrowLeft aria-hidden="true" /> Back to all rooms
          </Link>

          {loading && <div role="status" aria-label="Loading room" className="mt-6 h-96 animate-pulse rounded-3xl bg-white" />}

          {error && (
            <div className="mx-auto mt-8 max-w-md rounded-2xl bg-white p-8 text-center shadow-sm">
              <Alert type="error">{error}</Alert>
              <Button className="mt-4" onClick={retry}>Try again</Button>
            </div>
          )}

          {!loading && !error && !room && (
            <div className="mx-auto mt-8 max-w-md rounded-2xl bg-white p-8 text-center shadow-sm">
              <p className="font-semibold">We couldn&apos;t find that room.</p>
              <Link to="/hotel#rooms" className="mt-3 inline-block text-sm font-semibold text-brand hover:underline">See all rooms</Link>
            </div>
          )}

          {room && (
  <article className="mt-6">
    <ul className="grid gap-3 sm:grid-cols-3" aria-label="Room photos">
      {[0, 1, 2].map((index) => (
        <li key={index} className="overflow-hidden rounded-2xl bg-sand">
          <Photo
            src={photos[index]}
            fallback={FALLBACK_ROOM}
            alt={`${room.name} photo ${index + 1}`}
            className="h-56 w-full object-cover sm:h-64"
          />
        </li>
      ))}
    </ul>

    <div className="mt-8 max-w-3xl">
      {room.badge && (
        <span className="rounded-md bg-brand px-2.5 py-1 text-[11px] font-bold text-white">
          {room.badge}
        </span>
      )}

      <h1 className="mt-3 font-heading text-4xl font-bold">
        {room.name}
      </h1>

      <p className="mt-2 text-sm text-gray-500">
        {room.bed} · up to {room.maxGuests} guests · {room.sizeSqm} m²
      </p>

      <p className="mt-4 leading-relaxed text-gray-600">
        {room.longDescription ?? room.description}
      </p>

      <div className="mt-6 flex flex-wrap items-center gap-5">
        <p>
          <span className="font-heading text-3xl font-bold text-brand">
            {formatPrice(room.pricePerNight)}
          </span>
          <span className="text-sm text-gray-500"> / night</span>
        </p>

        <Link
          to={`/hotel?room=${room.id}`}
          className="rounded-full bg-cta px-7 py-3.5 text-sm font-bold text-primary-800 transition hover:-translate-y-0.5 hover:bg-cta-hover"
        >
          Book now
        </Link>
      </div>
    </div>

    <h2 className="mt-10 font-heading text-2xl font-bold">
      What&apos;s in the room
    </h2>

    <div className="mt-4">
      <Amenities items={room.amenities} />
    </div>
  </article>
)}
        </div>
      </section>
    </SiteLayout>
  );
}

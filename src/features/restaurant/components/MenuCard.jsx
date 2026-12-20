import { useState } from "react";
import { Link } from "react-router-dom";
import { FaHeart, FaRegHeart, FaStar } from "react-icons/fa6";
import Photo from "../../../components/Photo";
import { formatPrice } from "../../../utils/format";

// How each badge looks. Anything not listed here gets no badge colour.
const BADGES = {
  Hot: { className: "bg-accent text-ink", star: true },
  New: { className: "bg-forest text-white", star: true },
  "Best Seller": { className: "bg-brand text-white", star: true },
  "Chef's Pick": { className: "bg-accent text-ink", star: false },
};

export default function MenuCard({ item, categoryLabel }) {
  const [liked, setLiked] = useState(false);
  const badge = BADGES[item.badge];

  return (
    <article className="group overflow-hidden rounded-3xl bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl">
      <div className="relative h-56 overflow-hidden">
        <Photo
          src={item.image}
          alt={item.name}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
        {item.badge && (
          <span
            className={`absolute left-3.5 top-3.5 inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-bold ${
              badge?.className ?? "bg-ink text-white"
            }`}
          >
            {badge?.star && <FaStar aria-hidden="true" />} {item.badge}
          </span>
        )}
        <button
          type="button"
          onClick={() => setLiked((value) => !value)}
          aria-pressed={liked}
          aria-label={liked ? `Remove ${item.name} from favourites` : `Add ${item.name} to favourites`}
          className="absolute right-3.5 top-3.5 grid h-9 w-9 place-items-center rounded-full bg-white text-sm shadow-md transition hover:scale-110"
        >
          {liked ? <FaHeart className="text-brand" /> : <FaRegHeart className="text-gray-400" />}
        </button>
      </div>

      <div className="p-5">
        <p className="text-[11px] font-bold uppercase tracking-widest text-brand">{categoryLabel}</p>
        <h3 className="mt-1.5 font-heading text-xl font-bold">{item.name}</h3>
        <p className="mt-1.5 line-clamp-2 min-h-10 text-[13px] leading-relaxed text-gray-400">{item.description}</p>

        <div className="mt-4 flex items-end justify-between">
          <div>
            <p className="flex items-baseline gap-2">
              {item.priceFrom && <span className="text-[11px] uppercase text-gray-400">From</span>}
              <span className="font-heading text-xl font-bold text-brand">{formatPrice(item.price)}</span>
              {item.oldPrice && (
                <span className="text-xs text-gray-300 line-through">{formatPrice(item.oldPrice)}</span>
              )}
            </p>
            {item.reviews > 0 && (
              <p className="mt-0.5 flex items-center gap-1 text-xs text-gray-400">
                <FaStar aria-hidden="true" className="text-warning" /> ({item.reviews})
              </p>
            )}
          </div>
          <Link
            to={`/menu/${item.id}`}
            aria-label={`View details of ${item.name}`}
            className="rounded-full border border-gray-200 px-4 py-2 text-xs font-semibold transition hover:border-brand hover:text-brand"
          >
            View Details
          </Link>
        </div>
      </div>
    </article>
  );
}


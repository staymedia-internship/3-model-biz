import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { FaArrowLeft, FaClock, FaFire, FaPepperHot, FaStar } from "react-icons/fa6";
import SiteLayout from "../../layouts/SiteLayout";
import Seo from "../../components/Seo";
import Photo from "../../components/Photo";
import Alert from "../../components/Alert";
import Button from "../../components/Button";
import useMenuItem from "./hooks/useMenuItem";
import useMenu from "./hooks/useMenu";
import { formatPrice } from "../../utils/format";

// One dish on its own page (/menu/:id). It replaces the old pop-up window.
export default function MenuItemPage() {
  const { id } = useParams();
  const { data, loading, error, retry } = useMenuItem(id);
  const menu = useMenu();
  const [active, setActive] = useState(0);
  const item = data;
  const full = data ?? {};
  const images = data?.images?.length ? data.images : data?.image ? [data.image] : [];
  const categoryLabel = menu.data?.categories.find((c) => c.id === data?.category)?.pill ?? "";
  const pepper = data?.spiceLevel ?? 0;

  return (
    <SiteLayout>
      <Seo title={item?.name ?? "Dish"} path={`/menu/${id}`} description={item?.description} />
      <section className="bg-cream py-10">
        <div className="container-x">
          <Link to="/menu" className="inline-flex items-center gap-2 text-sm font-semibold text-brand hover:underline">
            <FaArrowLeft aria-hidden="true" /> Back to the menu
          </Link>

          {loading && (
            <div role="status" aria-label="Loading dish" className="mt-6 grid gap-6 md:grid-cols-2">
              <div className="h-80 animate-pulse rounded-3xl bg-white" />
              <div className="space-y-3">
                <div className="h-8 w-2/3 animate-pulse rounded bg-white" />
                <div className="h-4 w-full animate-pulse rounded bg-white" />
                <div className="h-4 w-3/4 animate-pulse rounded bg-white" />
              </div>
            </div>
          )}

          {error && (
            <div className="mx-auto mt-8 max-w-md rounded-2xl bg-white p-8 text-center shadow-sm">
              <Alert type="error">{error}</Alert>
              <Button className="mt-4" onClick={retry}>Try again</Button>
              <Link to="/menu" className="mt-4 block text-sm font-semibold text-brand hover:underline">See the whole menu</Link>
            </div>
          )}

          {item && (
            <article className="mt-6 overflow-hidden rounded-3xl bg-white shadow-sm">
              <div className="relative grid md:grid-cols-[1fr_1.1fr]">
        <div className="bg-sand">
          <Photo src={images[active] ?? item.image} alt={item.name} className="h-64 w-full object-cover md:h-[26rem]" />
          {images.length > 1 && (
            <ul className="flex gap-2 p-3" aria-label="Dish photos">
              {images.map((src, index) => (
                <li key={src}>
                  <button type="button" onClick={() => setActive(index)} aria-label={`Show photo ${index + 1}`} aria-pressed={active === index} className={`overflow-hidden rounded-lg ring-2 ${active === index ? "ring-primary-800" : "ring-transparent"}`}>
                    <Photo src={src} alt="" className="h-14 w-20 object-cover" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="p-6 sm:p-8">
          <p className="text-[11px] font-bold uppercase tracking-widest text-brand">{categoryLabel}</p>
          <h1 id="dish-title" className="mt-1 font-heading text-3xl font-bold">
            {item.name}
          </h1>
          <p className="mt-2 flex flex-wrap items-center gap-x-3 text-sm text-gray-500">
            {item.reviews > 0 && (
              <span className="inline-flex items-center gap-1">
                <FaStar aria-hidden="true" className="text-warning" /> {item.rating} ({item.reviews} reviews)
              </span>
            )}
            {item.badge && <span className="rounded-md bg-brand px-2 py-0.5 text-[11px] font-bold text-white">{item.badge}</span>}
          </p>

          <p className="mt-3 flex items-baseline gap-2">
            {item.priceFrom && <span className="text-xs uppercase text-gray-400">From</span>}
            <span className="font-heading text-2xl font-bold text-brand">{formatPrice(item.price)}</span>
            {item.oldPrice && <span className="text-sm text-gray-300 line-through">{formatPrice(item.oldPrice)}</span>}
          </p>

          <p className="mt-4 leading-relaxed text-gray-600">{full.longDescription ?? item.description}</p>

          {data && (
            <div className="mt-6 space-y-6">
              {!data.available && (
                <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">Not available today</p>
              )}

              {data.sizes.length > 0 && (
                <section>
                  <h3 className="text-sm font-bold uppercase tracking-wider text-ink">Sizes &amp; prices</h3>
                  <ul className="mt-2 divide-y divide-gray-100 rounded-2xl bg-sand px-4">
                    {data.sizes.map((size) => (
                      <li key={size.id} className="flex items-center justify-between gap-4 py-3 text-sm">
                        <span>
                          <b>{size.label}</b>
                          {size.serves && <span className="ml-2 text-gray-400">{size.serves}</span>}
                        </span>
                        <span className="font-bold text-brand">{formatPrice(size.price)}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              <section>
                <h3 className="text-sm font-bold uppercase tracking-wider text-ink">Ingredients</h3>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {data.ingredients.map((name) => (
                    <li key={name} className="rounded-full bg-cream px-3 py-1 text-xs text-gray-700">
                      {name}
                    </li>
                  ))}
                </ul>
              </section>

              {data.extras.length > 0 && (
                <section>
                  <h3 className="text-sm font-bold uppercase tracking-wider text-ink">Optional extras</h3>
                  <ul className="mt-2 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
                    {data.extras.map((extra) => (
                      <li key={extra.id} className="flex justify-between text-gray-600">
                        <span>{extra.name}</span>
                        <span className="font-semibold">+{formatPrice(extra.price)}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              <section>
                <h3 className="text-sm font-bold uppercase tracking-wider text-ink">Good to know</h3>
                <ul className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                  {data.tags.map((tag) => (
                    <li key={tag} className="rounded-full bg-forest/10 px-3 py-1 font-semibold text-forest">
                      {tag}
                    </li>
                  ))}
                  {data.prepTime && (
                    <li className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-3 py-1 text-gray-600">
                      <FaClock aria-hidden="true" /> {data.prepTime}
                    </li>
                  )}
                  {data.calories && (
                    <li className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-3 py-1 text-gray-600">
                      <FaFire aria-hidden="true" /> {data.calories} kcal
                    </li>
                  )}
                  <li
                    className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-3 py-1 text-gray-600"
                    aria-label={`Spice level ${pepper} of 3`}
                  >
                    {pepper === 0 ? (
                      "Not spicy"
                    ) : (
                      Array.from({ length: pepper }, (_, index) => <FaPepperHot key={index} aria-hidden="true" className="text-brand" />)
                    )}
                  </li>
                </ul>
                {data.allergens.length > 0 && (
                  <p className="mt-3 rounded-xl bg-amber-50 px-4 py-2.5 text-xs text-amber-800">
                    <b>Contains:</b> {data.allergens.join(", ")}. Tell us about any allergies when you book.
                  </p>
                )}
              </section>
            </div>
          )}

          <Link
            to="/restaurant#reservation"
            className="mt-8 block w-full rounded-full bg-cta px-6 py-3.5 text-center text-sm font-bold text-primary-800 shadow-sm transition hover:-translate-y-0.5 hover:bg-cta-hover"
          >
            Reserve a Table
          </Link>
        </div>
      </div>
            </article>
          )}
        </div>
      </section>
    </SiteLayout>
  );
}

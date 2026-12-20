import { Link } from "react-router-dom";
import { FaTableCells } from "react-icons/fa6";
import SectionHeading from "../../../components/SectionHeading";
import Button from "../../../components/Button";
import MenuCard from "../components/MenuCard";

// A short preview of the menu on the Restaurant page: 6 dishes and a button to the full menu page (/menu).
const PILL = "rounded-full border border-gray-200 bg-white px-6 py-2.5 text-sm font-semibold text-gray-600 transition hover:border-brand hover:text-brand";
export default function Menu({ menu }) {
  const labelFor = (id) => menu.data?.categories.find((c) => c.id === id)?.pill ?? "";
  const preview = menu.data ? menu.data.items.slice(0, 6) : [];

  return (
    <section id="menu" className="scroll-mt-22 bg-sand py-20">
      <div className="container-x">
        <SectionHeading
          eyebrow="What's Cooking"
          title={
            <>
              Our Delicious <span className="text-brand">Menu</span>
            </>
          }
        />

                {menu.data && (
          <ul aria-label="Menu categories" className="mt-8 flex flex-wrap justify-center gap-3">
            <li><Link to="/menu" className={PILL}>All Items</Link></li>
            {menu.data.categories.map((category) => (
              <li key={category.id}>
                <Link to={`/menu?category=${category.id}`} className={PILL}>{category.pill}</Link>
              </li>
            ))}
          </ul>
        )}

        {menu.loading && (
          <ul className="mt-10 grid gap-7 sm:grid-cols-2 lg:grid-cols-3" aria-label="Loading menu">
            {Array.from({ length: 3 }, (_, index) => (
              <li key={index} className="h-104 animate-pulse rounded-3xl bg-white/80" />
            ))}
          </ul>
        )}

        {menu.error && (
          <div className="mx-auto mt-10 max-w-md rounded-2xl bg-white p-8 text-center shadow-sm">
            <p className="font-semibold">We couldn&apos;t load the menu.</p>
            <p className="mt-1 text-sm text-gray-500">{menu.error}</p>
            <Button className="mt-5" onClick={menu.retry}>
              Try again
            </Button>
          </div>
        )}

        {menu.data && (
          <>
            <ul className="mt-10 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
              {preview.map((item) => (
                <li key={item.id}>
                  <MenuCard item={item} categoryLabel={labelFor(item.category)} />
                </li>
              ))}
            </ul>
            <div className="mt-12 text-center">
              <Link
                to="/menu"
                className="inline-flex items-center gap-2.5 rounded-full bg-cta px-8 py-4 text-[15px] font-semibold text-primary-800 shadow-sm transition hover:-translate-y-0.5 hover:bg-cta-hover"
              >
                <FaTableCells aria-hidden="true" /> View Full Menu
              </Link>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

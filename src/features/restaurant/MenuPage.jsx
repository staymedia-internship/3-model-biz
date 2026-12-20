import { useSearchParams } from "react-router-dom";
import SiteLayout from "../../layouts/SiteLayout";
import PageHeader from "../../components/PageHeader";
import Seo from "../../components/Seo";
import Button from "../../components/Button";
import MenuCard from "./components/MenuCard";
import useMenu from "./hooks/useMenu";

// The full menu page (/menu). The selected category lives in the address, so /menu?category=burgers can be shared and bookmarked.
export default function MenuPage() {
  const menu = useMenu();
  const [params, setParams] = useSearchParams();
  const category = params.get("category") ?? "all";

  const pills = menu.data ? [{ id: "all", pill: "All" }, ...menu.data.categories] : [];
  const labelFor = (id) => menu.data?.categories.find((c) => c.id === id)?.pill ?? "";
  const items = menu.data ? menu.data.items.filter((item) => category === "all" || item.category === category) : [];
  const choose = (id) => setParams(id === "all" ? {} : { category: id }, { replace: true });

  return (
    <SiteLayout>
      <Seo title="Menu" path="/menu" description="Our full food and drinks menu: burgers, pizza, fried chicken, wraps, pasta and desserts." />
      <PageHeader eyebrow="What's Cooking" title="Our Menu" subtitle="Pick a category, then open any dish to see its ingredients, sizes and allergens." />
      <section className="bg-sand pb-20 pt-4">
        <div className="container-x">
          {menu.loading && (
            <ul className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3" aria-label="Loading menu">
              {Array.from({ length: 6 }, (_, index) => (
                <li key={index} className="h-[26rem] animate-pulse rounded-3xl bg-white/80" />
              ))}
            </ul>
          )}
          {menu.error && (
            <div className="mx-auto max-w-md rounded-2xl bg-white p-8 text-center shadow-sm">
              <p className="font-semibold">We couldn&apos;t load the menu.</p>
              <p className="mt-1 text-sm text-gray-500">{menu.error}</p>
              <Button className="mt-5" onClick={menu.retry}>Try again</Button>
            </div>
          )}
          {menu.data && (
            <>
              <ul className="flex flex-wrap justify-center gap-3" aria-label="Filter menu by category">
                {pills.map((pill) => (
                  <li key={pill.id}>
                    <button
                      type="button"
                      onClick={() => choose(pill.id)}
                      aria-pressed={category === pill.id}
                      className={`rounded-full border px-6 py-2.5 text-sm font-semibold transition ${
                        category === pill.id ? "border-primary-800 bg-primary-800 text-white" : "border-gray-200 bg-white text-gray-600 hover:border-brand hover:text-brand"
                      }`}
                    >
                      {pill.pill}
                    </button>
                  </li>
                ))}
              </ul>
              {items.length > 0 ? (
                <ul className="mt-10 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
                  {items.map((item) => (
                    <li key={item.id}>
                      <MenuCard item={item} categoryLabel={labelFor(item.category)} />
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-12 text-center text-gray-500">No dishes in this category yet - check back soon.</p>
              )}
            </>
          )}
        </div>
      </section>
    </SiteLayout>
  );
}

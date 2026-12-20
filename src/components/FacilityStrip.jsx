import { Link } from "react-router-dom";
import { FaArrowRight } from "react-icons/fa6";

// Small "highlights" strip: three boxes in one line, a small "View all" beside them.
//   items = [{ Icon, title }]   to = address of the full page
export default function FacilityStrip({ title, items, to }) {
  return (
    <section id="facilities" className="scroll-mt-22 bg-cream py-14">
      <div className="container-x">
        <h2 className="text-center font-heading text-3xl font-bold text-ink sm:text-4xl">{title}</h2>
        <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-center">
          <ul className="grid flex-1 gap-4 sm:grid-cols-3" aria-label="Facilities and services highlights">
            {items.map(({ Icon, title: name }) => (
              <li key={name} className="flex items-center gap-3 rounded-2xl bg-white px-5 py-4 shadow-sm ring-1 ring-black/5">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand">
                  <Icon aria-hidden="true" />
                </span>
                <span className="text-sm font-semibold text-ink">{name}</span>
              </li>
            ))}
          </ul>
          <Link to={to} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full border-[1.5px] border-primary-800 px-5 py-2.5 text-sm font-semibold text-primary-800 transition hover:bg-primary-100">
            View all <FaArrowRight aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
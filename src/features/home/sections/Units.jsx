import { Link } from "react-router-dom";
import { FaArrowRight } from "react-icons/fa6";
import Photo from "../../../components/Photo";
import SectionHeading from "../../../components/SectionHeading";
import { UNITS } from "../../../data/site";

// Three cards, one per business. Each card opens that business's own page.
export default function Units() {
  return (
    <section id="units" className="scroll-mt-22 bg-cream py-20">
      <div className="container-x">
        <SectionHeading
          eyebrow="Our Services"
          title={
            <>
              Three Ways To <span className="text-brand">Enjoy Us</span>
            </>
          }
          subtitle="Pick a business to see what we offer and book online."
        />

        
<ul className="mt-12 grid gap-6 md:grid-cols-3">
  {UNITS.map(({ id, name, path, blurb, cta, image }) => (
    <li key={id}>
      <article className="flex h-full flex-col overflow-hidden rounded-3xl bg-white shadow-xl shadow-black/5 ring-1 ring-black/5 transition hover:-translate-y-1">
        <Photo src={image} alt={name} className="h-56 w-full object-cover" />

        <div className="flex flex-1 flex-col p-6">
          <h3 className="font-heading text-2xl font-bold text-ink">
            {name}
          </h3>

          <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-gray-600">
            {blurb}
          </p>

          <Link
            to={path}
            aria-label={`${cta} - ${name}`}
            className="mt-5 inline-flex items-center justify-center gap-2 rounded-full bg-cta px-6 py-3 text-sm font-bold text-primary-800 transition hover:bg-cta-hover"
          >
            {cta} <FaArrowRight aria-hidden="true" />
          </Link>
        </div>
      </article>
    </li>
  ))}
</ul>

      </div>
    </section>
  );
}

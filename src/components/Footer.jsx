import { Link } from "react-router-dom";
import { FaClock, FaEnvelope, FaLocationDot, FaPhone } from "react-icons/fa6";
import { SITE } from "../data/site";
import { SOCIALS } from "../data/socials";

// A slim footer: brand + socials | links stacked in two columns | contact details | legal line.
const LINKS = [
  { label: "Home", to: "/" },
  { label: "Restaurant", to: "/restaurant" },
  { label: "Hotel", to: "/hotel" },
  { label: "Club", to: "/club" },
  { label: "Gallery", to: "/gallery" },
  { label: "Blog", to: "/blog" },
  { label: "FAQs", to: "/faq" },
  { label: "About", to: "/about" },
  { label: "Contact", to: "/contact" },
  { label: "Find my booking", to: "/booking-lookup" },
];

const CURRENT_YEAR = new Date().getFullYear();

export default function Footer() {
  return (
    <footer className="bg-night text-gray-400 print:hidden">
      <div className="container-x grid gap-8 py-10 sm:grid-cols-2 lg:grid-cols-[1.2fr_1fr_1fr] lg:items-start">
        <div>
          <p className="font-heading text-2xl font-bold text-white">{SITE.name}</p>
          <p className="mt-2 max-w-sm text-sm leading-relaxed">Great food, comfortable stays and unforgettable nights, all in one place.</p>
          <ul className="mt-4 flex flex-wrap gap-2.5">
            {SOCIALS.map(({ label, icon: Icon, href }) => (
              <li key={label}>
                <a href={href} aria-label={label} className="grid h-9 w-9 place-items-center rounded-lg bg-white/10 text-sm transition hover:bg-brand hover:text-white">
                  <Icon />
                </a>
              </li>
            ))}
          </ul>
        </div>

        <nav aria-label="Footer links">
          <h2 className="text-sm font-bold uppercase tracking-widest text-white">Quick links</h2>
          <ul className="mt-4 grid grid-flow-col grid-rows-5 gap-x-8 gap-y-2 text-sm">
            {LINKS.map(({ label, to }) => (
              <li key={label}>
                <Link to={to} className="transition hover:text-white">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <h2 className="text-sm font-bold uppercase tracking-widest text-white">Find us</h2>
          <ul className="mt-4 space-y-2 text-sm">
            <li className="flex items-start gap-2"><FaLocationDot aria-hidden="true" className="mt-1 shrink-0 text-sky-500" /> {SITE.fullAddress}</li>
            <li className="flex items-start gap-2"><FaPhone aria-hidden="true" className="mt-1 shrink-0 text-sky-500" /> {SITE.phone}</li>
            <li className="flex items-start gap-2"><FaEnvelope aria-hidden="true" className="mt-1 shrink-0 text-sky-500" /> {SITE.email}</li>
            <li className="flex items-start gap-2"><FaClock aria-hidden="true" className="mt-1 shrink-0 text-sky-500" /> {SITE.hours}</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container-x flex flex-col items-center justify-between gap-3 py-4 text-xs sm:flex-row">
          <p>
            &copy; {CURRENT_YEAR} <span className="text-white">{SITE.name}</span>. All rights reserved.
          </p>
          <ul className="flex gap-6">
            <li><Link to="/privacy" className="transition hover:text-white">Privacy Policy</Link></li>
            <li><Link to="/terms" className="transition hover:text-white">Terms & Policies</Link></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}

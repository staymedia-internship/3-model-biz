import { useEffect, useRef, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { FaBars, FaCalendarCheck, FaChevronDown, FaRegUser, FaXmark } from "react-icons/fa6";
import Logo from "./Logo";
import LazyImage from "./LazyImage";
import { MAIN_LINKS } from "../data/navigation";
import { useAuth } from "../context/AuthContext";

// The site-wide navbar, shown on every page.
// Five items: Home, Business (drop-down with Restaurant / Hotel / Club and their pages), Gallery, Blog, FAQs.

// Round account button: the customer's photo if there is one, otherwise their initials.
function Avatar({ user }) {
  const initials = (user?.name || "")
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <span className="grid h-10 w-10 place-items-center overflow-hidden rounded-full bg-primary-800 text-sm font-bold text-white ring-2 ring-sky-500/40 transition group-hover:ring-cta">
      {user?.photo ? <LazyImage src={user.photo} alt="" className="h-full w-full object-cover" /> : initials || <FaRegUser aria-hidden="true" />}
    </span>
  );
}

// Desktop "Business" drop-down. A real button, so it also works with the keyboard and on touch screens.
function BusinessMenu({ group, linkClass }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => event.key === "Escape" && setOpen(false);
    const onClick = (event) => !wrapRef.current?.contains(event.target) && setOpen(false);
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onClick);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  return (
    <div ref={wrapRef} className="relative" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button type="button" aria-expanded={open} aria-haspopup="true" onClick={() => setOpen(true)} className={`${linkClass(false)} inline-flex items-center gap-1.5`}>
        {group.label} <FaChevronDown aria-hidden="true" className={`text-[10px] transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="absolute left-1/2 top-full z-50 -translate-x-1/2 pt-3">
          <div className="grid w-170 grid-cols-3 gap-6 rounded-2xl border border-line bg-white p-6 shadow-lg">
            {group.children.map((business) => (
              <div key={business.id}>
                <Link to={business.to} onClick={() => setOpen(false)} className="font-heading text-lg font-bold text-primary-800 hover:text-brand">
                  {business.label}
                </Link>
                <ul className="mt-2 space-y-1.5">
                  {business.items.map((item) => (
                    <li key={item.label}>
                      <Link to={item.to} onClick={() => setOpen(false)} className="text-sm text-gray-600 transition hover:text-brand">
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// Phone version: Business opens like an accordion, and each business opens its own list.
function MobileBusiness({ group, close }) {
  const [open, setOpen] = useState(false);
  const [openUnit, setOpenUnit] = useState(null);
  return (
    <li className="border-b border-gray-100">
      <button type="button" aria-expanded={open} onClick={() => setOpen((value) => !value)} className="flex w-full items-center justify-between py-3.5 text-base font-medium text-gray-700">
        {group.label} <FaChevronDown aria-hidden="true" className={`text-xs transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <ul className="pb-3 pl-3">
          {group.children.map((business) => (
            <li key={business.id}>
              <button type="button" aria-expanded={openUnit === business.id} onClick={() => setOpenUnit(openUnit === business.id ? null : business.id)} className="flex w-full items-center justify-between py-2.5 text-sm font-semibold text-primary-800">
                {business.label} <FaChevronDown aria-hidden="true" className={`text-[10px] transition ${openUnit === business.id ? "rotate-180" : ""}`} />
              </button>
              {openUnit === business.id && (
                <ul className="mb-2 border-l-2 border-sky-300 pl-4">
                  <li>
                    <Link to={business.to} onClick={close} className="block py-2 text-sm text-gray-600">
                      {business.label} home
                    </Link>
                  </li>
                  {business.items.map((item) => (
                    <li key={item.label}>
                      <Link to={item.to} onClick={close} className="block py-2 text-sm text-gray-600">
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

function MoreMenu({ entry, linkClass }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => event.key === "Escape" && setOpen(false);
    const onClick = (event) => !wrapRef.current?.contains(event.target) && setOpen(false);
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onClick);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  return (
    <div ref={wrapRef} className="relative" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button type="button" aria-expanded={open} aria-haspopup="true" onClick={() => setOpen(true)} className={`${linkClass(false)} inline-flex items-center gap-1.5`}>
        {entry.label} <FaChevronDown aria-hidden="true" className={`text-[10px] transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="absolute right-0 top-full z-50 pt-3">
          <ul className="w-56 rounded-2xl border border-line bg-white p-2 shadow-lg">
            {entry.more.map((item) => (
              <li key={item.label}>
                <Link to={item.to} onClick={() => setOpen(false)} className="block rounded-lg px-4 py-2.5 text-sm text-gray-700 transition hover:bg-primary-100 hover:text-brand">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  // Add a shadow once the page has scrolled a little.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close the phone menu with the Escape key.
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event) => event.key === "Escape" && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  const accountPath = __ADMIN_ENABLED__ && user?.role === "admin" ? "/admin" : "/account";

  // NavLink tells us whether the link matches the current page.
  const linkClass = (isActive) =>
    `relative py-2 text-[15px] font-medium transition-colors hover:text-brand ${isActive ? "text-brand" : "text-gray-700"}`;

  return (
    <header className={`print:hidden sticky top-0 z-50 bg-white transition-shadow ${scrolled ? "shadow-md" : "shadow-sm"}`}>
      <nav aria-label="Main" className="container-x flex h-22 items-center justify-between">
        <Logo />

        {/* desktop links */}
        <ul className="hidden items-center gap-8 lg:flex">
          {MAIN_LINKS.map((entry) => (
  <li key={entry.label}>
    {entry.more ? (
      <MoreMenu entry={entry} linkClass={linkClass} />
    ) : (
      <NavLink to={entry.to} className={({ isActive }) => linkClass(isActive)}>
        {entry.label}
      </NavLink>
    )}
  </li>
))}
        </ul>

        <div className="flex items-center gap-3 sm:gap-5">
          {/* login / user area (desktop) */}
          <div className="hidden items-center gap-4 lg:flex">
            {isAuthenticated ? (
              <>
                <Link to={accountPath} className="group" aria-label="My account and bookings" title="My account and bookings">
                  <Avatar user={user} />
                </Link>
                <button type="button" onClick={logout} className="text-sm font-semibold text-brand hover:underline">
                  Log out
                </button>
              </>
            ) : (
              <Link to="/login" className="text-sm font-semibold text-ink transition hover:text-brand">
                Log in
              </Link>
            )}
          </div>

          <Link
            to="/#units"
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-cta hover:bg-cta-hover px-4 py-3 text-sm font-semibold text-primary-800 shadow-sm transition hover:-translate-y-0.5 sm:px-5"
          >
            <FaCalendarCheck aria-hidden="true" className="hidden sm:block" /> Book Now
          </Link>

          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            className="grid h-11 w-11 place-items-center rounded-lg text-xl text-ink transition hover:bg-cream lg:hidden"
          >
            {menuOpen ? <FaXmark /> : <FaBars />}
          </button>
        </div>
      </nav>

      {/* phone menu */}
      {menuOpen && (
        <div id="mobile-menu" className="border-t border-gray-100 bg-white px-6 pb-6 pt-2 lg:hidden">
          <ul>
            {MAIN_LINKS.flatMap((entry) => entry.more ?? [entry]).map((entry) => (
  <li key={entry.label}>
    <NavLink
      to={entry.to}
      onClick={() => setMenuOpen(false)}
      className={({ isActive }) => `block border-b border-gray-100 py-3.5 text-base font-medium ${isActive ? "text-brand" : "text-gray-700"}`}
    >
      {entry.label}
    </NavLink>
  </li>
))}
          </ul>

          <div className="mt-5 flex items-center gap-3">
            {isAuthenticated ? (
              <>
                <Link to={accountPath} onClick={() => setMenuOpen(false)} className="group flex flex-1 items-center gap-3 text-sm text-gray-600 hover:text-brand" aria-label="My account and bookings">
                  <Avatar user={user} /> My bookings
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    logout();
                  }}
                  className="rounded-lg border border-gray-200 px-5 py-2.5 text-sm font-semibold text-ink"
                >
                  Log out
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="flex-1 rounded-lg border border-gray-200 py-2.5 text-center text-sm font-semibold">
                  Log in
                </Link>
                <Link to="/register" className="flex-1 rounded-lg bg-ink py-2.5 text-center text-sm font-semibold text-white">
                  Sign up
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

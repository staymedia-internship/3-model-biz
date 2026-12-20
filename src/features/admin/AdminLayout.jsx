import { useState } from "react";
import { Link, NavLink, Navigate, Outlet, useLocation } from "react-router-dom";
import { FaArrowUpRightFromSquare, FaBars, FaChartLine, FaCreditCard, FaFileLines, FaGauge, FaGlobe, FaHotel, FaMartiniGlassCitrus, FaRightFromBracket, FaUsers, FaUtensils, FaCalendarCheck, FaXmark } from "react-icons/fa6";
import Seo from "../../components/Seo";
import { useAuth } from "../../context/AuthContext";
import { SECTIONS } from "./resources";
import { IS_MOCK } from "../../services/api";
import { clearMockData } from "../../services/mockBookings";

const GROUP_ICONS = { Restaurant: FaUtensils, Hotel: FaHotel, Club: FaMartiniGlassCitrus, Website: FaGlobe };

const TOP = [
  { to: "/admin", label: "Dashboard", icon: FaGauge, end: true },
  { to: "/admin/bookings", label: "Bookings", icon: FaCalendarCheck },
  { to: "/admin/payments", label: "Payments", icon: FaCreditCard },
  { to: "/admin/customers", label: "Customers", icon: FaUsers },
];

const UNIT_LINKS = {
  Restaurant: { to: "/admin/restaurant-bookings", label: "Table reservations" },
  Hotel: { to: "/admin/hotel-bookings", label: "Room bookings" },
  Club: { to: "/admin/club-bookings", label: "Club reservations" },
};

function groups() {
  const map = Object.fromEntries(Object.entries(UNIT_LINKS).map(([group, link]) => [group, [link]]));
  Object.entries(SECTIONS).forEach(([path, section]) => {
    (map[section.group] ??= []).push({ to: `/admin/content/${path}`, label: section.title });
  });
  return map;
}

const linkClass = ({ isActive }) =>
  `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${isActive ? "bg-brand text-white" : "text-white/70 hover:bg-white/10 hover:text-white"}`;

function Sidebar({ onNavigate }) {
  const grouped = groups();
  return (
    <nav aria-label="Admin" className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
      <div className="space-y-1">
        {TOP.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={linkClass} onClick={onNavigate}>
            <Icon aria-hidden="true" className="w-4" /> {label}
          </NavLink>
        ))}
      </div>
      {Object.entries(grouped).map(([group, links]) => {
        const Icon = GROUP_ICONS[group];
        return (
          <div key={group}>
            <p className="mb-1 flex items-center gap-2 px-3 text-[11px] font-bold uppercase tracking-widest text-white/40"><Icon aria-hidden="true" /> {group}</p>
            <div className="space-y-0.5">
              {links.map(({ to, label }) => (
                <NavLink key={to} to={to} className={linkClass} onClick={onNavigate}>
                  <span className="w-4" /> {label}
                </NavLink>
              ))}
            </div>
          </div>
        );
      })}
      <div className="space-y-1">
        <p className="mb-1 flex items-center gap-2 px-3 text-[11px] font-bold uppercase tracking-widest text-white/40"><FaChartLine aria-hidden="true" /> Insights</p>
        <NavLink to="/admin/site" className={linkClass} onClick={onNavigate}><FaFileLines aria-hidden="true" className="w-4" /> Site info & homepage</NavLink>
        <NavLink to="/admin/reports" className={linkClass} onClick={onNavigate}><FaChartLine aria-hidden="true" className="w-4" /> Reports</NavLink>
      </div>
    </nav>
  );
}

// Frame for the whole admin area. Only users with role "admin" get in (the server must ALSO check this on every request).
export default function AdminLayout() {
  const { user, isAuthenticated, logout } = useAuth();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (user?.role !== "admin") {
    return (
      <main className="grid min-h-screen place-items-center bg-sand p-6 text-center">
        <div>
          <h1 className="font-heading text-3xl font-bold">Admins only</h1>
          <p className="mt-2 text-gray-600">This area is for the site team. You are logged in as a customer.</p>
          <Link to="/" className="mt-5 inline-block font-semibold text-brand underline">Back to the website</Link>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-sand lg:grid lg:grid-cols-[16rem_1fr]">
      <Seo title="Admin" path="/admin" noindex />
      <aside className="hidden print:hidden flex-col bg-night text-white lg:sticky lg:top-0 lg:flex lg:h-screen">
        <div className="border-b border-white/10 px-5 py-5 font-heading text-xl font-bold">Admin<span className="text-accent"> Panel</span></div>
        <Sidebar />
      </aside>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button type="button" aria-label="Close menu" className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-64 flex-col bg-night text-white">
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4 font-heading text-xl font-bold">Admin<span className="text-accent"> Panel</span>
              <button type="button" aria-label="Close menu" onClick={() => setOpen(false)}><FaXmark aria-hidden="true" /></button>
            </div>
            <Sidebar onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}

      <div className="min-w-0">
        <header className="print:hidden sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-gray-200 bg-white px-4 py-3 sm:px-6">
          <button type="button" aria-label="Open menu" onClick={() => setOpen(true)} className="rounded-lg p-2 text-ink hover:bg-gray-100 lg:hidden"><FaBars aria-hidden="true" /></button>
          <p className="hidden text-sm text-gray-500 sm:block">Signed in as <span className="font-semibold text-ink">{user.name}</span></p>
          <div className="ml-auto flex items-center gap-4 text-sm font-semibold">
            {IS_MOCK && (
              <button type="button" onClick={() => { if (window.confirm("Reset ALL test data (bookings, menu, blog...) back to the starting sample?")) { clearMockData(); window.location.reload(); } }} className="text-gray-500 hover:text-brand">Reset test data</button>
            )}
            <Link to="/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-brand hover:underline">View site <FaArrowUpRightFromSquare aria-hidden="true" className="text-xs" /></Link>
            <button type="button" onClick={logout} className="inline-flex items-center gap-1.5 text-gray-600 hover:text-brand"><FaRightFromBracket aria-hidden="true" /> Log out</button>
          </div>
        </header>
        <main id="main-content" className="mx-auto max-w-6xl p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

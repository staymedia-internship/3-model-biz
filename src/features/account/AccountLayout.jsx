import { NavLink, Outlet } from "react-router-dom";
import { FaBell, FaCalendarCheck, FaCreditCard, FaHouse, FaUser } from "react-icons/fa6";
import SiteLayout from "../../layouts/SiteLayout";
import PageHeader from "../../components/PageHeader";
import Seo from "../../components/Seo";
import { useAuth } from "../../context/AuthContext";
import useNotifications from "./hooks/useNotifications";

const TABS = [
  { to: "/account", label: "Overview", icon: FaHouse, end: true },
  { to: "/account/bookings", label: "My Bookings", icon: FaCalendarCheck },
  { to: "/account/payments", label: "Payments", icon: FaCreditCard },
  { to: "/account/notifications", label: "Notifications", icon: FaBell, badge: true },
  { to: "/account/profile", label: "Profile & Password", icon: FaUser },
];

// Frame for the customer portal: header + tab bar + the page chosen by the URL (<Outlet />).
export default function AccountLayout() {
  const { user } = useAuth();
  const { unread } = useNotifications();
  return (
    <SiteLayout>
      <Seo title="My Account" path="/account" noindex />
      <div className="print:hidden">
        <PageHeader eyebrow="Your Account" title={`Hello, ${user?.name?.split(" ")[0] ?? ""}`} subtitle="See and manage your restaurant, hotel and club bookings in one place." />
      </div>
      <section className="bg-sand pb-20">
        <div className="container-x">
          <nav aria-label="Account" className="print:hidden -mt-6 flex flex-wrap justify-center gap-2">
            {TABS.map(({ to, label, icon: Icon, end, badge }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold shadow-sm transition ${
                    isActive ? "bg-brand text-white shadow-brand/30" : "bg-white text-gray-600 hover:text-brand"
                  }`
                }
              >
                <Icon aria-hidden="true" /> {label}
                {badge && unread > 0 && <span className="rounded-full bg-accent px-1.5 text-[11px] font-bold text-ink">{unread}</span>}
              </NavLink>
            ))}
          </nav>
          <div className="mx-auto mt-10 max-w-4xl">
            <Outlet />
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}

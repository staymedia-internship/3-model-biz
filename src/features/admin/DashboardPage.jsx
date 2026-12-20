import { Link } from "react-router-dom";
import Alert from "../../components/Alert";
import { adminApi } from "../../services/adminApi";
import { formatPrice, prettyDate } from "../../utils/format";
import { Loading, Panel, Pill, Stat } from "./ui";
import { PAY_TEXT, PAY_TONE, STATUS_TONE, UNIT_LABEL, useLoad } from "./helpers";

// Simple bar chart drawn with plain SVG (no chart library needed).
function Bars({ data, valueKey, label, format }) {
  const max = Math.max(1, ...data.map((d) => d[valueKey]));
  return (
    <figure>
      <figcaption className="sr-only">{label}</figcaption>
      <svg viewBox="0 0 280 110" role="img" aria-label={label} className="w-full">
        {data.map((d, i) => {
          const h = (d[valueKey] / max) * 80;
          return (
            <g key={d.date}>
              <rect x={i * 20 + 3} y={90 - h} width="14" height={Math.max(h, 1)} rx="2" className="fill-brand/80">
                <title>{`${prettyDate(d.date)}: ${format(d[valueKey])}`}</title>
              </rect>
              {i % 3 === 0 && <text x={i * 20 + 10} y="104" textAnchor="middle" fontSize="7" className="fill-gray-400">{d.date.slice(8)}</text>}
            </g>
          );
        })}
      </svg>
    </figure>
  );
}

export default function DashboardPage() {
  const { data, loading, error } = useLoad(() => adminApi.overview(), []);
  if (loading) return <Loading text="Loading dashboard…" />;
  if (error) return <Alert type="error">{error}</Alert>;
  const { totals, byUnit, byStatus, daily, recent } = data;
  const maxStatus = Math.max(1, ...byStatus.map((s) => s.count));

  return (
    <div className="space-y-6">
      <h1 className="font-heading text-2xl font-bold text-ink">Dashboard</h1>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Pending" value={totals.pending} hint="Waiting for you to confirm" tone="amber" />
        <Stat label="Arriving today" value={totals.todayArrivals} hint="Bookings starting today" tone="blue" />
        <Stat label="This month" value={formatPrice(totals.revenueThisMonth)} hint="Money received" tone="green" />
        <Stat label="Owed to us" value={formatPrice(totals.outstanding)} hint="Unpaid balances" />
        <Stat label="All bookings" value={totals.bookings} tone="blue" />
        <Stat label="Total revenue" value={formatPrice(totals.revenue)} tone="green" />
        <Stat label="Customers" value={totals.customers} />
      </div>

      {totals.pending > 0 && (
        <Alert type="info">
          {totals.pending} {totals.pending === 1 ? "booking needs" : "bookings need"} confirmation. <Link to="/admin/bookings?status=pending" className="font-semibold underline">Review now</Link>
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Revenue, last 14 days"><Bars data={daily} valueKey="revenue" label="Revenue per day" format={formatPrice} /></Panel>
        <Panel title="New bookings, last 14 days"><Bars data={daily} valueKey="bookings" label="Bookings per day" format={String} /></Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="By business">
          <ul className="divide-y divide-gray-100 text-sm">
            {byUnit.map((u) => (
              <li key={u.unit} className="flex items-center justify-between py-2.5">
                <span className="font-semibold">{UNIT_LABEL[u.unit]}</span>
                <span className="text-gray-600">{u.bookings} bookings · {formatPrice(u.revenue)}</span>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Booking status">
          <ul className="space-y-2.5 text-sm">
            {byStatus.map((s) => (
              <li key={s.status}>
                <div className="flex justify-between"><span className="capitalize">{s.status}</span><span className="font-semibold">{s.count}</span></div>
                <div className="mt-1 h-2 rounded-full bg-gray-100"><div className="h-2 rounded-full bg-brand" style={{ width: `${(s.count / maxStatus) * 100}%` }} /></div>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <Panel title="Latest bookings" action={<Link to="/admin/bookings" className="text-sm font-semibold text-brand hover:underline">View all</Link>}>
        <ul className="divide-y divide-gray-100">
          {recent.map((b) => (
            <li key={b.reference}>
              <Link to={`/admin/bookings?open=${b.reference}`} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm hover:bg-sand/60">
                <span><span className="font-semibold">{b.title}</span> <span className="text-gray-500">· {b.customer.name} · {b.reference}</span></span>
                <span className="flex gap-2"><Pill tone={STATUS_TONE[b.status]}>{b.status}</Pill><Pill tone={PAY_TONE[b.paymentStatus]}>{PAY_TEXT[b.paymentStatus]}</Pill></span>
              </Link>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}

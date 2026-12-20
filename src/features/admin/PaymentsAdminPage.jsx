import { useState } from "react";
import { Link } from "react-router-dom";
import Alert from "../../components/Alert";
import Button from "../../components/Button";
import { adminApi } from "../../services/adminApi";
import { formatPrice, prettyDate } from "../../utils/format";
import { Empty, Field, Loading, Panel, Pill, Stat } from "./ui";
import { PAY_TEXT, PAY_TONE, UNIT_LABEL, downloadCsv, inputClass, useLoad } from "./helpers";

export default function PaymentsAdminPage() {
  const [filters, setFilters] = useState({ status: "all", unit: "all", q: "", from: "", to: "" });
  const { data, loading, error } = useLoad(() => adminApi.payments(filters), [filters]);
  const set = (key) => (e) => setFilters((f) => ({ ...f, [key]: e.target.value }));
  const payments = data?.payments ?? [];
  const ok = payments.filter((p) => p.status === "success");

  return (
    <div className="space-y-6">
      <h1 className="font-heading text-2xl font-bold text-ink">Payments</h1>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        <Stat label="Received" value={formatPrice(ok.reduce((s, p) => s + p.amount, 0))} tone="green" />
        <Stat label="Successful" value={ok.length} tone="blue" />
        <Stat label="Unsuccessful" value={payments.length - ok.length} tone="amber" />
      </div>
      <Panel>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <Field label="Search" className="lg:col-span-2"><input type="search" value={filters.q} onChange={set("q")} placeholder="Payment ref, booking, customer…" className={inputClass} /></Field>
          <Field label="Result"><select value={filters.status} onChange={set("status")} className={inputClass}><option value="all">All</option><option value="success">Successful</option><option value="failed">Unsuccessful</option></select></Field>
          <Field label="Business"><select value={filters.unit} onChange={set("unit")} className={inputClass}><option value="all">All</option><option value="restaurant">Restaurant</option><option value="hotel">Hotel</option><option value="club">Club</option></select></Field>
          <Field label="From"><input type="date" value={filters.from} onChange={set("from")} className={inputClass} /></Field>
          <Field label="To"><input type="date" value={filters.to} onChange={set("to")} className={inputClass} /></Field>
        </div>
      </Panel>
      {error && <Alert type="error">{error}</Alert>}
      <Panel title="Transactions" action={<Button variant="outline" fullWidth={false} disabled={!payments.length} onClick={() => downloadCsv("payments.csv", ["Payment ref", "Booking", "Customer", "Business", "Method", "Status", "Amount", "Date"], payments.map((p) => [p.reference, p.bookingRef, p.customerName, p.unit, p.method, p.status, p.amount, p.createdAt.slice(0, 10)]))}>Export CSV</Button>}>
        {loading ? <Loading /> : payments.length === 0 ? <Empty>No payments match.</Empty> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[44rem] text-left text-sm">
              <thead><tr className="border-b border-gray-200 text-xs uppercase tracking-wider text-gray-500">{["Payment ref", "Booking", "Customer", "Method", "Date", "Result", "Amount"].map((h) => <th key={h} scope="col" className="px-3 py-2 font-semibold">{h}</th>)}</tr></thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id} className="border-b border-gray-100 hover:bg-sand/60">
                    <td className="px-3 py-2.5 font-mono text-xs">{p.reference}</td>
                    <td className="px-3 py-2.5"><Link to={`/admin/bookings?open=${p.bookingRef}`} className="font-semibold text-brand hover:underline">{p.bookingRef}</Link><span className="block text-xs text-gray-500">{UNIT_LABEL[p.unit]}</span></td>
                    <td className="px-3 py-2.5">{p.customerName}</td>
                    <td className="px-3 py-2.5 capitalize">{p.method}</td>
                    <td className="px-3 py-2.5 whitespace-nowrap">{prettyDate(p.createdAt.slice(0, 10))}</td>
                    <td className="px-3 py-2.5"><Pill tone={PAY_TONE[p.status]}>{PAY_TEXT[p.status]}</Pill></td>
                    <td className="px-3 py-2.5 font-semibold">{formatPrice(p.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}

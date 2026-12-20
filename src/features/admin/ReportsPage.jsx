import { useState } from "react";
import Alert from "../../components/Alert";
import Button from "../../components/Button";
import { adminApi } from "../../services/adminApi";
import { formatPrice } from "../../utils/format";
import { Empty, Field, Loading, Panel } from "./ui";
import { downloadCsv, inputClass, useLoad } from "./helpers";

const TYPES = [["bookings", "Booking report"], ["payments", "Payment report"], ["customers", "Customer records"], ["activity", "Business activity"]];
const MONEY = ["Total", "Amount", "Total paid", "Booked value", "Money received", "Revenue", "Money received"];

export default function ReportsPage() {
  const [type, setType] = useState("bookings");
  const [range, setRange] = useState({ from: "", to: "" });
  const { data, loading, error } = useLoad(() => adminApi.report(type, range), [type, range]);
  const label = TYPES.find(([id]) => id === type)[1];
  const money = (column, value) => (MONEY.includes(column) && typeof value === "number" ? formatPrice(value) : value);

  return (
    <div className="space-y-6">
      <h1 className="font-heading text-2xl font-bold text-ink print:hidden">Reports</h1>
      <Panel className="print:hidden">
        <div className="flex flex-wrap items-end gap-3">
          <Field label="Report"><select value={type} onChange={(e) => setType(e.target.value)} className={inputClass}>{TYPES.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></Field>
          <Field label="From"><input type="date" value={range.from} onChange={(e) => setRange((r) => ({ ...r, from: e.target.value }))} className={inputClass} /></Field>
          <Field label="To"><input type="date" value={range.to} onChange={(e) => setRange((r) => ({ ...r, to: e.target.value }))} className={inputClass} /></Field>
          <Button variant="outline" fullWidth={false} disabled={!data} onClick={() => downloadCsv(`${type}-report.csv`, data.columns, data.rows)}>Download CSV</Button>
          <Button fullWidth={false} disabled={!data} onClick={() => window.print()}>Print / Save as PDF</Button>
        </div>
      </Panel>
      {error && <Alert type="error">{error}</Alert>}
      {loading ? <Loading /> : data && (
        <Panel title={`${label}${range.from || range.to ? ` (${range.from || "start"} to ${range.to || "today"})` : ""}`}>
          <dl className="mb-5 flex flex-wrap gap-3">
            {data.summary.map(([name, value]) => (
              <div key={name} className="rounded-xl bg-sand px-4 py-3"><dt className="text-xs text-gray-500">{name}</dt><dd className="font-heading text-xl font-bold">{typeof value === "number" && /money|revenue|received/i.test(name) ? formatPrice(value) : value}</dd></div>
            ))}
          </dl>
          {data.rows.length === 0 ? <Empty>No records in this period.</Empty> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[40rem] text-left text-sm">
                <thead><tr className="border-b border-gray-200 text-xs uppercase tracking-wider text-gray-500">{data.columns.map((c) => <th key={c} scope="col" className="px-3 py-2 font-semibold">{c}</th>)}</tr></thead>
                <tbody>{data.rows.map((row, i) => <tr key={i} className="border-b border-gray-100">{row.map((cell, j) => <td key={j} className="px-3 py-2 capitalize-first">{money(data.columns[j], cell)}</td>)}</tr>)}</tbody>
              </table>
            </div>
          )}
        </Panel>
      )}
    </div>
  );
}

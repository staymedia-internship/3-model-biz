import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import NewBooking from "./NewBooking";
import Alert from "../../components/Alert";
import Button from "../../components/Button";
import { adminApi } from "../../services/adminApi";
import { formatPrice, prettyDate } from "../../utils/format";
import { Empty, Field, Loading, Modal, Panel, Pill } from "./ui";
import { PAY_TEXT, PAY_TONE, STATUS_TONE, UNIT_LABEL, downloadCsv, inputClass, useLoad } from "./helpers";

const when = (b) => `${prettyDate(b.startDate)}${b.endDate ? ` → ${prettyDate(b.endDate)}` : ""}${b.time ? ` · ${b.time}` : ""}`;

function Detail({ reference, onClose, onChanged }) {
  const { data, loading, error, reload } = useLoad(() => adminApi.booking(reference), [reference]);
  const [note, setNote] = useState(null);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("cash");
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  const run = async (fn, okText) => {
    setBusy(true);
    setMessage({ type: "", text: "" });
    try {
      await fn();
      setMessage({ type: "success", text: okText });
      reload();
      onChanged();
    } catch (e) {
      setMessage({ type: "error", text: e.fieldErrors?.amount ?? e.message ?? "Something went wrong." });
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Loading />;
  if (error) return <Alert type="error">{error}</Alert>;
  const { booking: b, payments } = data;
  const balance = b.total - b.amountPaid;

  return (
    <div className="space-y-5 text-sm">
      {message.text && <Alert type={message.type}>{message.text}</Alert>}
      <div className="flex flex-wrap items-center gap-2">
        <Pill tone={STATUS_TONE[b.status]}>{b.status}</Pill>
        <Pill tone={PAY_TONE[b.paymentStatus]}>{PAY_TEXT[b.paymentStatus]}</Pill>
        <span className="text-gray-500">{UNIT_LABEL[b.unit]} · {b.reference}</span>
      </div>
      <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
        <div><dt className="text-xs text-gray-500">Booking</dt><dd className="font-semibold">{b.title}</dd></div>
        <div><dt className="text-xs text-gray-500">When</dt><dd className="font-semibold">{when(b)}</dd></div>
        <div><dt className="text-xs text-gray-500">Guests</dt><dd className="font-semibold">{b.guests}</dd></div>
        <div><dt className="text-xs text-gray-500">Booked on</dt><dd className="font-semibold">{prettyDate(b.createdAt.slice(0, 10))}</dd></div>
        {b.details.map(([label, value]) => <div key={label}><dt className="text-xs text-gray-500">{label}</dt><dd className="font-semibold">{value}</dd></div>)}
        <div><dt className="text-xs text-gray-500">Total</dt><dd className="font-semibold">{formatPrice(b.total)}</dd></div>
        <div><dt className="text-xs text-gray-500">Paid</dt><dd className="font-semibold">{formatPrice(b.amountPaid)}</dd></div>
        <div><dt className="text-xs text-gray-500">Balance</dt><dd className="font-semibold">{formatPrice(balance)}</dd></div>
      </dl>
      {b.requests && <p className="rounded-lg bg-sand p-3"><span className="font-semibold">Customer request:</span> {b.requests}</p>}

      <div className="rounded-xl border border-gray-200 p-4">
        <h3 className="font-semibold">Customer</h3>
        <p className="mt-1">{b.customer.name}</p>
        <p className="text-gray-600"><a className="text-brand hover:underline" href={`mailto:${b.customer.email}`}>{b.customer.email}</a> · <a className="text-brand hover:underline" href={`tel:${b.customer.phone}`}>{b.customer.phone}</a></p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Booking status">
          <select value={b.status} disabled={busy} onChange={(e) => run(() => adminApi.updateBooking(b.reference, { status: e.target.value }), `Status changed to ${e.target.value}. The customer was notified.`)} className={inputClass}>
            {["pending", "confirmed", "completed", "cancelled"].map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}
          </select>
        </Field>
        {b.paymentStatus === "refund_pending" && (
          <div className="self-end"><Button fullWidth={false} variant="outline" loading={busy} onClick={() => run(() => adminApi.markRefunded(b.reference), "Marked as refunded.")}>Mark refund as paid</Button></div>
        )}
      </div>

      {balance > 0 && b.status !== "cancelled" && (
        <div className="rounded-xl border border-gray-200 p-4">
          <h3 className="font-semibold">Record a payment received at the desk</h3>
          <div className="mt-3 flex flex-wrap items-end gap-3">
            <Field label="Amount (₦)" className="w-40"><input type="number" min="1" value={amount} onChange={(e) => setAmount(e.target.value)} className={inputClass} /></Field>
            <Field label="Method" className="w-40"><select value={method} onChange={(e) => setMethod(e.target.value)} className={inputClass}><option value="cash">Cash</option><option value="bank transfer">Bank transfer</option><option value="pos">POS</option></select></Field>
            <Button fullWidth={false} loading={busy} onClick={() => run(() => adminApi.recordPayment(b.reference, { amount, method }).then(() => setAmount("")), "Payment recorded.")}>Record payment</Button>
          </div>
        </div>
      )}

      <Field label="Internal note (customers never see this)">
        <textarea rows={3} value={note ?? b.adminNote ?? ""} onChange={(e) => setNote(e.target.value)} className={inputClass} />
      </Field>
      <div className="flex justify-between gap-3">
        <Button variant="outline" fullWidth={false} loading={busy} disabled={note === null} onClick={() => run(() => adminApi.updateBooking(b.reference, { adminNote: note }), "Note saved.")}>Save note</Button>
        <Button variant="outline" fullWidth={false} onClick={onClose}>Close</Button>
      </div>

      <div className="rounded-xl border border-red-200 bg-red-50/50 p-4">
        {!confirmDelete ? (
          <button type="button" onClick={() => setConfirmDelete(true)} className="text-sm font-semibold text-red-700 hover:underline">Delete this booking record…</button>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm text-red-800">Delete {b.reference} permanently?</span>
            <Button fullWidth={false} loading={busy} className="!from-red-600 !to-red-700" onClick={async () => {
              setBusy(true);
              try { await adminApi.deleteBooking(b.reference); onChanged(); onClose(); } catch (e) { setMessage({ type: "error", text: e.message }); setConfirmDelete(false); } finally { setBusy(false); }
            }}>Yes, delete</Button>
            <Button variant="outline" fullWidth={false} onClick={() => setConfirmDelete(false)}>Keep</Button>
          </div>
        )}
      </div>

      <div>
        <h3 className="font-semibold">Payments for this booking</h3>
        {payments.length === 0 ? <p className="mt-1 text-gray-500">No payments yet.</p> : (
          <ul className="mt-2 divide-y divide-gray-100">
            {payments.map((p) => <li key={p.id} className="flex justify-between py-2"><span>{p.reference} · {p.method} · {prettyDate(p.createdAt.slice(0, 10))}</span><span className="font-semibold">{formatPrice(p.amount)} <Pill tone={PAY_TONE[p.status]}>{PAY_TEXT[p.status]}</Pill></span></li>)}
          </ul>
        )}
      </div>
    </div>
  );
}

export default function BookingsAdminPage({ unit: fixedUnit }) {
  const [params, setParams] = useSearchParams();
  const [filters, setFilters] = useState({ unit: fixedUnit ?? "all", status: params.get("status") ?? "all", payment: "all", q: "", from: "", to: "" });
  const { data, loading, error, reload } = useLoad(() => adminApi.bookings(filters), [filters]);
  const [creating, setCreating] = useState(false);
  const [notice, setNotice] = useState("");
  const open = params.get("open");
  const set = (key) => (e) => setFilters((f) => ({ ...f, [key]: e.target.value }));
  const bookings = data?.bookings ?? [];

  const exportCsv = () =>
    downloadCsv("bookings.csv", ["Reference", "Business", "Booking", "Customer", "Email", "Phone", "Date", "Guests", "Status", "Payment", "Total", "Paid"],
      bookings.map((b) => [b.reference, b.unit, b.title, b.customer.name, b.customer.email, b.customer.phone, b.startDate, b.guests, b.status, b.paymentStatus, b.total, b.amountPaid]));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-heading text-2xl font-bold text-ink">{fixedUnit ? ({ restaurant: "Restaurant reservations", hotel: "Hotel room bookings", club: "Club reservations" })[fixedUnit] : "All bookings"}</h1>
        <Button fullWidth={false} onClick={() => { setNotice(""); setCreating(true); }}>+ New booking</Button>
      </div>
      {notice && <Alert type="success">{notice}</Alert>}
      <Panel>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <Field label="Search" className="lg:col-span-2"><input type="search" value={filters.q} onChange={set("q")} placeholder="Name, email, reference…" className={inputClass} /></Field>
          {!fixedUnit && <Field label="Business"><select value={filters.unit} onChange={set("unit")} className={inputClass}><option value="all">All</option><option value="restaurant">Restaurant</option><option value="hotel">Hotel</option><option value="club">Club</option></select></Field>}
          <Field label="Status"><select value={filters.status} onChange={set("status")} className={inputClass}><option value="all">All</option>{["pending", "confirmed", "completed", "cancelled"].map((s) => <option key={s} value={s}>{s}</option>)}</select></Field>
          <Field label="Payment"><select value={filters.payment} onChange={set("payment")} className={inputClass}><option value="all">All</option>{Object.entries(PAY_TEXT).filter(([k]) => !["success", "failed"].includes(k)).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
          <div className="flex items-end"><Button variant="outline" onClick={exportCsv} disabled={!bookings.length}>Export CSV</Button></div>
          <Field label="Booked from"><input type="date" value={filters.from} onChange={set("from")} className={inputClass} /></Field>
          <Field label="Booked to"><input type="date" value={filters.to} onChange={set("to")} className={inputClass} /></Field>
        </div>
      </Panel>

      {error && <Alert type="error">{error}</Alert>}
      <Panel title={`${bookings.length} ${bookings.length === 1 ? "booking" : "bookings"}`}>
        {loading ? <Loading /> : bookings.length === 0 ? <Empty>No bookings match these filters.</Empty> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[44rem] text-left text-sm">
              <thead><tr className="border-b border-gray-200 text-xs uppercase tracking-wider text-gray-500">{["Reference", "Booking", "Customer", "When", "Status", "Payment", "Total"].map((h) => <th key={h} scope="col" className="px-3 py-2 font-semibold">{h}</th>)}</tr></thead>
              <tbody>
                {bookings.map((b) => (
                  <tr key={b.reference} className="border-b border-gray-100 hover:bg-sand/60">
                    <td className="px-3 py-2.5"><button type="button" onClick={() => setParams({ open: b.reference })} className="font-semibold text-brand hover:underline">{b.reference}</button></td>
                    <td className="px-3 py-2.5">{b.title}<span className="block text-xs text-gray-500">{UNIT_LABEL[b.unit]}</span></td>
                    <td className="px-3 py-2.5">{b.customer.name}</td>
                    <td className="px-3 py-2.5 whitespace-nowrap">{when(b)}</td>
                    <td className="px-3 py-2.5"><Pill tone={STATUS_TONE[b.status]}>{b.status}</Pill></td>
                    <td className="px-3 py-2.5"><Pill tone={PAY_TONE[b.paymentStatus]}>{PAY_TEXT[b.paymentStatus]}</Pill></td>
                    <td className="px-3 py-2.5 whitespace-nowrap">{b.total ? formatPrice(b.total) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Modal open={creating} onClose={() => setCreating(false)} title={`New ${fixedUnit ? UNIT_LABEL[fixedUnit].toLowerCase() : ""} booking`} wide>
        {creating && <NewBooking unit={fixedUnit} onClose={() => setCreating(false)} onCreated={(b) => { setCreating(false); setNotice(`Booking ${b.reference} was created.`); reload(); }} />}
      </Modal>
      <Modal open={Boolean(open)} onClose={() => setParams({})} title={`Booking ${open ?? ""}`} wide>
        {open && <Detail reference={open} onClose={() => setParams({})} onChanged={reload} />}
      </Modal>
    </div>
  );
}

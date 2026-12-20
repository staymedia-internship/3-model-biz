import { useState } from "react";
import Alert from "../../components/Alert";
import Button from "../../components/Button";
import { adminApi } from "../../services/adminApi";
import { formatPrice, nightsBetween } from "../../utils/format";
import { SEATING_OPTIONS, TIME_SLOTS } from "../restaurant/data/content";
import { Field, Loading } from "./ui";
import { UNIT_LABEL, inputClass, useLoad } from "./helpers";

// Staff create a booking for a customer who phoned or walked in. Same rules as the public forms (availability, capacity).
export default function NewBooking({ unit: fixedUnit, onClose, onCreated }) {
  const lists = useLoad(
    () => Promise.all([adminApi.customers({}), adminApi.list("rooms"), adminApi.list("events"), adminApi.list("clubTables")]).then(([c, r, e, t]) => ({ customers: c.customers, rooms: r.items.filter((x) => !x.hidden), events: e.items.filter((x) => x.active !== false), tables: t.items })),
    [],
  );
  const [v, setV] = useState({ unit: fixedUnit ?? "restaurant", mode: "existing", customerId: "", name: "", email: "", phone: "", guests: 2, status: "confirmed", amountReceived: "", method: "cash", seating: "any", time: "19:00", requests: "" });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (key) => (e) => setV((s) => ({ ...s, [key]: e.target.value }));

  if (lists.loading) return <Loading />;
  if (lists.error) return <Alert type="error">{lists.error}</Alert>;
  const { customers, rooms, events, tables } = lists.data;

  const room = rooms.find((r) => r.id === v.roomId);
  const event = events.find((x) => String(x.id) === String(v.eventId));
  const table = tables.find((t) => t.id === v.tableType);
  let total = 0;
  if (v.unit === "hotel" && room && v.checkIn && v.checkOut && nightsBetween(v.checkIn, v.checkOut) > 0) total = room.pricePerNight * nightsBetween(v.checkIn, v.checkOut);
  if (v.unit === "club" && table && event) total = table.minSpend > 0 ? table.minSpend : event.entryFee * Number(v.guests || 0);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    setErrors({});
    try {
      const body = { ...v, customerId: v.mode === "existing" ? v.customerId : undefined };
      if (v.mode === "existing" && v.customerId === "") {
        setErrors({ customerId: "Choose a customer." });
        setMessage("Please fix the highlighted fields.");
        return;
      }
      const { booking } = await adminApi.createBooking(body);
      onCreated(booking);
    } catch (err) {
      setErrors(err.fieldErrors ?? {});
      setMessage(err.message ?? "Could not create the booking.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4 text-sm">
      {message && <Alert type="error">{message}</Alert>}
      {!fixedUnit && (
        <Field label="Business" error={errors.unit}>
          <select value={v.unit} onChange={set("unit")} className={inputClass}>{Object.entries(UNIT_LABEL).map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select>
        </Field>
      )}

      <fieldset className="rounded-xl border border-gray-200 p-4">
        <legend className="px-1 font-semibold">Customer</legend>
        <div className="mb-3 flex gap-4">
          <label className="flex items-center gap-2"><input type="radio" name="mode" checked={v.mode === "existing"} onChange={() => setV((s) => ({ ...s, mode: "existing" }))} className="accent-brand" /> Existing customer</label>
          <label className="flex items-center gap-2"><input type="radio" name="mode" checked={v.mode === "new"} onChange={() => setV((s) => ({ ...s, mode: "new" }))} className="accent-brand" /> New customer</label>
        </div>
        {v.mode === "existing" ? (
          <Field label="Choose customer" error={errors.customerId}>
            <select name="customerId" value={v.customerId} onChange={set("customerId")} className={inputClass}>
              <option value="">Choose…</option>
              {customers.filter((c) => c.active).map((c) => <option key={c.id} value={c.id}>{c.name} ({c.email})</option>)}
            </select>
          </Field>
        ) : (
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Name" error={errors.name}><input name="name" value={v.name} onChange={set("name")} className={inputClass} /></Field>
            <Field label="Email" error={errors.email}><input name="email" type="email" value={v.email} onChange={set("email")} className={inputClass} /></Field>
            <Field label="Phone" error={errors.phone}><input name="phone" value={v.phone} onChange={set("phone")} className={inputClass} /></Field>
          </div>
        )}
      </fieldset>

      <div className="grid gap-3 sm:grid-cols-2">
        {v.unit === "restaurant" && (
          <>
            <Field label="Date" error={errors.date}><input name="date" type="date" value={v.date ?? ""} onChange={set("date")} className={inputClass} /></Field>
            <Field label="Time" error={errors.time}><select name="time" value={v.time} onChange={set("time")} className={inputClass}>{TIME_SLOTS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}</select></Field>
            <Field label="Seating"><select name="seating" value={v.seating} onChange={set("seating")} className={inputClass}>{SEATING_OPTIONS.map((o) => <option key={o.value} value={o.label}>{o.label}</option>)}</select></Field>
          </>
        )}
        {v.unit === "hotel" && (
          <>
            <Field label="Room" error={errors.roomId} className="sm:col-span-2"><select name="roomId" value={v.roomId ?? ""} onChange={set("roomId")} className={inputClass}><option value="">Choose…</option>{rooms.map((r) => <option key={r.id} value={r.id}>{r.name} ({formatPrice(r.pricePerNight)}/night)</option>)}</select></Field>
            <Field label="Check-in" error={errors.checkIn}><input name="checkIn" type="date" value={v.checkIn ?? ""} onChange={set("checkIn")} className={inputClass} /></Field>
            <Field label="Check-out" error={errors.checkOut}><input name="checkOut" type="date" value={v.checkOut ?? ""} onChange={set("checkOut")} className={inputClass} /></Field>
          </>
        )}
        {v.unit === "club" && (
          <>
            <Field label="Event" error={errors.eventId}><select name="eventId" value={v.eventId ?? ""} onChange={set("eventId")} className={inputClass}><option value="">Choose…</option>{events.map((x) => <option key={x.id} value={x.id}>{x.title} ({x.date})</option>)}</select></Field>
            <Field label="Table option" error={errors.tableType}><select name="tableType" value={v.tableType ?? ""} onChange={set("tableType")} className={inputClass}><option value="">Choose…</option>{tables.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}</select></Field>
          </>
        )}
        <Field label="Guests" error={errors.guests}><input name="guests" type="number" min="1" value={v.guests} onChange={set("guests")} className={inputClass} /></Field>
        <Field label="Booking status"><select name="status" value={v.status} onChange={set("status")} className={inputClass}><option value="confirmed">Confirmed</option><option value="pending">Pending</option></select></Field>
      </div>

      <Field label="Special requests"><textarea rows={2} value={v.requests} onChange={set("requests")} className={inputClass} /></Field>

      {v.unit !== "restaurant" && (
        <div className="rounded-xl bg-sand p-4">
          <p className="font-semibold">Total: {formatPrice(total)}</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <Field label="Payment received now (₦, optional)" error={errors.amountReceived}><input name="amountReceived" type="number" min="0" value={v.amountReceived} onChange={set("amountReceived")} className={inputClass} /></Field>
            <Field label="Method"><select value={v.method} onChange={set("method")} className={inputClass}><option value="cash">Cash</option><option value="bank transfer">Bank transfer</option><option value="pos">POS</option></select></Field>
          </div>
        </div>
      )}

      <div className="flex justify-end gap-3 pt-1">
        <Button variant="outline" fullWidth={false} onClick={onClose}>Cancel</Button>
        <Button type="submit" fullWidth={false} loading={busy}>Create booking</Button>
      </div>
    </form>
  );
}

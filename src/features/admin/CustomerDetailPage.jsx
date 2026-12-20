import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Alert from "../../components/Alert";
import Button from "../../components/Button";
import { adminApi } from "../../services/adminApi";
import { formatPrice, prettyDate } from "../../utils/format";
import { DetailHeader, Facts, Field, Loading, Modal, Panel, Pill } from "./ui";
import { PAY_TEXT, PAY_TONE, STATUS_TONE, UNIT_LABEL, inputClass, useLoad } from "./helpers";

// One customer: profile, edit, bookings, payments, deactivate or delete.
export default function CustomerDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, loading, error, reload } = useLoad(async () => {
    const detail = await adminApi.customer(id);
    const payments = await adminApi.payments({ q: detail.customer.email });
    return { ...detail, payments: payments.payments };
  }, [id]);
  const [form, setForm] = useState(null);
  const [msg, setMsg] = useState({ type: "", text: "" });
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (loading) return <Loading />;
  if (error) return <div className="space-y-4"><Alert type="error">{error}</Alert><Link to="/admin/customers" className="font-semibold text-brand underline">Back to customers</Link></div>;
  const { customer: c, bookings, payments } = data;
  const values = form ?? { name: c.name, phone: c.phone };
  const spent = bookings.reduce((sum, b) => sum + b.amountPaid, 0);

  const save = async (patch, text) => {
    setBusy(true);
    try {
      await adminApi.updateCustomer(c.id, patch);
      setMsg({ type: "success", text });
      setForm(null);
      reload();
    } catch (e) {
      setMsg({ type: "error", text: e.message });
    } finally {
      setBusy(false);
    }
  };
  const remove = async () => {
    try {
      await adminApi.deleteCustomer(c.id);
      navigate("/admin/customers");
    } catch (e) {
      setConfirmDelete(false);
      setMsg({ type: "error", text: e.message });
    }
  };

  return (
    <div className="space-y-6">
      <DetailHeader back="Customers" backTo="/admin/customers" kicker="Customer" title={c.name}>
        <Pill tone={c.active ? "green" : "red"}>{c.active ? "Active" : "Deactivated"}</Pill>
      </DetailHeader>
      {msg.text && <Alert type={msg.type}>{msg.text}</Alert>}

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Profile">
          <Facts rows={[["Email", c.email], ["Joined", prettyDate(c.createdAt.slice(0, 10))], ["Bookings", bookings.length], ["Total paid", formatPrice(spent)]]} />
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <Field label="Name"><input name="name" value={values.name} onChange={(e) => setForm({ ...values, name: e.target.value })} className={inputClass} /></Field>
            <Field label="Phone"><input name="phone" value={values.phone} onChange={(e) => setForm({ ...values, phone: e.target.value })} className={inputClass} /></Field>
          </div>
          <div className="mt-4"><Button fullWidth={false} loading={busy} disabled={form === null} onClick={() => save(values, "Profile saved.")}>Save profile</Button></div>
        </Panel>
        <Panel title="Account">
          <p className="text-sm text-gray-600">{c.active ? "Deactivating stops this customer logging in. Their bookings and records are kept." : "This account is deactivated and cannot log in."}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button variant="outline" fullWidth={false} loading={busy} onClick={() => save({ active: !c.active }, c.active ? "Account deactivated. They can no longer log in." : "Account re-activated.")}>{c.active ? "Deactivate account" : "Re-activate account"}</Button>
            <Button variant="outline" fullWidth={false} onClick={() => setConfirmDelete(true)}>Delete customer</Button>
          </div>
          <p className="mt-3 text-xs text-gray-500">A customer who has bookings can't be deleted. Deactivate them instead so the booking and payment records stay correct.</p>
        </Panel>
      </div>

      <Panel title={`Booking history (${bookings.length})`} action={<Link to="/admin/bookings" className="text-sm font-semibold text-brand hover:underline">All bookings</Link>}>
        {bookings.length === 0 ? <p className="text-sm text-gray-500">No bookings yet.</p> : (
          <ul className="divide-y divide-gray-100 text-sm">
            {bookings.map((b) => (
              <li key={b.reference} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <span><Link to={`/admin/bookings?open=${b.reference}`} className="font-semibold text-brand hover:underline">{b.reference}</Link> · {b.title} <span className="text-gray-500">({UNIT_LABEL[b.unit]}, {prettyDate(b.startDate)})</span></span>
                <span className="flex gap-2"><Pill tone={STATUS_TONE[b.status]}>{b.status}</Pill><Pill tone={PAY_TONE[b.paymentStatus]}>{PAY_TEXT[b.paymentStatus]}</Pill></span>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel title={`Payments (${payments.length})`}>
        {payments.length === 0 ? <p className="text-sm text-gray-500">No payments yet.</p> : (
          <ul className="divide-y divide-gray-100 text-sm">
            {payments.map((p) => <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5"><span><span className="font-mono text-xs">{p.reference}</span> · {p.bookingRef} · {p.method} · {prettyDate(p.createdAt.slice(0, 10))}</span><span className="font-semibold">{formatPrice(p.amount)} <Pill tone={PAY_TONE[p.status]}>{PAY_TEXT[p.status]}</Pill></span></li>)}
          </ul>
        )}
      </Panel>

      <Modal open={confirmDelete} onClose={() => setConfirmDelete(false)} title="Delete this customer?">
        <p className="text-sm text-gray-600">{c.name}'s record will be removed. This cannot be undone.</p>
        <div className="mt-5 flex justify-end gap-3"><Button variant="outline" fullWidth={false} onClick={() => setConfirmDelete(false)}>Keep</Button><Button fullWidth={false} onClick={remove} className="!from-red-600 !to-red-700">Delete</Button></div>
      </Modal>
    </div>
  );
}

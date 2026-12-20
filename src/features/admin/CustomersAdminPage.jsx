import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Alert from "../../components/Alert";
import Button from "../../components/Button";
import { adminApi } from "../../services/adminApi";
import { formatPrice, prettyDate } from "../../utils/format";
import { Empty, Field, Loading, Modal, Panel, Pill } from "./ui";
import { inputClass, useLoad } from "./helpers";

function AddCustomer({ onClose, onCreated }) {
  const [v, setV] = useState({ name: "", email: "", phone: "" });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    setMessage("");
    try {
      const { customer } = await adminApi.createCustomer(v);
      onCreated(customer);
    } catch (err) {
      setErrors(err.fieldErrors ?? {});
      setMessage(err.message ?? "Could not add the customer.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      {message && <Alert type="error">{message}</Alert>}
      <Field label="Full name" error={errors.name}><input name="name" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} className={inputClass} /></Field>
      <Field label="Email" error={errors.email}><input name="email" type="email" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} className={inputClass} /></Field>
      <Field label="Phone" error={errors.phone}><input name="phone" value={v.phone} onChange={(e) => setV({ ...v, phone: e.target.value })} className={inputClass} /></Field>
      <p className="text-xs text-gray-500">The customer can set their own password with "Forgot password" on the login page.</p>
      <div className="flex justify-end gap-3"><Button variant="outline" fullWidth={false} onClick={onClose}>Cancel</Button><Button type="submit" fullWidth={false} loading={busy}>Add customer</Button></div>
    </form>
  );
}

export default function CustomersAdminPage() {
  const [q, setQ] = useState("");
  const [adding, setAdding] = useState(false);
  const navigate = useNavigate();
  const { data, loading, error } = useLoad(() => adminApi.customers({ q }), [q]);
  const customers = data?.customers ?? [];
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-heading text-2xl font-bold text-ink">Customers</h1>
        <Button fullWidth={false} onClick={() => setAdding(true)}>+ Add customer</Button>
      </div>
      <Panel>
        <Field label="Search customers"><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, email or phone…" className={`${inputClass} max-w-md`} /></Field>
      </Panel>
      {error && <Alert type="error">{error}</Alert>}
      <Panel title={`${customers.length} customers`}>
        {loading ? <Loading /> : customers.length === 0 ? <Empty>No customers found.</Empty> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[40rem] text-left text-sm">
              <thead><tr className="border-b border-gray-200 text-xs uppercase tracking-wider text-gray-500">{["Name", "Email", "Phone", "Joined", "Bookings", "Paid", "Status"].map((h) => <th key={h} scope="col" className="px-3 py-2 font-semibold">{h}</th>)}</tr></thead>
              <tbody>
                {customers.map((c) => (
                  <tr key={c.id} className="border-b border-gray-100 hover:bg-sand/60">
                    <td className="px-3 py-2.5"><Link to={`/admin/customers/${c.id}`} className="font-semibold text-brand hover:underline">{c.name}</Link></td>
                    <td className="px-3 py-2.5">{c.email}</td>
                    <td className="px-3 py-2.5">{c.phone}</td>
                    <td className="px-3 py-2.5 whitespace-nowrap">{prettyDate(c.createdAt.slice(0, 10))}</td>
                    <td className="px-3 py-2.5">{c.bookingCount}</td>
                    <td className="px-3 py-2.5">{formatPrice(c.totalSpent)}</td>
                    <td className="px-3 py-2.5"><Pill tone={c.active ? "green" : "red"}>{c.active ? "Active" : "Off"}</Pill></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
      <Modal open={adding} onClose={() => setAdding(false)} title="Add customer">
        {adding && <AddCustomer onClose={() => setAdding(false)} onCreated={(c) => navigate(`/admin/customers/${c.id}`)} />}
      </Modal>
    </div>
  );
}

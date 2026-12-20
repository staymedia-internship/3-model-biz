import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Alert from "../../components/Alert";
import Button from "../../components/Button";
import FoodImage from "../../components/FoodImage";
import { adminApi } from "../../services/adminApi";
import { formatPrice, prettyDate } from "../../utils/format";
import EditModal from "./EditModal";
import { DetailHeader, Facts, Loading, Modal, Panel, Pill } from "./ui";
import { PAY_TEXT, PAY_TONE, STATUS_TONE, useLoad } from "./helpers";

// One club event: details and every reservation made for it.
export default function EventDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, loading, error, reload } = useLoad(() => Promise.all([adminApi.get("events", id), adminApi.bookings({ unit: "club" })]), [id]);
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [msg, setMsg] = useState({ type: "", text: "" });

  if (loading) return <Loading />;
  if (error) return <div className="space-y-4"><Alert type="error">{error}</Alert><Link to="/admin/content/events" className="font-semibold text-brand underline">Back to events</Link></div>;
  const event = data[0].item;
  const reservations = data[1].bookings.filter((b) => String(b.eventId) === String(event.id) || b.title === event.title);
  const live = reservations.filter((b) => b.status !== "cancelled");
  const guests = live.reduce((sum, b) => sum + b.guests, 0);
  const received = live.reduce((sum, b) => sum + b.amountPaid, 0);

  const remove = async () => {
    if (live.some((b) => ["pending", "confirmed"].includes(b.status))) {
      setConfirmDelete(false);
      return setMsg({ type: "error", text: "This event has active reservations. Cancel them first, or hide the event instead." });
    }
    await adminApi.remove("events", event.id);
    navigate("/admin/content/events");
  };

  return (
    <div className="space-y-6">
      <DetailHeader back="Events" backTo="/admin/content/events" kicker={`Club · ${event.type}`} title={event.title}>
        <Button fullWidth={false} onClick={() => setEditing(true)}>Edit</Button>
        <Button variant="outline" fullWidth={false} onClick={async () => { await adminApi.save("events", { ...event, active: event.active === false }); setMsg({ type: "success", text: event.active === false ? "The event is now on the website." : "The event is now hidden from the website." }); reload(); }}>{event.active === false ? "Show on website" : "Hide from website"}</Button>
        <Button variant="outline" fullWidth={false} onClick={() => setConfirmDelete(true)}>Delete</Button>
      </DetailHeader>
      {msg.text && <Alert type={msg.type}>{msg.text}</Alert>}

      <div className="grid gap-6 lg:grid-cols-[18rem_1fr]">
        <Panel><div className="aspect-[4/5] overflow-hidden rounded-xl bg-sand">{event.image && <FoodImage src={event.image} alt={event.title} className="h-full w-full object-cover" />}</div><div className="mt-3"><Pill tone={event.active === false ? "red" : "green"}>{event.active === false ? "Hidden" : "On website"}</Pill></div></Panel>
        <Panel title="Details">
          <Facts rows={[["Date", prettyDate(event.date)], ["Time", event.time], ["Type", event.type], ["Line-up / host", event.lineup], ["Entry fee", event.entryFee ? formatPrice(event.entryFee) : "Free"]]} />
          {event.description && <p className="mt-4 text-sm text-gray-700">{event.description}</p>}
          <div className="mt-5 grid grid-cols-3 gap-3 text-center">
            {[["Reservations", live.length], ["Guests", guests], ["Money received", formatPrice(received)]].map(([label, value]) => <div key={label} className="rounded-xl bg-sand p-3"><p className="font-heading text-xl font-bold">{value}</p><p className="text-xs text-gray-500">{label}</p></div>)}
          </div>
        </Panel>
      </div>

      <Panel title={`Reservations (${reservations.length})`} action={<Link to="/admin/club-bookings" className="text-sm font-semibold text-brand hover:underline">All club reservations</Link>}>
        {reservations.length === 0 ? <p className="text-sm text-gray-500">No reservations for this event yet.</p> : (
          <ul className="divide-y divide-gray-100 text-sm">
            {reservations.map((b) => (
              <li key={b.reference} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <span><Link to={`/admin/bookings?open=${b.reference}`} className="font-semibold text-brand hover:underline">{b.reference}</Link> · {b.customer.name} · {b.guests} guests<span className="block text-xs text-gray-500">{b.details.map(([, v]) => v).join(" · ")}</span></span>
                <span className="flex gap-2"><Pill tone={STATUS_TONE[b.status]}>{b.status}</Pill><Pill tone={PAY_TONE[b.paymentStatus]}>{PAY_TEXT[b.paymentStatus]}</Pill></span>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <EditModal collection="events" record={event} open={editing} title="Edit event" onClose={() => setEditing(false)} onSaved={() => { setEditing(false); setMsg({ type: "success", text: "The event was saved." }); reload(); }} />
      <Modal open={confirmDelete} onClose={() => setConfirmDelete(false)} title="Delete this event?">
        <p className="text-sm text-gray-600">This removes the event from the website. This cannot be undone.</p>
        <div className="mt-5 flex justify-end gap-3"><Button variant="outline" fullWidth={false} onClick={() => setConfirmDelete(false)}>Keep it</Button><Button fullWidth={false} onClick={remove} className="!from-red-600 !to-red-700">Delete</Button></div>
      </Modal>
    </div>
  );
}

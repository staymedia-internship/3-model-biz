import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Alert from "../../components/Alert";
import Button from "../../components/Button";
import FoodImage from "../../components/FoodImage";
import { adminApi } from "../../services/adminApi";
import { formatPrice, prettyDate, todayString } from "../../utils/format";
import { AMENITY_LABELS } from "../hotel/data/rooms";
import EditModal from "./EditModal";
import { DetailHeader, Facts, Loading, Modal, Panel, Pill } from "./ui";
import { PAY_TEXT, PAY_TONE, STATUS_TONE, useLoad } from "./helpers";

// One room category: details, pictures, blocked dates and every booking for it.
export default function RoomDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, loading, error, reload } = useLoad(() => Promise.all([adminApi.get("rooms", id), adminApi.list("roomBlocks"), adminApi.bookings({ roomId: id })]), [id]);
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [msg, setMsg] = useState({ type: "", text: "" });

  if (loading) return <Loading />;
  if (error) return <div className="space-y-4"><Alert type="error">{error}</Alert><Link to="/admin/content/rooms" className="font-semibold text-brand underline">Back to rooms</Link></div>;
  const room = data[0].item;
  const blocks = data[1].items.filter((b) => b.roomId === room.id);
  const bookings = data[2].bookings;
  const today = todayString();
  const active = bookings.filter((b) => ["pending", "confirmed"].includes(b.status) && (b.endDate ?? b.startDate) >= today);

  const remove = async () => {
    if (active.length > 0) {
      setConfirmDelete(false);
      return setMsg({ type: "error", text: `${active.length} upcoming booking(s) use this room. Cancel or move them first, or hide the room instead.` });
    }
    try {
      await adminApi.remove("rooms", room.id);
      navigate("/admin/content/rooms");
    } catch (e) {
      setMsg({ type: "error", text: e.message });
    }
  };

  return (
    <div className="space-y-6">
      <DetailHeader back="Rooms" backTo="/admin/content/rooms" kicker="Hotel room" title={room.name}>
        <Button fullWidth={false} onClick={() => setEditing(true)}>Edit</Button>
        <Button variant="outline" fullWidth={false} onClick={async () => { await adminApi.save("rooms", { ...room, hidden: !room.hidden }); setMsg({ type: "success", text: room.hidden ? "The room is now visible on the website." : "The room is now hidden from the website." }); reload(); }}>{room.hidden ? "Show on website" : "Hide from website"}</Button>
        <Button variant="outline" fullWidth={false} onClick={() => setConfirmDelete(true)}>Delete</Button>
      </DetailHeader>
      {msg.text && <Alert type={msg.type}>{msg.text}</Alert>}

      <Panel>
        <div className="mb-4 flex flex-wrap gap-2"><Pill tone={room.hidden ? "red" : "green"}>{room.hidden ? "Hidden" : "Visible"}</Pill>{room.badge && <Pill tone="blue">{room.badge}</Pill>}</div>
        <Facts rows={[["Price per night", formatPrice(room.pricePerNight)], ["Rooms of this type", room.roomsTotal], ["Max guests", room.maxGuests], ["Size", room.sizeSqm ? `${room.sizeSqm} m²` : ""], ["Bed", room.bed]]} />
        <p className="mt-4 text-sm text-gray-700">{room.description}</p>
        {room.longDescription && <p className="mt-2 text-sm text-gray-600">{room.longDescription}</p>}
        <div className="mt-4 flex flex-wrap gap-1.5">{(room.amenities ?? []).map((a) => <Pill key={a}>{AMENITY_LABELS[a] ?? a}</Pill>)}</div>
        {room.images?.length > 0 && <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">{room.images.map((src, i) => <FoodImage key={i} src={src} alt={`${room.name} ${i + 1}`} className="aspect-[4/3] w-full rounded-lg object-cover" />)}</div>}
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Blocked dates" action={<Link to="/admin/content/availability" className="text-sm font-semibold text-brand hover:underline">Manage</Link>}>
          {blocks.length === 0 ? <p className="text-sm text-gray-500">No blocked dates.</p> : <ul className="divide-y divide-gray-100 text-sm">{blocks.map((b) => <li key={b.id} className="py-2">{prettyDate(b.startDate)} → {prettyDate(b.endDate)}<span className="block text-xs text-gray-500">{b.reason}</span></li>)}</ul>}
        </Panel>
        <Panel title={`Bookings (${bookings.length})`}>
          {bookings.length === 0 ? <p className="text-sm text-gray-500">No bookings for this room yet.</p> : (
            <ul className="divide-y divide-gray-100 text-sm">
              {bookings.map((b) => (
                <li key={b.reference} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <span><Link to={`/admin/bookings?open=${b.reference}`} className="font-semibold text-brand hover:underline">{b.reference}</Link> · {b.customer.name}<span className="block text-xs text-gray-500">{prettyDate(b.startDate)} → {prettyDate(b.endDate)}</span></span>
                  <span className="flex gap-2"><Pill tone={STATUS_TONE[b.status]}>{b.status}</Pill><Pill tone={PAY_TONE[b.paymentStatus]}>{PAY_TEXT[b.paymentStatus]}</Pill></span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <EditModal collection="rooms" record={room} open={editing} title="Edit room" onClose={() => setEditing(false)} onSaved={() => { setEditing(false); setMsg({ type: "success", text: "The room was saved." }); reload(); }} />
      <Modal open={confirmDelete} onClose={() => setConfirmDelete(false)} title="Delete this room?">
        <p className="text-sm text-gray-600">This removes the room category from the website. Past bookings keep their records. This cannot be undone.</p>
        <div className="mt-5 flex justify-end gap-3"><Button variant="outline" fullWidth={false} onClick={() => setConfirmDelete(false)}>Keep it</Button><Button fullWidth={false} onClick={remove} className="!from-red-600 !to-red-700">Delete</Button></div>
      </Modal>
    </div>
  );
}

import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Alert from "../../components/Alert";
import Button from "../../components/Button";
import FoodImage from "../../components/FoodImage";
import { adminApi } from "../../services/adminApi";
import { formatPrice } from "../../utils/format";
import EditModal from "./EditModal";
import { DetailHeader, Facts, Loading, Modal, Panel, Pill } from "./ui";
import { useLoad } from "./helpers";

// One dish: everything about it in one place, with edit / hide / delete.
export default function MenuItemDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, loading, error, reload } = useLoad(() => Promise.all([adminApi.get("menuItems", id), adminApi.list("menuCategories")]), [id]);
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [msg, setMsg] = useState({ type: "", text: "" });

  if (loading) return <Loading />;
  if (error) return <div className="space-y-4"><Alert type="error">{error}</Alert><Link to="/admin/content/menu" className="font-semibold text-brand underline">Back to menu items</Link></div>;
  const item = data[0].item;
  const category = data[1].items.find((c) => c.id === item.category);

  const patch = async (change, text) => {
    try {
      await adminApi.save("menuItems", { ...item, ...change });
      setMsg({ type: "success", text });
      reload();
    } catch (e) {
      setMsg({ type: "error", text: e.message });
    }
  };
  const remove = async () => {
    try {
      await adminApi.remove("menuItems", item.id);
      navigate("/admin/content/menu");
    } catch (e) {
      setMsg({ type: "error", text: e.message });
      setConfirmDelete(false);
    }
  };

  return (
    <div className="space-y-6">
      <DetailHeader back="Menu items" backTo="/admin/content/menu" kicker={category?.name ?? "Menu item"} title={item.name}>
        <Button fullWidth={false} onClick={() => setEditing(true)}>Edit</Button>
        <Button variant="outline" fullWidth={false} onClick={() => patch({ hidden: !item.hidden }, item.hidden ? "The dish is now visible on the website." : "The dish is now hidden from the website.")}>{item.hidden ? "Show on website" : "Hide from website"}</Button>
        <Button variant="outline" fullWidth={false} onClick={() => patch({ available: item.available === false }, item.available === false ? "Marked available." : "Marked as sold out.")}>{item.available === false ? "Mark available" : "Mark sold out"}</Button>
        <Button variant="outline" fullWidth={false} onClick={() => setConfirmDelete(true)}>Delete</Button>
      </DetailHeader>
      {msg.text && <Alert type={msg.type}>{msg.text}</Alert>}

      <div className="grid gap-6 lg:grid-cols-[18rem_1fr]">
        <Panel>
          <div className="aspect-[4/3] overflow-hidden rounded-xl bg-sand">{item.image && <FoodImage src={item.image} alt={item.name} className="h-full w-full object-cover" />}</div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Pill tone={item.hidden ? "red" : "green"}>{item.hidden ? "Hidden" : "Visible"}</Pill>
            <Pill tone={item.available === false ? "amber" : "green"}>{item.available === false ? "Sold out" : "Available"}</Pill>
            {item.badge && <Pill tone="blue">{item.badge}</Pill>}
          </div>
        </Panel>
        <Panel title="Details">
          <Facts rows={[["Price", `${item.priceFrom ? "From " : ""}${formatPrice(item.price)}`], ["Old price", item.oldPrice ? formatPrice(item.oldPrice) : ""], ["Category", category?.name], ["Spice level", item.spiceLevel], ["Calories", item.calories], ["Preparation time", item.prepTime]]} />
          <p className="mt-4 text-sm text-gray-700">{item.description}</p>
          {item.longDescription && <p className="mt-3 text-sm text-gray-600">{item.longDescription}</p>}
          {["ingredients", "allergens", "tags"].map((key) => item[key]?.length > 0 && (
            <div key={key} className="mt-4"><p className="text-xs font-semibold capitalize text-gray-500">{key}</p><div className="mt-1 flex flex-wrap gap-1.5">{item[key].map((t) => <Pill key={t}>{t}</Pill>)}</div></div>
          ))}
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Sizes">
          {item.sizes?.length ? <ul className="divide-y divide-gray-100 text-sm">{item.sizes.map((s) => <li key={s.id} className="flex justify-between py-2"><span>{s.label}{s.serves ? ` · serves ${s.serves}` : ""}</span><span className="font-semibold">{formatPrice(s.price)}</span></li>)}</ul> : <p className="text-sm text-gray-500">One size only.</p>}
        </Panel>
        <Panel title="Extras">
          {item.extras?.length ? <ul className="divide-y divide-gray-100 text-sm">{item.extras.map((x) => <li key={x.id} className="flex justify-between py-2"><span>{x.name}</span><span className="font-semibold">+ {formatPrice(x.price)}</span></li>)}</ul> : <p className="text-sm text-gray-500">No extras.</p>}
        </Panel>
      </div>

      <EditModal collection="menuItems" record={item} open={editing} title="Edit dish" onClose={() => setEditing(false)} onSaved={() => { setEditing(false); setMsg({ type: "success", text: "The dish was saved." }); reload(); }} />
      <Modal open={confirmDelete} onClose={() => setConfirmDelete(false)} title="Delete this dish?">
        <p className="text-sm text-gray-600">This removes it from the website. This cannot be undone. To keep it but stop showing it, use Hide instead.</p>
        <div className="mt-5 flex justify-end gap-3"><Button variant="outline" fullWidth={false} onClick={() => setConfirmDelete(false)}>Keep it</Button><Button fullWidth={false} onClick={remove} className="!from-red-600 !to-red-700">Delete</Button></div>
      </Modal>
    </div>
  );
}

import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { FaPlus, FaPenToSquare, FaTrash } from "react-icons/fa6";
import Alert from "../../components/Alert";
import Button from "../../components/Button";
import FoodImage from "../../components/FoodImage";
import { adminApi } from "../../services/adminApi";
import { Empty, Field, ImageField, Loading, Modal, Panel } from "./ui";
import { inputClass, useLoad, useLookups } from "./helpers";
import { AMENITIES, slug } from "./resources";

// ---- one input, chosen by the field's `type` ----
function FieldInput({ field, value, onChange, error, options }) {
  const common = { id: `f-${field.key}`, className: inputClass, "aria-invalid": Boolean(error) };
  let control;
  switch (field.type) {
    case "textarea":
      control = <textarea {...common} rows={field.rows ?? 3} value={value ?? ""} onChange={(e) => onChange(e.target.value)} />;
      break;
    case "number":
      control = <input {...common} type="number" min={field.min} max={field.max} value={value ?? ""} onChange={(e) => onChange(e.target.value === "" ? "" : Number(e.target.value))} />;
      break;
    case "date":
      control = <input {...common} type="date" value={value ?? ""} onChange={(e) => onChange(e.target.value)} />;
      break;
    case "select":
      control = (
        <select {...common} value={value ?? ""} onChange={(e) => onChange(e.target.value)}>
          {!field.required && <option value="">None</option>}
          {field.required && <option value="" disabled>Choose…</option>}
          {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      );
      break;
    case "tags":
      control = <input {...common} type="text" value={(value ?? []).join(", ")} onChange={(e) => onChange(e.target.value.split(",").map((t) => t.trimStart()))} onBlur={(e) => onChange(e.target.value.split(",").map((t) => t.trim()).filter(Boolean))} />;
      break;
    default:
      control = <input {...common} type="text" value={value ?? ""} onChange={(e) => onChange(e.target.value)} />;
  }
  return <Field label={field.label} error={error} hint={field.hint}>{control}</Field>;
}

function RowsEditor({ field, value = [], onChange }) {
  const update = (index, key, v) => onChange(value.map((row, i) => (i === index ? { ...row, [key]: v } : row)));
  return (
    <fieldset className="text-sm">
      <legend className="mb-1 font-semibold text-gray-700">{field.label}</legend>
      <div className="space-y-2">
        {value.map((row, index) => (
          <div key={index} className="flex flex-wrap items-center gap-2 rounded-lg bg-sand p-2">
            {field.cols.map(([key, label, type]) => (
              <input
                key={key}
                type={type === "number" ? "number" : "text"}
                aria-label={`${label} ${index + 1}`}
                placeholder={label}
                value={row[key] ?? ""}
                onChange={(e) => update(index, key, type === "number" && e.target.value !== "" ? Number(e.target.value) : e.target.value)}
                className={`${inputClass} min-w-0 flex-1 basis-24`}
              />
            ))}
            <button type="button" onClick={() => onChange(value.filter((_, i) => i !== index))} aria-label={`Remove row ${index + 1}`} className="rounded-lg p-2 text-red-600 hover:bg-red-50">
              <FaTrash aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
      <button type="button" onClick={() => onChange([...value, {}])} className="mt-2 text-xs font-semibold text-brand hover:underline">+ Add a row</button>
    </fieldset>
  );
}

function ImagesEditor({ field, value = [], onChange }) {
  const lastPicture = useRef(null);
  const previousCount = useRef(value.length);

  // When a new picture slot is added, bring it into view instead of leaving it
  // below the fold of the modal's scroll area.
  useEffect(() => {
    if (value.length > previousCount.current) lastPicture.current?.scrollIntoView({ block: "center" });
    previousCount.current = value.length;
  }, [value.length]);

  return (
    <div className="space-y-3">
      <span className="block text-sm font-semibold text-gray-700">{field.label}</span>
      {value.map((url, index) => (
        <div key={index} ref={index === value.length - 1 ? lastPicture : null}>
          <ImageField label={`Picture ${index + 1}`} value={url} onChange={(v) => onChange(v ? value.map((u, i) => (i === index ? v : u)) : value.filter((_, i) => i !== index))} />
        </div>
      ))}
      <button type="button" onClick={() => onChange([...value, ""])} className="text-xs font-semibold text-brand hover:underline">+ Add a picture</button>
    </div>
  );
}

export function Form({ manager, record, options, onSaved, onCancel }) {
  const [values, setValues] = useState(() => ({ ...manager.defaults, ...record }));
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const set = (key) => (value) => setValues((v) => ({ ...v, [key]: value }));

  const submit = async (event) => {
    event.preventDefault();
    const found = {};
    manager.fields.forEach((f) => {
      const v = values[f.key];
      if (f.required && (v === undefined || v === null || v === "")) found[f.key] = "This is required.";
      if (f.type === "number" && v !== "" && v != null && f.min != null && v < f.min) found[f.key] = `Must be at least ${f.min}.`;
      if (f.type === "number" && v !== "" && v != null && f.max != null && v > f.max) found[f.key] = `Must be at most ${f.max}.`;
    });
    Object.assign(found, manager.validate?.(values) ?? {});
    setErrors(found);
    if (Object.keys(found).length) return setMessage("Please fix the highlighted fields.");
    setSaving(true);
    setMessage("");
    try {
      let next = manager.beforeSave ? manager.beforeSave(values) : values;
      if (next.id === undefined && manager.idFrom) next = { ...next, id: slug(next[manager.idFrom]) };
      await adminApi.save(manager.collection, next);
      onSaved();
    } catch (e) {
      setMessage(e.message ?? "Could not save.");
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      {message && <Alert type="error">{message}</Alert>}
      {manager.fields.map((field) => {
        if (field.type === "checkbox") {
          return (
            <label key={field.key} className="flex items-center gap-2 text-sm font-semibold text-gray-700">
              <input type="checkbox" name={field.key} checked={field.key === "hidden" ? Boolean(values.hidden) : values[field.key] !== false} onChange={(e) => set(field.key)(e.target.checked)} className="h-4 w-4 accent-brand" />
              {field.label}
            </label>
          );
        }
        if (field.type === "image") return <ImageField key={field.key} label={field.label} value={values[field.key]} onChange={set(field.key)} />;
        if (field.type === "images") return <ImagesEditor key={field.key} field={field} value={values[field.key]} onChange={set(field.key)} />;
        if (field.type === "rows") return <RowsEditor key={field.key} field={field} value={values[field.key]} onChange={set(field.key)} />;
        if (field.type === "amenities") {
          const chosen = values[field.key] ?? [];
          return (
            <fieldset key={field.key} className="text-sm">
              <legend className="mb-1 font-semibold text-gray-700">{field.label}</legend>
              <div className="grid grid-cols-2 gap-2">
                {AMENITIES.map(([id, label]) => (
                  <label key={id} className="flex items-center gap-2">
                    <input type="checkbox" checked={chosen.includes(id)} onChange={(e) => set(field.key)(e.target.checked ? [...chosen, id] : chosen.filter((x) => x !== id))} className="h-4 w-4 accent-brand" /> {label}
                  </label>
                ))}
              </div>
            </fieldset>
          );
        }
        return <FieldInput key={field.key} field={field} value={values[field.key]} onChange={set(field.key)} error={errors[field.key]} options={options[field.key] ?? field.options ?? []} />;
      })}
      {/* Stay visible while the form scrolls, so Save is never buried under a long picture list. */}
      <div className="sticky bottom-0 -mx-6 -mb-6 flex justify-end gap-3 border-t border-line bg-white px-6 py-4">
        <Button variant="outline" fullWidth={false} onClick={onCancel}>Cancel</Button>
        <Button type="submit" fullWidth={false} loading={saving}>Save</Button>
      </div>
    </form>
  );
}

function Cell({ column, row, lookups }) {
  const [key, , kind] = column;
  const value = row[key];
  if (kind === "image") return <span className="block h-10 w-14 overflow-hidden rounded bg-sand">{value ? <FoodImage src={value} alt="" className="h-full w-full object-cover" /> : null}</span>;
  if (kind === "firstImage") return <span className="block h-10 w-14 overflow-hidden rounded bg-sand">{value?.[0] ? <FoodImage src={value[0]} alt="" className="h-full w-full object-cover" /> : null}</span>;
  if (kind === "roomName") return lookups.rooms?.find((r) => r.id === value)?.name ?? value;
  if (typeof kind === "function") return kind(value, row);
  if (key === "category") return lookups.menuCategories?.find((c) => c.id === value)?.name ?? value;
  return <span className="line-clamp-2">{String(value ?? "")}</span>;
}

// One editable list: search, filter, table, add/edit pop-up, delete with confirmation.
export default function ResourceManager({ manager }) {
  const { collection, columns, itemLabel = "item" } = manager;
  const list = useLoad(() => adminApi.list(collection), [collection]);
  const { lookups, options } = useLookups(manager, ["rooms", "menuCategories"]);
  const [editing, setEditing] = useState(null); // null | "new" | record
  const [toDelete, setToDelete] = useState(null);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("all");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const items = list.data?.items ?? [];
  const shown = items.filter((row) => {
    const text = (manager.searchKeys ?? columns.map((c) => c[0])).map((k) => String(row[k] ?? "")).join(" ").toLowerCase();
    return (!q || text.includes(q.toLowerCase())) && (filter === "all" || row[manager.filter.key] === filter);
  });
  const filterOptions = manager.filter ? (manager.filter.options ?? (lookups[manager.filter.from] ?? []).map((i) => [i.id, i.name])) : [];

  const confirmDelete = async () => {
    try {
      await adminApi.remove(collection, toDelete.id);
      setNotice(`The ${itemLabel} was deleted.`);
      setToDelete(null);
      list.reload();
    } catch (e) {
      setError(e.message ?? "Could not delete.");
      setToDelete(null);
    }
  };

  return (
    <Panel
      title={manager.title}
      action={!manager.noAdd && <Button fullWidth={false} onClick={() => { setNotice(""); setEditing("new"); }} className="!px-4 !py-2"><FaPlus aria-hidden="true" /> Add {itemLabel}</Button>}
    >
      <div className="mb-4 flex flex-wrap gap-3">
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${itemLabel}s…`} aria-label={`Search ${itemLabel}s`} className={`${inputClass} max-w-xs`} />
        {manager.filter && (
          <select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label={`Filter by ${manager.filter.label}`} className={`${inputClass} max-w-[12rem]`}>
            <option value="all">All {manager.filter.label.toLowerCase()}s</option>
            {filterOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        )}
        <span className="self-center text-xs text-gray-500">{shown.length} {shown.length === 1 ? itemLabel : `${itemLabel}s`}</span>
      </div>
      {notice && <div className="mb-3"><Alert type="success">{notice}</Alert></div>}
      {error && <div className="mb-3"><Alert type="error">{error}</Alert></div>}

      {list.loading ? (
        <Loading />
      ) : shown.length === 0 ? (
        <Empty>Nothing here yet.</Empty>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[34rem] text-left text-sm">
            <thead>
              <tr className="border-b border-gray-200 text-xs uppercase tracking-wider text-gray-500">
                {columns.map(([key, label]) => <th key={key} scope="col" className="px-3 py-2 font-semibold">{label}</th>)}
                <th scope="col" className="px-3 py-2 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((row) => (
                <tr key={row.id} className="border-b border-gray-100 align-middle hover:bg-sand/60">
                  {columns.map((column, ci) => (
                    <td key={column[0]} className="max-w-xs px-3 py-2">
                      {manager.detailPath && ci === columns.findIndex((c) => c[2] !== "image" && c[2] !== "firstImage") ? (
                        <Link to={manager.detailPath(row)} className="font-semibold text-brand hover:underline"><Cell column={column} row={row} lookups={lookups} /></Link>
                      ) : (
                        <Cell column={column} row={row} lookups={lookups} />
                      )}
                    </td>
                  ))}
                  <td className="whitespace-nowrap px-3 py-2 text-right">
                    <button type="button" onClick={() => { setNotice(""); setEditing(row); }} aria-label={`Edit ${row.name ?? row.title ?? row.question ?? row.label ?? row.days ?? row.alt ?? row.id}`} className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-brand"><FaPenToSquare aria-hidden="true" /></button>
                    {!manager.noDelete && <button type="button" onClick={() => setToDelete(row)} aria-label={`Delete ${row.name ?? row.title ?? row.question ?? row.label ?? row.days ?? row.alt ?? row.id}`} className="rounded-lg p-2 text-gray-500 hover:bg-red-50 hover:text-red-600"><FaTrash aria-hidden="true" /></button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing === "new" ? `Add ${itemLabel}` : `Edit ${itemLabel}`} wide>
        {editing !== null && (
          <Form
            manager={manager}
            record={editing === "new" ? {} : editing}
            options={options}
            onCancel={() => setEditing(null)}
            onSaved={() => { setNotice(`The ${itemLabel} was saved.`); setEditing(null); list.reload(); }}
          />
        )}
      </Modal>
      <Modal open={toDelete !== null} onClose={() => setToDelete(null)} title={`Delete this ${itemLabel}?`}>
        <p className="text-sm text-gray-600">This removes it from the website. This cannot be undone.</p>
        <div className="mt-5 flex justify-end gap-3">
          <Button variant="outline" fullWidth={false} onClick={() => setToDelete(null)}>Keep it</Button>
          <Button fullWidth={false} onClick={confirmDelete} className="!from-red-600 !to-red-700">Delete</Button>
        </div>
      </Modal>
    </Panel>
  );
}

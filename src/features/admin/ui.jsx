import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { FaImage, FaXmark } from "react-icons/fa6";
import Alert from "../../components/Alert";
import { adminApi } from "../../services/adminApi";
import { inputClass } from "./helpers";

/* Small building blocks shared by every admin screen. */


export function Panel({ title, action, children, className = "" }) {
  return (
    <section className={`rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5 ${className}`}>
      {(title || action) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          {title && <h2 className="font-heading text-lg font-bold text-ink">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Stat({ label, value, hint, tone = "brand" }) {
  const tones = { brand: "bg-brand/10 text-brand", green: "bg-green-100 text-green-700", amber: "bg-amber-100 text-amber-700", blue: "bg-sky-100 text-sky-700" };
  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
      <span className={`inline-block rounded-lg px-2.5 py-1 text-[11px] font-bold uppercase tracking-widest ${tones[tone]}`}>{label}</span>
      <p className="mt-3 font-heading text-2xl font-bold text-ink">{value}</p>
      {hint && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
    </div>
  );
}

export function Field({ label, error, hint, children, className = "" }) {
  return (
    <label className={`block text-sm ${className}`}>
      <span className="mb-1 block font-semibold text-gray-700">{label}</span>
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-gray-500">{hint}</span>}
      {error && <span role="alert" className="mt-1 block text-xs text-red-600">{error}</span>}
    </label>
  );
}

export function Pill({ children, tone = "gray" }) {
  const tones = { green: "bg-green-100 text-green-800", amber: "bg-amber-100 text-amber-800", red: "bg-red-100 text-red-700", gray: "bg-gray-100 text-gray-600", blue: "bg-sky-100 text-sky-800" };
  return <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${tones[tone]}`}>{children}</span>;
}


export function Loading({ text = "Loading…" }) {
  return <p role="status" className="py-12 text-center text-sm text-gray-500">{text}</p>;
}

export function Empty({ children }) {
  return <p className="rounded-xl bg-sand px-4 py-10 text-center text-sm text-gray-500">{children}</p>;
}

// A pop-up window built on the browser's own <dialog> (handles Esc and keyboard focus for us).
export function Modal({ open, title, onClose, children, wide = false }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(event) => event.target === ref.current && onClose()}
      aria-label={title}
      className={`m-auto max-h-[92dvh] w-[calc(100%-2rem)] rounded-2xl bg-white p-0 text-ink shadow-2xl backdrop:bg-black/50 ${wide ? "max-w-3xl" : "max-w-lg"}`}
    >
      {open && (
        <div className="max-h-[88dvh] overscroll-contain overflow-y-auto p-6">
          <div className="mb-4 flex items-start justify-between gap-4">
            <h2 className="font-heading text-xl font-bold text-ink">{title}</h2>
            <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-ink">
              <FaXmark aria-hidden="true" />
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}

// Choose a picture from the computer; shows a preview. `value` is the picture's web address.
export function ImageField({ label, value, onChange }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const pick = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) return setError("Please choose a picture (JPG, PNG or WebP).");
    if (file.size > 8 * 1024 * 1024) return setError("That picture is bigger than 8 MB. Choose a smaller one.");
    setBusy(true);
    setError("");
    try {
      const { url } = await adminApi.upload(file);
      onChange(url);
    } catch (e) {
      setError(e.message ?? "Upload failed.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="text-sm">
      <span className="mb-1 block font-semibold text-gray-700">{label}</span>
      <div className="flex items-center gap-4">
        <span className="grid h-20 w-28 shrink-0 place-items-center overflow-hidden rounded-lg bg-sand text-gray-300 ring-1 ring-black/10">
          {value ? <img src={value} alt="" className="h-full w-full object-cover" /> : <FaImage aria-hidden="true" className="text-2xl" />}
        </span>
        <div className="space-y-2">
          <label className="inline-block cursor-pointer rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold hover:border-brand hover:text-brand">
            {busy ? "Uploading…" : value ? "Change picture" : "Upload picture"}
            <input type="file" accept="image/*" onChange={pick} disabled={busy} className="sr-only" aria-label={`${label} file`} />
          </label>
          {value && (
            <button type="button" onClick={() => onChange("")} className="ml-2 text-xs font-semibold text-red-600 hover:underline">
              Remove
            </button>
          )}
          <input type="text" value={value && !value.startsWith("data:") ? value : ""} onChange={(e) => onChange(e.target.value)} placeholder="…or paste a picture link" aria-label={`${label} link`} className={`${inputClass} text-xs`} />
        </div>
      </div>
      {error && <div className="mt-2"><Alert type="error">{error}</Alert></div>}
    </div>
  );
}


// Top of a detail page: back link, title, and buttons on the right.
export function DetailHeader({ back, backTo, kicker, title, children }) {
  return (
    <div>
      <Link to={backTo} className="text-sm font-semibold text-brand hover:underline">← {back}</Link>
      <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
        <div>
          {kicker && <p className="text-xs font-bold uppercase tracking-widest text-brand">{kicker}</p>}
          <h1 className="font-heading text-2xl font-bold text-ink">{title}</h1>
        </div>
        <div className="flex flex-wrap gap-2">{children}</div>
      </div>
    </div>
  );
}

// A label/value grid used on detail pages. `rows` is [[label, value], ...]; empty values are skipped.
export function Facts({ rows }) {
  return (
    <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
      {rows.filter(([, value]) => value !== undefined && value !== null && value !== "").map(([label, value]) => (
        <div key={label}><dt className="text-xs text-gray-500">{label}</dt><dd className="font-semibold text-ink">{value}</dd></div>
      ))}
    </dl>
  );
}

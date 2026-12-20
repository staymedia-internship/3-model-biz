import { useState } from "react";
import Alert from "../../components/Alert";
import Button from "../../components/Button";
import { SITE } from "../../data/site";
import { adminApi } from "../../services/adminApi";
import { Field, Loading, Panel } from "./ui";
import { inputClass, useLoad } from "./helpers";
import { SITE_FIELDS } from "./resources";

function Form({ record }) {
  const [values, setValues] = useState(record);
  const [errors, setErrors] = useState({});
  const [msg, setMsg] = useState({ type: "", text: "" });
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    const found = {};
    SITE_FIELDS.forEach((f) => {
      const v = values[f.key];
      if (f.required && (v === "" || v == null)) found[f.key] = "This is required.";
      if (f.type === "number" && v !== "" && ((f.min != null && v < f.min) || (f.max != null && v > f.max))) found[f.key] = `Enter a number from ${f.min} to ${f.max ?? "…"}.`;
    });
    setErrors(found);
    if (Object.keys(found).length) return setMsg({ type: "error", text: "Please fix the highlighted fields." });
    setBusy(true);
    try {
      await adminApi.save("siteInfo", values);
      Object.assign(SITE, values); // apply right now in this tab
      setMsg({ type: "success", text: "Saved. The website now shows your new details." });
    } catch (e) {
      setMsg({ type: "error", text: e.message ?? "Could not save." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      {msg.text && <Alert type={msg.type}>{msg.text}</Alert>}
      <div className="grid gap-4 sm:grid-cols-2">
        {SITE_FIELDS.map((f) => (
          <Field key={f.key} label={f.label} error={errors[f.key]} className={f.type === "textarea" ? "sm:col-span-2" : ""}>
            {f.type === "textarea" ? (
              <textarea name={f.key} rows={3} value={values[f.key] ?? ""} onChange={(e) => setValues({ ...values, [f.key]: e.target.value })} className={inputClass} />
            ) : (
              <input name={f.key} type={f.type === "number" ? "number" : "text"} min={f.min} max={f.max} value={values[f.key] ?? ""} onChange={(e) => setValues({ ...values, [f.key]: f.type === "number" && e.target.value !== "" ? Number(e.target.value) : e.target.value })} className={inputClass} />
            )}
          </Field>
        ))}
      </div>
      <div className="flex justify-end"><Button type="submit" fullWidth={false} loading={busy}>Save changes</Button></div>
    </form>
  );
}

export default function SiteInfoPage() {
  const { data, loading, error } = useLoad(() => adminApi.list("siteInfo"), []);
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-brand">Website</p>
        <h1 className="font-heading text-2xl font-bold text-ink">Site info & homepage</h1>
        <p className="mt-1 max-w-2xl text-sm text-gray-600">Business details, homepage wording and booking rules. Shown across the whole website.</p>
      </div>
      {error && <Alert type="error">{error}</Alert>}
      <Panel>{loading ? <Loading /> : data && <Form record={data.items[0]} />}</Panel>
    </div>
  );
}

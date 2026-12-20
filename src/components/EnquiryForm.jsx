import { useState } from "react";
import { FaPaperPlane } from "react-icons/fa6";
import Input from "./Input";
import Select from "./Select";
import Textarea from "./Textarea";
import Button from "./Button";
import Alert from "./Alert";
import useFormState from "../hooks/useFormState";
import { useAuth } from "../context/AuthContext";
import { restaurantApi } from "../services/api";
import { trackEvent } from "../utils/analytics";
import { ENQUIRY } from "../data/enquiryFields";
import { isEmail } from "../utils/validators";

// One enquiry form for ONE business. The shared fields (name, email, phone, message) are the same;
// the extra questions come from src/data/enquiryFields.js, so each business asks what it really needs.
export default function EnquiryForm({ unit }) {
  const config = ENQUIRY[unit];
  const { user } = useAuth();
  const extras = Object.fromEntries(config.fields.map((field) => [field.name, ""]));
  const { form, errors, setErrors, handleChange, reset } = useFormState({
    name: user?.name ?? "",
    email: user?.email ?? "",
    phone: user?.phone ?? "",
    message: "",
    ...extras,
  });
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");
  const [sent, setSent] = useState(false);

  const validate = () => {
    const found = {};
    if (form.name.trim().length < 2) found.name = "Enter your name.";
    if (!form.email.trim()) found.email = "Enter your email address.";
    else if (!isEmail(form.email)) found.email = "Enter a valid email address.";
    if (form.phone.trim() && form.phone.replace(/\D/g, "").length < 7) found.phone = "Enter a valid phone number.";
    config.fields.forEach((field) => {
      if (field.required && !form[field.name]) found[field.name] = "Please choose one.";
    });
    if (form.message.trim().length < 10) found.message = "Please write at least 10 characters.";
    return found;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setServerError("");
    setSent(false);
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setLoading(true);
    try {
      const details = Object.fromEntries(config.fields.filter((field) => form[field.name]).map((field) => [field.name, form[field.name]]));
      await restaurantApi.sendMessage({
        unit,
        subject: form.type,
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        message: form.message.trim(),
        details,
      });
      trackEvent("enquiry_sent", { unit });
      setSent(true);
      reset();
    } catch (error) {
      setServerError(error.message ?? "Something went wrong. Please try again.");
      setErrors((current) => ({ ...current, ...(error.fieldErrors ?? {}) }));
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5 rounded-3xl bg-white p-6 shadow-xl shadow-black/5 ring-1 ring-black/5 sm:p-8">
      {sent && <Alert type="success">Thank you! Your enquiry has been sent. We&apos;ll reply soon.</Alert>}
      <Alert type="error">{serverError}</Alert>

      <div className="grid gap-5 sm:grid-cols-2">
        <Input label="Your Name *" name="name" autoComplete="name" placeholder="John Doe" value={form.name} onChange={handleChange} error={errors.name} />
        <Input label="Email Address *" name="email" type="email" autoComplete="email" placeholder="you@email.com" value={form.email} onChange={handleChange} error={errors.email} />
        <Input label="Phone Number" name="phone" type="tel" autoComplete="tel" placeholder="+234 803 000 0000" value={form.phone} onChange={handleChange} error={errors.phone} />
        {config.fields.map((field) =>
          field.kind === "select" ? (
            <Select key={field.name} label={field.label} name={field.name} options={field.options} value={form[field.name]} onChange={handleChange} error={errors[field.name]} className={field.required ? "sm:col-span-2" : ""} />
          ) : (
            <Input key={field.name} label={field.label} name={field.name} type={field.kind === "text" ? "text" : field.kind} min={field.kind === "number" ? 1 : undefined} placeholder={field.placeholder} value={form[field.name]} onChange={handleChange} error={errors[field.name]} />
          ),
        )}
      </div>

      <Textarea label="Message *" name="message" rows={5} placeholder="Tell us a little more..." value={form.message} onChange={handleChange} error={errors.message} />

      <Button type="submit" loading={loading} fullWidth={false} className="rounded-full px-8">
        {!loading && <FaPaperPlane aria-hidden="true" />}
        {loading ? "Sending..." : "Send Enquiry"}
      </Button>
    </form>
  );
}

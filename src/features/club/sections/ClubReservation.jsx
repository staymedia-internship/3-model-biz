import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { FaArrowLeft, FaCircleCheck, FaMartiniGlassCitrus } from "react-icons/fa6";
import SectionHeading from "../../../components/SectionHeading";
import Input from "../../../components/Input";
import Select from "../../../components/Select";
import Textarea from "../../../components/Textarea";
import Button from "../../../components/Button";
import Alert from "../../../components/Alert";
import useFormState from "../../../hooks/useFormState";
import { useAuth } from "../../../context/AuthContext";
import { clubApi, paymentsApi } from "../../../services/api";
import PaymentOptions from "../../../components/PaymentOptions";
import MockCheckout from "../../../components/MockCheckout";
import { splitPayment } from "../../../utils/payment";
import { trackEvent } from "../../../utils/analytics";
import { isEmail } from "../../../utils/validators";
import { formatPrice, prettyDate } from "../../../utils/format";
import { TABLE_TYPES } from "../data/club";

const GUEST_CHOICES = Array.from({ length: 10 }, (_, index) => ({
  value: String(index + 1),
  label: index === 0 ? "1 guest" : `${index + 1} guests`,
}));

function Summary({ rows }) {
  return (
    <dl className="divide-y divide-gray-100 rounded-2xl bg-sand px-5 text-left text-sm">
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-6 py-3">
          <dt className="text-gray-500">{label}</dt>
          <dd className="text-right font-semibold text-ink">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

// PRD 4.4: table / VIP reservation for a night. Steps: details -> review -> confirmation (Pending confirmation).
//   events        = the upcoming events (for the drop-down)
//   selectedId    = event picked from an event card (kept in the page so "Reserve" can fill it in)
export default function ClubReservation({ events, selectedId, onSelectEvent }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { form, errors, setErrors, handleChange } = useFormState({
    tableType: "standard",
    guests: "2",
    name: user?.name ?? "",
    phone: user?.phone ?? "",
    email: user?.email ?? "",
    requests: "",
  });
  const [step, setStep] = useState("form");
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");
  const [confirmation, setConfirmation] = useState(null);
  const [eventError, setEventError] = useState("");
  const [payment, setPayment] = useState("deposit");
  const [pending, setPending] = useState(null);

  const event = events.find((entry) => entry.id === selectedId) ?? null;
  const table = TABLE_TYPES.find((entry) => entry.id === form.tableType);

  // What the customer pays: a table = its minimum spend (spent on drinks/food); entry only = tickets for every guest.
  const total = table.minSpend > 0 ? table.minSpend : (event?.entryFee ?? 0) * Number(form.guests);
  const split = splitPayment(total, payment);

  const rows = [
    ["Event", event ? event.title : "-"],
    ["Date", event ? `${prettyDate(event.date)}, ${event.time}` : "-"],
    ["Table", table.label],
    ["Guests", form.guests],
    ["Minimum spend", table.minSpend ? formatPrice(table.minSpend) : "None"],
    ["Name", form.name.trim()],
    ["Phone", form.phone.trim()],
    ["Email", form.email.trim()],
    ["Special requests", form.requests.trim() || "None"],
  ];

  const validate = () => {
    const found = {};
    if (Number(form.guests) > table.maxGuests) found.guests = `${table.label} seats up to ${table.maxGuests} guests.`;
    if (form.name.trim().length < 2) found.name = "Enter your full name.";
    const digits = form.phone.replace(/\D/g, "");
    if (!form.phone.trim()) found.phone = "Enter your phone number.";
    else if (digits.length < 7 || digits.length > 15) found.phone = "Enter a valid phone number.";
    if (!form.email.trim()) found.email = "Enter your email address.";
    else if (!isEmail(form.email)) found.email = "Enter a valid email address.";
    if (form.requests.length > 500) found.requests = "Please keep special requests under 500 characters.";
    return found;
  };

  const handleReview = (e) => {
    e.preventDefault();
    const found = validate();
    setErrors(found);
    setEventError(event ? "" : "Choose the night you want to come.");
    if (event && Object.keys(found).length === 0) setStep("review");
  };

  const finish = (reference, paid) => {
    trackEvent("booking_confirmed", { business_unit: "club", paid });
    const extra = total > 0
      ? [["Paid now", formatPrice(paid ? split.pay : 0)], [table.minSpend > 0 ? "Balance (spent on the night)" : "Balance due on the night", formatPrice(paid ? split.balance : total)]]
      : [];
    setConfirmation({ reference, paid, email: form.email.trim(), rows: [...rows, ...extra] });
  };

  const handleConfirm = async () => {
    setServerError("");
    setLoading(true);
    try {
      const data = await clubApi.createReservation({
        eventId: event.id,
        date: event.date,
        tableType: form.tableType,
        guests: form.guests,
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        requests: form.requests.trim(),
        paymentOption: payment,
      });
      if (data.paymentUrl) {
        window.location.assign(data.paymentUrl);
        return;
      }
      if (split.pay > 0) {
        setPending({ reference: data.reference });
        setStep("pay");
      } else {
        finish(data.reference, false);
      }
    } catch (err) {
      setServerError(err.message ?? "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handlePaid = async () => {
    await paymentsApi.pay({ reference: pending.reference, amount: split.pay });
    navigate(`/payment/callback?reference=${pending.reference}`);
  };

  return (
    <section id="reserve" className="scroll-mt-22 bg-sand py-20">
      <div className="container-x">
        <SectionHeading
          eyebrow="Reserve"
          title={<>Table <span className="text-brand">Reservation</span></>}
          subtitle="Choose a night and a table. We will confirm your reservation by email."
        />
        <div className="mt-12">
        <div className="mx-auto max-w-3xl rounded-3xl bg-white p-6 shadow-xl shadow-black/5 sm:p-8">
          {confirmation ? (
            <div className="py-6 text-center" role="status">
              <FaCircleCheck aria-hidden="true" className="mx-auto text-5xl text-green-600" />
              <h3 className="mt-5 font-heading text-2xl font-bold">Reservation received!</h3>
              <p className="mt-2 text-sm text-gray-500">Your reference: <b className="text-ink">{confirmation.reference}</b></p>
              {confirmation.paid ? (
                <p className="mt-3 inline-block rounded-full bg-green-100 px-4 py-1 text-xs font-bold uppercase tracking-wider text-green-800">
                  Status: Payment received
                </p>
              ) : (
                <p className="mt-3 inline-block rounded-full bg-amber-100 px-4 py-1 text-xs font-bold uppercase tracking-wider text-amber-800">
                  Status: Pending confirmation
                </p>
              )}
              <p className="mx-auto mt-3 max-w-sm text-sm text-gray-500">
                {confirmation.paid ? "A confirmation will be sent to" : "We will confirm your table by email at"}{" "}
                <b className="text-ink">{confirmation.email}</b>{confirmation.paid ? "." : " shortly."} Please bring a valid ID (18+).
              </p>
              <div className="mx-auto mt-6 max-w-md"><Summary rows={confirmation.rows} /></div>
            </div>
          ) : step === "pay" ? (
            <MockCheckout amount={split.pay} reference={pending.reference} onPay={handlePaid} />
          ) : step === "review" ? (
            <div>
              <h3 className="font-heading text-2xl font-bold">Review your reservation</h3>
              <p className="mt-1 text-sm text-gray-500">Please check your details before you confirm.</p>
              <Alert type="error">{serverError}</Alert>
              <div className="mt-5"><Summary rows={rows} /></div>
              {total > 0 && (
                <PaymentOptions total={total} value={payment} onChange={setPayment} laterLabel={table.minSpend > 0 ? "(spent on drinks and food on the night)" : "on the night"} />
              )}
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <Button variant="outline" onClick={() => setStep("form")} disabled={loading} className="rounded-full">
                  <FaArrowLeft aria-hidden="true" /> Edit details
                </Button>
                <Button loading={loading} onClick={handleConfirm} className="rounded-full">
                  {!loading && <FaMartiniGlassCitrus aria-hidden="true" />}
                  {loading ? "Sending..." : split.pay > 0 ? `Confirm & Pay ${formatPrice(split.pay)}` : "Confirm Reservation"}
                </Button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleReview} noValidate className="space-y-5" aria-label="Table reservation">
              <div className="grid gap-5 sm:grid-cols-2">
                <Select
                  label="Event *"
                  name="event"
                  value={selectedId ?? ""}
                  onChange={(e) => { onSelectEvent(e.target.value || null); setEventError(""); }}
                  error={eventError}
                  className="sm:col-span-2"
                  options={[{ value: "", label: "Choose a night..." }, ...events.map((item) => ({ value: item.id, label: `${item.title} - ${prettyDate(item.date)}` }))]}
                />
                <Select label="Table *" name="tableType" value={form.tableType} onChange={handleChange} options={TABLE_TYPES.map((item) => ({ value: item.id, label: item.label }))} />
                <Select label="Number of Guests *" name="guests" value={form.guests} onChange={handleChange} options={GUEST_CHOICES} error={errors.guests} />
              </div>
              <p className="-mt-2 text-xs text-gray-500">
                {table.text} {table.minSpend > 0 && <>Minimum spend {formatPrice(table.minSpend)}.</>}
              </p>
              <div className="grid gap-5 sm:grid-cols-2">
                <Input label="Full Name *" name="name" autoComplete="name" placeholder="John Doe" value={form.name} onChange={handleChange} error={errors.name} />
                <Input label="Phone Number *" name="phone" type="tel" autoComplete="tel" placeholder="+234 803 000 0000" value={form.phone} onChange={handleChange} error={errors.phone} />
                <Input label="Email Address *" name="email" type="email" autoComplete="email" placeholder="you@email.com" value={form.email} onChange={handleChange} error={errors.email} className="sm:col-span-2" />
              </div>
              <Textarea label="Special Requests" name="requests" placeholder="Birthday celebration, bottle choice..." value={form.requests} onChange={handleChange} error={errors.requests} />
              <Button type="submit" className="rounded-full">
                <FaMartiniGlassCitrus aria-hidden="true" /> Review Reservation
              </Button>
            </form>
          )}
        </div>
        </div>
      </div>
    </section>
  );
}

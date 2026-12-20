import { formatPrice } from "../utils/format";
import { splitPayment } from "../utils/payment";
import { SITE } from "../data/site";

// Two choices: pay a deposit now (rest later) or pay the full amount now.
//   total      = full price in naira
//   laterLabel = when the balance is due, e.g. "at check-in" or "on the night"
export default function PaymentOptions({ total, value, onChange, laterLabel }) {
  const options = [
    { id: "deposit", title: `Pay a ${SITE.depositPercent}% deposit`, text: `${formatPrice(splitPayment(total, "deposit").pay)} now, ${formatPrice(splitPayment(total, "deposit").balance)} ${laterLabel}.` },
    { id: "full", title: "Pay the full amount", text: `${formatPrice(total)} now. Nothing more to pay ${laterLabel}.` },
  ];
  return (
    <fieldset className="mt-6">
      <legend className="mb-3 text-sm font-bold text-ink">How would you like to pay?</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        {options.map((option) => (
          <label
            key={option.id}
            className={`cursor-pointer rounded-2xl border-2 p-4 text-left transition ${
              value === option.id ? "border-brand bg-brand/5" : "border-gray-200 hover:border-brand/40"
            }`}
          >
            <input type="radio" name="paymentOption" value={option.id} checked={value === option.id} onChange={() => onChange(option.id)} className="sr-only" />
            <span className="block text-sm font-bold text-ink">{option.title}</span>
            <span className="mt-1 block text-xs text-gray-500">{option.text}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

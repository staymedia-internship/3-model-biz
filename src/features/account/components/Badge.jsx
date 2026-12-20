const COLORS = {
  green: "bg-green-100 text-green-800",
  amber: "bg-amber-100 text-amber-800",
  red: "bg-red-100 text-red-700",
  gray: "bg-gray-100 text-gray-600",
};

// Small coloured pill, e.g. <Badge pair={STATUS_LABELS.confirmed} />  (pair = [text, colour])
export default function Badge({ pair }) {
  const [text, color] = pair ?? ["", "gray"];
  return <span className={`inline-block rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider ${COLORS[color]}`}>{text}</span>;
}

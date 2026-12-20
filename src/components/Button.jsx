// One button used everywhere. Change it here and every button on the site updates.
//   variant="primary"  -> solid orange (main action)
//   variant="outline"  -> white with border (secondary action)
//   loading            -> shows a spinner and blocks double-clicks
export default function Button({
  children,
  variant = "primary",
  loading = false,
  fullWidth = true,
  disabled = false,
  type = "button",
  className = "",
  ...props
}) {
  const base =
    "inline-flex items-center justify-center gap-2 rounded-lg px-6 py-3.5 text-sm font-semibold transition focus:outline-none focus-visible:ring-4 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0";

  const variants = {
    primary:
      "bg-cta text-primary-800 hover:bg-cta-hover active:translate-y-px focus-visible:ring-primary-800/40",
    outline:
      "border-[1.5px] border-primary-800 bg-transparent text-primary-800 hover:bg-primary-100 focus-visible:ring-primary-800/30",
  };

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`${base} ${fullWidth ? "w-full" : ""} ${variants[variant]} ${className}`}
      {...props}
    >
      {loading && (
        <span
          aria-hidden="true"
          className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
        />
      )}
      {children}
    </button>
  );
}

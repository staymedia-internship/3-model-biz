import { useEffect, useState } from "react";
import { FaChevronUp } from "react-icons/fa6";

// Round red button in the bottom-right corner; appears after scrolling down.
export default function BackToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 500);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <button
      type="button"
      aria-label="Back to top"
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      className={`print:hidden fixed bottom-6 right-6 z-40 grid h-12 w-12 place-items-center rounded-xl bg-cta hover:bg-cta-hover text-primary-800 shadow-sm transition-all hover:-translate-y-1 ${
        visible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0"
      }`}
    >
      <FaChevronUp aria-hidden="true" />
    </button>
  );
}

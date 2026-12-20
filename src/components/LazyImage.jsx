import { useEffect, useRef, useState } from "react";

// A 1x1 transparent pixel keeps an off-screen <img> valid while we wait to fetch
// the real file. Without it the browser would show a broken-image icon/alt text.
const BLANK = "data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=";

// Shared image loader used by Photo and FoodImage:
//  - native loading="lazy" for the browser, plus IntersectionObserver so the
//    real src is only assigned when the image is near the viewport;
//  - a shimmer skeleton sits on the image box until it has actually decoded;
//  - errors swap in a fallback without ever showing a broken image.
// The <img> itself is the outer element, so every existing className (sizing,
// object-fit, rounding, hover transforms, absolute positioning) still works.
export default function LazyImage({
  src,
  alt = "",
  className = "",
  loading = "lazy",
  fallback,
  skeleton = true,
  decoding = "async",
  onLoad,
  onError,
  ...rest
}) {
  const ref = useRef(null);
  const eager = loading === "eager";
  const base = src || fallback || BLANK;

  // Loading/error state is keyed by the URL, so a new photo starts with a fresh
  // shimmer automatically without an effect to reset it.
  const [seenBase, setSeenBase] = useState(base);
  const [errorFor, setErrorFor] = useState(null);
  const [loadedFor, setLoadedFor] = useState(null);
  if (seenBase !== base) {
    // React's "adjust state during render" pattern: reset when the URL changes.
    setSeenBase(base);
    setErrorFor(null);
    setLoadedFor(null);
  }
  const current = errorFor?.from === base ? errorFor.to : base;
  const loaded = loadedFor === current;

  const [visible, setVisible] = useState(() => eager || typeof IntersectionObserver === "undefined");

  // Don't set the real src until the image is about to be seen.
  useEffect(() => {
    if (visible || typeof IntersectionObserver === "undefined") return undefined;
    const node = ref.current;
    if (!node) return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "300px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [visible]);

  const handleLoad = (event) => {
    // Ignore the load event of the transparent placeholder.
    if (!visible) return;
    setLoadedFor(current);
    onLoad?.(event);
  };

  const handleError = (event) => {
    if (fallback && current !== fallback) {
      setErrorFor({ from: base, to: fallback });
      return;
    }
    setLoadedFor(current); // stop the shimmer even if the fallback fails too
    onError?.(event);
  };

  return (
    <img
      {...rest}
      ref={ref}
      src={visible ? current : BLANK}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding={decoding}
      onLoad={handleLoad}
      onError={handleError}
      className={`${className}${skeleton && !loaded ? " skeleton-image" : ""}`.trim()}
    />
  );
}

import { FALLBACK_FOOD } from "../data/images";
import LazyImage from "./LazyImage";

// Same as Photo but without a Cloudinary transform (for remote/external URLs).
// Lazy loading, the shimmer placeholder and the broken-image fallback all come
// from LazyImage, so every image in the site behaves the same way.
export default function FoodImage({ src, alt, className = "", loading = "lazy", fallback = FALLBACK_FOOD, ...rest }) {
  return <LazyImage src={src} alt={alt} className={className} loading={loading} fallback={fallback} {...rest} />;
}

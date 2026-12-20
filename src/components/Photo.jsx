import { FALLBACK_FOOD } from "../data/images";
import { cld } from "../utils/cloudinary";
import LazyImage from "./LazyImage";

// Cloudinary-backed photo. Lazy loading + shimmer are handled by LazyImage;
// this wrapper only turns local image paths into optimised Cloudinary URLs.
export default function Photo({ src, alt, className = "", loading = "lazy", fallback = FALLBACK_FOOD, width = 1200, ...rest }) {
  return <LazyImage src={src ? cld(src, width) : fallback} alt={alt} className={className} loading={loading} fallback={fallback} {...rest} />;
}

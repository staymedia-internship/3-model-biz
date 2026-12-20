// Cloudinary photo/video helper.
// With VITE_CLOUDINARY_CLOUD_NAME set, local paths like "/images/hero-burger.jpg" are turned into
// Cloudinary links (using just the file name). Without it, the local path is used unchanged.
const CLOUD = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
const PHOTO = /^\/images\/.+\.(jpe?g|png|webp)$/i;
const VIDEO = /^\/videos\/.+\.(mp4|webm|mov)$/i;
const nameOf = (path) => path.split("/").pop().replace(/\.[^.]+$/, "");

export function cld(src, width = 1200) {
  if (!CLOUD || !PHOTO.test(src ?? "")) return src;
  return `https://res.cloudinary.com/${CLOUD}/image/upload/f_auto,q_auto,w_${width}/${nameOf(src)}`;
}

export function cldVideo(src) {
  if (!CLOUD || !VIDEO.test(src ?? "")) return src;
  return `https://res.cloudinary.com/${CLOUD}/video/upload/f_auto,q_auto/${nameOf(src)}`;
}
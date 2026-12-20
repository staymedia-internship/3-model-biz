import { Link } from "react-router-dom";
import Photo from "../../../components/Photo";
import SectionHeading from "../../../components/SectionHeading";
import useContent from "../../../hooks/useContent";

// Photo grid. The first photo is big (two rows tall); the other four fill the remaining cells.
export default function Gallery() {
  const photos = useContent("gallery").filter((photo) => photo.unit === "restaurant").slice(0, 8);
  return (
    <section id="gallery" className="scroll-mt-22 bg-sand py-20">
      <div className="container-x">
        <SectionHeading
          eyebrow="Food Showcase"
          title={
            <>
              Let&apos;s See Our <span className="text-brand">Delicious Food</span>
            </>
          }
        />

        <ul className="mt-12 grid auto-rows-[160px] grid-cols-2 gap-4 sm:auto-rows-[200px] md:grid-cols-3 md:auto-rows-[215px]">
          {photos.map((photo, index) => (
            <li
              key={photo.alt}
              className={`group overflow-hidden rounded-2xl ${
                index === 0 ? "col-span-2 row-span-2 md:col-span-1" : ""
              }`}
            >
              <Photo
                src={photo.src}
                alt={photo.alt}
                className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
              />
            </li>
          ))}
        </ul>
        <p className="mt-10 text-center">
          <Link to="/gallery" className="font-semibold text-brand hover:underline">
            View the full gallery
          </Link>
        </p>
      </div>
    </section>
  );
}

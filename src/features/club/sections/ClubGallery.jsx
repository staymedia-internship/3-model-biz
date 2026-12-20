import { Link } from "react-router-dom";
import Photo from "../../../components/Photo";
import SectionHeading from "../../../components/SectionHeading";
import useContent from "../../../hooks/useContent";

// PRD 4.4: club gallery. Shows the club photos; the full gallery page has everything.
export default function ClubGallery() {
  const gallery = useContent("gallery");
  const photos = gallery.filter((photo) => photo.unit === "club");
  return (
    <section id="gallery" className="scroll-mt-22 bg-white py-20">
      <div className="container-x">
        <SectionHeading eyebrow="Inside The Club" title={<>Club <span className="text-brand">Gallery</span></>} />
        <ul className="mt-12 grid gap-4 sm:grid-cols-3">
          {photos.map((photo) => (
            <li key={photo.alt} className="group h-56 overflow-hidden rounded-2xl">
              <Photo src={photo.src} alt={photo.alt} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
            </li>
          ))}
        </ul>
        <p className="mt-10 text-center">
          <Link to="/gallery" className="font-semibold text-brand hover:underline">View the full gallery</Link>
        </p>
      </div>
    </section>
  );
}

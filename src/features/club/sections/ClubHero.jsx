
import Photo from "../../../components/Photo";

// Top of the club page: photo, title, welcome and two shortcuts.
export default function ClubHero() {
  return (
    <section id="home" className="relative overflow-hidden bg-night py-16 text-center text-white">
      <Photo
        src="https://res.cloudinary.com/wgix4ofp/image/upload/v1796821282/club-hero.jpg.jpg"
        alt=""
        loading="eager"
        className="absolute inset-0 h-full w-full object-cover"
      />

      <div aria-hidden="true" className="absolute inset-0 bg-night/65" />

      <div className="container-x relative">
        <img
          src="/images/logo.png"
          alt=""
          className="mx-auto h-16 w-auto"
        />

        <p className="mt-6 font-heading italic text-2xl text-accent">
          Night Out
        </p>

        <h1 className="mt-1 font-heading text-4xl font-bold sm:text-5xl">
          Our Club
        </h1>

        <p className="mx-auto mt-4 max-w-2xl text-white/80">
          Great music, great company and nights worth remembering. See what is on and reserve your table online.
        </p>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <a
            href="#events"
            className="rounded-full bg-cta px-7 py-3.5 text-sm font-bold text-primary-800 transition hover:bg-cta-hover"
          >
            See Upcoming Events
          </a>

          <a
            href="#reserve"
            className="rounded-full border-[1.5px] border-white px-7 py-3.5 text-sm font-bold text-white transition hover:bg-white/10"
          >
            Reserve a Table
          </a>
        </div>
      </div>
    </section>
  );
}

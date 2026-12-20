import { Link } from "react-router-dom";
import { FaArrowRight } from "react-icons/fa6";
import { SITE } from "../../../data/site";
import { useAuth } from "../../../context/AuthContext";
import { cld, cldVideo } from "../../../utils/cloudinary";

// The first thing visitors see on the homepage: who we are, and a nudge to pick a business.
export default function BrandHero() {
    const { isAuthenticated } = useAuth();
  return (
    <section
      id="home"
      className="relative overflow-hidden text-white"
    >
      <video autoPlay muted loop playsInline poster={cld("/images/home-hero-poster.jpg", 1600)} className="absolute inset-0 h-full w-full object-cover">
        <source src={cldVideo("https://res.cloudinary.com/wgix4ofp/video/upload/v1796821373/home-hero-video.mp4.mp4")} />
      </video>
      <div aria-hidden="true" className="absolute inset-0 bg-night/65" />
      <div className="container-x relative py-20 text-center lg:py-28">
        <p className="font-heading italic text-2xl text-accent">Welcome to {SITE.name}</p>
        <h1 className="mx-auto mt-3 max-w-3xl font-heading text-4xl font-bold leading-tight sm:text-5xl lg:text-6xl">
          {SITE.homeHeading ? (
            <>
              {SITE.homeHeading.split(" ").slice(0, -1).join(" ")} <span className="text-accent">{SITE.homeHeading.split(" ").slice(-1)}</span>
            </>
          ) : (
            <>
              Dine. Stay. <span className="text-accent">Celebrate.</span>
            </>
          )}
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-base text-white/75 sm:text-lg">
          {SITE.homeText ?? "A restaurant, a hotel and a club in one place. Choose where you're headed and book online in minutes."}
        </p>
        <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <a
            href="#units"
            className="inline-flex items-center gap-2 rounded-full bg-brand px-8 py-3.5 text-sm font-bold shadow-lg shadow-brand/30 transition hover:-translate-y-0.5"
          >
            Explore Our Services <FaArrowRight aria-hidden="true" />
          </a>
                    {!isAuthenticated && (
            <Link
              to="/register"
              className="rounded-full border border-white/30 px-8 py-3.5 text-sm font-bold transition hover:bg-white/10"
            >
              Create an Account
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}

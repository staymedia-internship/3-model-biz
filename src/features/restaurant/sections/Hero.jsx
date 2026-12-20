import { Link } from "react-router-dom";
import { FaClock, FaFire, FaPlay, FaStar, FaUtensils } from "react-icons/fa6";
import Photo from "../../../components/Photo";
import { HERO_STATS } from "../../../data/site";
import { IMAGES } from "../../../data/images";

// A small white card that floats beside the burger photo.
function FloatingCard({ icon: Icon, iconClass, title, text, className = "", delay = "0s" }) {
  return (
    <div
      style={{ animationDelay: delay }}
      className={`absolute flex animate-float items-center gap-3 rounded-2xl bg-white px-5 py-4 shadow-xl shadow-black/10 ${className}`}
    >
      <span className={`grid h-10 w-10 place-items-center rounded-xl ${iconClass}`}>
        <Icon aria-hidden="true" />
      </span>
      <div>
        <p className="text-sm font-bold leading-tight">{title}</p>
        <p className="text-[11px] text-gray-400">{text}</p>
      </div>
    </div>
  );
}

export default function Hero() {
  return (
    <section id="home" className="relative scroll-mt-22 overflow-hidden bg-cream">
      {/* faint decorative word behind the headline */}
            <Photo src="https://res.cloudinary.com/wgix4ofp/image/upload/v1796821296/restaurant-hero-bg.jpg.jpg" alt="" loading="eager" className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-15" />

      <div className="container-x relative grid items-center gap-12 py-14 lg:grid-cols-2 lg:gap-6 lg:py-24">
        {/* ------------ text side ------------ */}
        <div>
          <p className="inline-flex items-center gap-3 rounded-full bg-white py-1.5 pl-1.5 pr-5 text-[13px] font-semibold shadow-md shadow-black/5">
                        <img src="https://res.cloudinary.com/wgix4ofp/image/upload/v1796821924/logo.png.png" alt="" className="h-8 w-8 rounded-full object-contain" />
            Loved by diners across Lagos
          </p>

          <h1 className="mt-8 font-heading text-5xl font-bold leading-[1.08] sm:text-6xl lg:text-7xl">
            Delicious
            <span className="block text-brand">Food</span>
            for Every Moment
          </h1>

          <p className="mt-6 max-w-lg text-[17px] leading-relaxed text-gray-600">
            Experience bold flavors crafted from premium ingredients. From crispy burgers to gourmet
            pizzas - every bite is an adventure worth savoring.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-6">
            <a
              href="#menu"
              className="inline-flex items-center gap-2.5 rounded-full bg-cta hover:bg-cta-hover px-8 py-4 text-[15px] font-semibold text-primary-800 shadow-sm transition hover:-translate-y-0.5"
            >
              <FaUtensils aria-hidden="true" /> Explore Menu
            </a>
            <Link to="/about" className="group inline-flex items-center gap-3 text-[15px] font-semibold">
              <span className="grid h-12 w-12 place-items-center rounded-full bg-white text-brand shadow-lg shadow-black/10 transition group-hover:scale-110">
                <FaPlay aria-hidden="true" className="ml-0.5 text-sm" />
              </span>
              Our Story
            </Link>
          </div>

                    <dl className="mt-12 grid grid-cols-4 gap-2 sm:gap-6">
            {HERO_STATS.map(({ value, suffix, label }, index) => (
              <div key={label} className={index > 0 ? "border-l border-gray-300/70 pl-3 sm:pl-6" : ""}>
                <dt className="sr-only">{label}</dt>
                <dd className="font-heading text-2xl font-bold sm:text-3xl">
                  {value}
                  <span className="text-brand">{suffix}</span>
                </dd>
                <p aria-hidden="true" className="mt-1 text-[10px] uppercase tracking-wider text-gray-400 sm:text-[11px] sm:tracking-widest">
                  {label}
                </p>
              </div>
            ))}
          </dl>
        </div>

        {/* ------------ picture side ------------ */}
        <div className="relative mx-auto flex aspect-square w-full max-w-136 items-center justify-center">
          <div className="absolute inset-[4%] rounded-full bg-accent/15" />
          <div className="absolute inset-[9%] overflow-hidden rounded-full bg-[#1d2330] shadow-2xl shadow-black/20 ring-8 ring-white/60">
            <Photo
              src={IMAGES.heroBurger}
              alt="Our signature burger"
              loading="eager"
              className="h-full w-full object-cover"
            />
          </div>

          <FloatingCard
            icon={FaFire}
            iconClass="bg-brand/10 text-brand"
            title="Fresh"
            text="Made to order"
            className="left-0 top-[20%] sm:-left-4"
          />
          <FloatingCard
            icon={FaClock}
            iconClass="bg-forest/10 text-forest"
            title="Daily"
            text="Freshly prepared"
            delay="1s"
            className="-right-1 top-[48%] sm:-right-6"
          />
          <FloatingCard
            icon={FaStar}
            iconClass="bg-sky-100 text-sky-700"
            title="4.9/5"
            text="2k+ reviews"
            delay="2s"
            className="bottom-[6%] right-[8%]"
          />
        </div>
      </div>
    </section>
  );
}

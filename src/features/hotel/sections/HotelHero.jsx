

// Top of the hotel page: title and a short welcome. The date search sits right under it.
export default function HotelHero() {
  return (
    <section id="home" className="pb-6 pt-16 text-center">
      <div className="container-x">
        <img
          src="/images/logo.png"
          alt=""
          className="mx-auto h-16 w-auto"
        />

        <p className="mt-6 font-heading italic text-2xl text-accent">
          Stay With Us
        </p>

        <h1 className="mt-1 font-heading text-4xl font-bold text-white sm:text-5xl">
          Our Hotel
        </h1>

        <p className="mx-auto mt-4 max-w-2xl text-white/80">
          Rest easy in comfortable rooms with warm, attentive service. Pick
          your dates, choose a room and book online.
        </p>
      </div>
    </section>
  );
}
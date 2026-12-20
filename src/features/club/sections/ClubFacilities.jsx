import { FaBullhorn, FaCrown, FaMartiniGlass, FaMusic, FaShieldHalved, FaVolumeHigh } from "react-icons/fa6";
import SectionHeading from "../../../components/SectionHeading";
import FacilityStrip from "../../../components/FacilityStrip";
import useContent from "../../../hooks/useContent";

const ICONS = { music: FaMusic, vip: FaCrown, bar: FaMartiniGlass, party: FaBullhorn, sound: FaVolumeHigh, security: FaShieldHalved };

// PRD 4.4: club facilities + the rules guests should know before they come.
export default function ClubFacilities({ compact = false }) {
  const facilities = useContent("clubFacilities");
  const rules = useContent("clubRules");
  if (compact) {
    const items = facilities.slice(0, 3).map(({ icon, title }) => ({ Icon: ICONS[icon] ?? FaMusic, title }));
    return <FacilityStrip eyebrow="The Experience" title={<>Facilities &amp; <span className="text-brand">Services</span></>} items={items} to="/club/facilities" />;
  }
  return (
    <section id="facilities" className="scroll-mt-22 bg-cream py-20">
      <div className="container-x">
        <SectionHeading eyebrow="The Experience" title={<>Club <span className="text-brand">Facilities</span></>} />
        <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {facilities.map(({ icon, title, text }) => {
            const Icon = ICONS[icon] ?? FaMusic;
            return (
              <li key={title} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand/10 text-brand">
                  <Icon aria-hidden="true" />
                </span>
                <h3 className="mt-4 font-semibold text-ink">{title}</h3>
                <p className="mt-1 text-sm text-gray-500">{text}</p>
              </li>
            );
          })}
        </ul>
        <div id="rules" className="mt-16 rounded-3xl bg-white p-6 shadow-sm sm:p-8">
          <h3 className="font-heading text-2xl font-bold">Good to know</h3>
          <dl className="mt-5 grid gap-x-10 gap-y-4 sm:grid-cols-2">
            {rules.map(({ title, text }) => (
              <div key={title}>
                <dt className="text-sm font-bold text-ink">{title}</dt>
                <dd className="mt-0.5 text-sm text-gray-500">{text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}

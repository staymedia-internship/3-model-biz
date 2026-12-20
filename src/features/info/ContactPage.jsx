import SiteLayout from "../../layouts/SiteLayout";
import Seo from "../../components/Seo";
import PageHeader from "../../components/PageHeader";
import { Link } from "react-router-dom";
import Contact from "../../sections/Contact";

// Contact (/contact) - PRD WEB-006: one place for enquiries about the restaurant, hotel and club.
// Other pages link here with the subject already chosen, e.g. /contact?subject=accommodation
export default function ContactPage() {
  return (
    <SiteLayout>
      <Seo title="Contact Us" path="/contact" description="Send an enquiry about the restaurant, hotel or club, or find our address, phone number and opening hours." />
      <PageHeader
        eyebrow="Get In Touch"
        title="Contact Us"
        subtitle="Have a question, feedback, or want to plan a special event? We'd love to hear from you."
      />
      <div className="container-x pt-10">
        <p className="text-center text-sm text-gray-600">
          Enquiring about one business? Use its own form:{" "}
          <Link to="/restaurant/enquiry" className="font-semibold text-brand hover:underline">Restaurant</Link>,{" "}
          <Link to="/hotel/enquiry" className="font-semibold text-brand hover:underline">Hotel</Link> or{" "}
          <Link to="/club/enquiry" className="font-semibold text-brand hover:underline">Club</Link>.
        </p>
      </div>
      <Contact withHeading={false} />
    </SiteLayout>
  );
}

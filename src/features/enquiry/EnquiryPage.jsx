import SiteLayout from "../../layouts/SiteLayout";
import PageHeader from "../../components/PageHeader";
import Seo from "../../components/Seo";
import EnquiryForm from "../../components/EnquiryForm";
import { ENQUIRY } from "../../data/enquiryFields";

// The enquiry page of one business: /restaurant/enquiry, /hotel/enquiry, /club/enquiry.
export default function EnquiryPage({ unit }) {
  const config = ENQUIRY[unit];
  return (
    <SiteLayout>
      <Seo title={config.title} path={`/${unit}/enquiry`} description={config.subtitle} />
      <PageHeader eyebrow="Get In Touch" title={config.title} subtitle={config.subtitle} />
      <section className="bg-white pb-20 pt-4">
        <div className="container-x max-w-3xl">
          <EnquiryForm unit={unit} />
        </div>
      </section>
    </SiteLayout>
  );
}

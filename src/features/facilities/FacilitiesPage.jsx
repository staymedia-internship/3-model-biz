import SiteLayout from "../../layouts/SiteLayout";
import PageHeader from "../../components/PageHeader";
import Seo from "../../components/Seo";
import RestaurantFacilities from "../restaurant/sections/Facilities";
import HotelFacilities from "../hotel/sections/HotelFacilities";
import ClubFacilities from "../club/sections/ClubFacilities";

const PAGES = {
  restaurant: { title: "Restaurant Facilities & Services", eyebrow: "Restaurant", Section: RestaurantFacilities },
  hotel: { title: "Hotel Facilities & Services", eyebrow: "Hotel", Section: HotelFacilities },
  club: { title: "Club Facilities & Services", eyebrow: "Club", Section: ClubFacilities },
};

// The full facilities & services page of one business: /restaurant/facilities, /hotel/facilities, /club/facilities.
export default function FacilitiesPage({ unit }) {
  const { title, eyebrow, Section } = PAGES[unit];
  return (
    <SiteLayout>
      <Seo title={title} path={`/${unit}/facilities`} description={`Everything the ${unit} offers: facilities, services and house rules.`} />
      <PageHeader eyebrow={eyebrow} title={title} />
      <Section />
    </SiteLayout>
  );
}

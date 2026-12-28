import type { Metadata } from "next";
import { Words } from "@/components/fx/Words";
import { PageHero } from "@/components/gold/PageHero";
import { Plate } from "@/components/ui/bits";
import { ArrowLink, Button } from "@/components/ui/links";
import { productCategories } from "@/content/copy";
import { photos } from "@/content/photos";
import { enquiryHref } from "@/content/site";

export const metadata: Metadata = {
  title: "Products & Categories | Duty-Free Retail Kenya",
  description: "International consumer brands and distinctive Kenyan and African products, across ten categories. Manufacturers and authorised distributors are welcome to enquire.",
  alternates: { canonical: "/products" },
};

export default function Products() {
  return (
    <>
      <PageHero shape="bottle" title="Discover Our Product Range">
        <p className="lead">Our product portfolio brings together international consumer brands and distinctive Kenyan and African products, across a range of categories for travellers.</p>
        <Button href="#suppliers" tone="gold">For manufacturers and suppliers</Button>
      </PageHero>
      <section className="wrap range-sec" aria-label="Product Categories">
        <ul className="range">
          {productCategories.filter((c) => c.photo).map((c) => (
            <li key={c.title}>
              <div className="tilt" data-tilt="7"><Plate photo={c.photo!} sizes="(min-width: 1024px) 50vw, 160vw" pos={c.pos} /></div>
              <h2>{c.title}</h2>
            </li>
          ))}
        </ul>
        <ul className="range-more">
          {productCategories.filter((c) => !c.photo).map((c) => (
            <li key={c.title}><h2>{c.title}</h2><p>{c.text}</p></li>
          ))}
        </ul>
      </section>
      <section className="sec wrap pair">
        <div className="pair-item">
          <Plate photo={photos.confectionery} sizes="(min-width: 900px) 60vw, 130vw" pos="78% 50%" />
          <h2 className="h3" data-rise>International Brands</h2>
          <p data-rise>IDFC welcomes opportunities to work with international manufacturers, brand owners, authorised distributors and suppliers seeking to introduce or develop their products in the Kenyan market through appropriate retail, supply and distribution relationships.</p>
        </div>
        <div className="pair-item" id="kenyan-african">
          <Plate photo={photos.carvings} sizes="(min-width: 640px) 60vw, 100vw" pos="70% 30%" />
          <h2 className="h3" data-rise>Kenyan &amp; African Products</h2>
          <p data-rise>We recognise the appeal of authentic African products among international visitors. Our areas of interest include locally produced gifts, crafts, speciality foods, tea, coffee, souvenirs and other distinctive merchandise.</p>
        </div>
      </section>
      <section className="sec mist" id="suppliers">
        <div className="wrap split-75">
          <div>
            <Words>For Manufacturers &amp; Suppliers</Words>
            <p className="lead sup-lead" data-rise>We welcome enquiries from manufacturers, brand owners, wholesalers and authorised distributors interested in supplying our retail operations or exploring wider commercial opportunities in Kenya and the region.</p>
          </div>
          <div data-rise>
            <h3 className="label">Please include in your enquiry</h3>
            <ul className="ticks">
              <li>A brief company profile</li><li>Your product catalogue</li><li>Brand information</li><li>Contact details</li>
            </ul>
            <div className="btns"><Button href={enquiryHref("supplier")}>Become a Supplier</Button></div>
            <ArrowLink href={enquiryHref("brand")}>Enquire about brand representation</ArrowLink>
          </div>
        </div>
      </section>
    </>
  );
}

import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, BedDouble, CalendarDays, CarFront, Compass, Home, MapPin, Palmtree, UtensilsCrossed, UsersRound } from "lucide-react";
import PageShell from "./PageShell";
import JamaicaSlideshow from "./JamaicaSlideshow";
import HomeLocation from "./HomeLocation";
import ListingCard from "./ListingCard";
import NearbyEvents from "./events/NearbyEvents";
import { eventsHref, homeEventsHref, parseEventFilters } from "@/lib/events/filters";
import { categoryFeatureFlags } from "@/lib/feature-flags";
import { getListings } from "@/lib/listings/queries";
import { browseHref, destinations, discoveryHref, parseDestination, type Destination } from "@/lib/discovery/location";
import styles from "./home.module.css";

const categories = [
  { key: "airbnb", label: "Stays", heading: "Beautiful places to stay", icon: Home, path: "/airbnb", image: "photo-1507525428034-b723cf961d3e" },
  { key: "hotel", label: "Hotels", heading: "Hotels & resorts", icon: BedDouble, path: "/hotel", image: "photo-1571896349842-33c89424de2d" },
  { key: "food", label: "Food & dining", heading: "Taste something local", icon: UtensilsCrossed, path: "/food", image: "photo-1658833608786-22c4b4a621de" },
  { key: "transport", label: "Car rentals", heading: "Get around the island", icon: CarFront, path: "/transport", image: "photo-1549317661-bd32c8ce0db2" },
] as const;
const enabledCategories = categories.filter(category => categoryFeatureFlags[category.key]);
type Category = (typeof categories)[number];

const faqs = [
  ["Can I arrange pickup from my hotel?", "Browse transport options and enter your pickup and drop-off locations. Confirm the exact meeting point, pickup time, luggage space, and any additional charges with the provider. Hotel pickup is not automatically included."],
  ["Which currency are prices shown in?", "Booking prices and trip-planner estimates are shown in US dollars (USD). Review the service fee and total at checkout. Payment is arranged with the provider, so confirm the accepted currency and payment method before you travel."],
  ["Is this suitable for children?", "Suitability varies by stay, restaurant, transport service, and activity. Confirm age limits, child pricing, car seats, and accessibility requirements with the provider before reserving."],
  ["What should I bring?", "Start with comfortable clothing, sun protection, water, and footwear suited to your plans. Ask the provider about equipment, dress requirements, and anything specific to your visit."],
  ["What is included, and can I cancel?", "Read the listing highlights and price details, then confirm inclusions, timings, and cancellation terms with the provider before reserving. Transport, meals, guides, and attraction entry should only be assumed included when explicitly confirmed."],
];

async function DiscoverySection({ category, destination }: { category: Category; destination: Destination | "" }) {
  const result = await getListings({
    category: category.key,
    search: { ...(destination ? { where: `${destination}, Jamaica` } : {}), pageSize: "6", sort: "rating" },
  }).catch(error => {
    console.error("Home discovery could not load", category.key, error);
    return null;
  });
  return (
    <section className={styles.listingSection} aria-labelledby={`heading-${category.key}`}>
      <div className={styles.sectionHeading}>
        <div><h3 id={`heading-${category.key}`}>{category.heading}</h3>{result && <p>{result.totalCount} {result.totalCount === 1 ? "listing" : "listings"}{destination ? ` in ${destination}` : " across Jamaica"}</p>}</div>
        <Link className={styles.seeAll} href={browseHref(category.path, destination)}>View all <ArrowRight size={16} /></Link>
      </div>
      {!result ? <div className={styles.empty}><p>We couldn’t load these listings right now. Please try again.</p></div>
        : result.items.length ? <div className={styles.listingGrid}>
          {result.items.slice(0, 4).map(item => <ListingCard key={item.id} {...item} category={category.key} href={`${category.path}/${item.id}`} />)}
        </div> : <div className={styles.empty}>
          <p>No published {category.label.toLowerCase()} listings match this destination.</p>
          {destination && <Link href={discoveryHref("", category.key)}>Explore all Jamaica <ArrowRight size={15} /></Link>}
        </div>}
    </section>
  );
}

function ListingSkeleton({ label }: { label: string }) {
  return <section className={styles.listingSection} aria-busy="true" aria-label={`Loading ${label}`}>
    <div className={styles.sectionHeading}><h3>{label}</h3></div>
    <div className={styles.listingGrid}>{Array.from({ length: 4 }, (_, index) => <div className={styles.skeleton} key={index} />)}</div>
  </section>;
}

export default async function HomePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const search = await searchParams;
  const destination = parseDestination(search.where);
  const rawCategory = Array.isArray(search.category) ? search.category[0] : search.category;
  const selectedCategory = enabledCategories.find(category => category.key === rawCategory)?.key ?? "all";
  const eventDate = selectedCategory === "all" ? parseEventFilters(search).date : "upcoming";
  const filters = { date: eventDate, type: "all" } as const;
  const visibleCategories = enabledCategories.filter(category => selectedCategory === "all" || category.key === selectedCategory);
  return (
    <PageShell showSearch={false} variant="discovery">
      <div className={`${styles.home} ${styles.discoveryHome}`}>
        <div className={styles.discover}>
          <div className={styles.discoveryIntro}>
            <div><p className={styles.place}><MapPin size={15} aria-hidden="true" /> {destination ? `${destination}, Jamaica` : "Jamaica"}</p>
              <h1 id="welcome-title">Find your kind of Jamaica.</h1>
              <p className={styles.introCopy}>Find events, island stays, local food and ways to get around.</p>
            </div>
            <HomeLocation key={`${destination}-${selectedCategory}-${eventDate}`} destination={destination} category={selectedCategory} homeEventDate={eventDate} />
          </div>
          <nav className={styles.categories} aria-label="Discovery categories">
            <Link href={discoveryHref(destination)} prefetch={false} className={styles.chip} aria-current={selectedCategory === "all" ? "page" : undefined}><Compass size={24} aria-hidden="true" /> <span>All experiences</span></Link>
            <Link href={eventsHref(destination, filters)} prefetch={false} className={`${styles.chip} ${styles.eventChip}`}><CalendarDays size={24} aria-hidden="true" /> <span>Events Near You</span></Link>
            {enabledCategories.map(({ key, label, icon: Icon }) => <Link key={key} href={discoveryHref(destination, key)} prefetch={false} className={styles.chip} aria-current={selectedCategory === key ? "page" : undefined}><Icon size={24} aria-hidden="true" /> <span>{label}</span></Link>)}
            <Link href={browseHref("/local-driver", destination)} className={styles.chip}><UsersRound size={24} aria-hidden="true" /> <span>Local drivers</span></Link>
          </nav>

          <JamaicaSlideshow>
            <div className={styles.heroContent}>
              <h2>Experience the island, your way.</h2>
              <p className={styles.heroDescription}>Discover what’s happening today, or plan your next escape.</p>
              <div className={styles.heroActions}><a href="#nearby" className={styles.primary}>Explore Jamaica <ArrowRight size={17} /></a><Link href="/plan" className={styles.heroSecondary}>Plan a trip <ArrowRight size={15} /></Link></div>
            </div>
          </JamaicaSlideshow>

          <section id="nearby" className={styles.nearby} aria-labelledby="nearby-title">
            <div className={styles.nearbyHeading}>
              <h2 id="nearby-title">{destination ? `Discover near ${destination}` : "Discover across Jamaica"}</h2>
              {destination && <Link href={selectedCategory === "all" ? homeEventsHref("", eventDate) : discoveryHref("", selectedCategory)} prefetch={false}>All Jamaica <ArrowRight size={15} /></Link>}
            </div>
            {selectedCategory === "all" && <Suspense key={`events-${destination}-${eventDate}`} fallback={<ListingSkeleton label="Events Near You" />}><NearbyEvents destination={destination} date={eventDate} /></Suspense>}
            {!visibleCategories.length && <div className={styles.empty}><p>More listings are coming soon.</p><Link href="/local-driver">Find a local driver <ArrowRight size={15} /></Link></div>}
            {visibleCategories.map(category => <Suspense key={`${category.key}-${destination}`} fallback={<ListingSkeleton label={category.heading} />}>
              <DiscoverySection category={category} destination={destination} />
            </Suspense>)}
          </section>

          <section className={styles.section} id="experiences">
            <div className={styles.sectionHeading}><h2>Explore by category</h2></div>
            <div className={styles.experienceGrid}>
              <Link href={eventsHref(destination)} prefetch={false} className={styles.experienceCard} style={{ background: "linear-gradient(145deg,#266d52,#123d30)" }}><span className={styles.categoryIcon}><CalendarDays size={21} /></span><span>Events Near You <ArrowRight size={20} /></span></Link>
              {enabledCategories.map(({ key, label, icon: Icon, path, image }) => <Link key={key} href={browseHref(path, destination)} className={styles.experienceCard}
                style={{ backgroundImage: `linear-gradient(0deg,rgba(10,35,26,.83),rgba(10,35,26,.08) 80%),url(https://images.unsplash.com/${image}?auto=format&fit=crop&w=800&q=80)` }}>
                <span className={styles.categoryIcon}><Icon size={21} /></span><span>{label} <ArrowRight size={20} /></span>
              </Link>)}
              <Link href={browseHref("/local-driver", destination)} className={styles.experienceCard} style={{ backgroundImage: "linear-gradient(0deg,rgba(10,35,26,.83),rgba(10,35,26,.08) 80%),url(https://images.unsplash.com/photo-1469474968028-56623f02e42e?auto=format&fit=crop&w=800&q=80)" }}><span className={styles.categoryIcon}><UsersRound size={21} /></span><span>Local drivers <ArrowRight size={20} /></span></Link>
            </div>
          </section>

          <section id="find-your-place" className={styles.planBanner}>
            <div><p className={styles.kicker}>Your itinerary, your way</p><h2>Make room for adventure.</h2><p>Build a free itinerary with daily ideas, a budget in USD and a plan you can share.</p></div>
            <form action="/plan" className={styles.destinationForm}>
              <label htmlFor="destination">Where are you staying?</label>
              <select id="destination" name="destination" defaultValue={`${destination || "Montego Bay"}, Jamaica`}>
                {destinations.map(town => <option key={town.name} value={`${town.name}, Jamaica`}>{town.name}</option>)}
              </select>
              <button className={styles.primary} type="submit">Plan my trip <ArrowRight size={17} /></button>
            </form>
          </section>

          <section className={styles.faqSection}><div><h2>Good to know before you go</h2><Link href="/help" className={styles.helpLink}>Visit the help centre <ArrowRight size={16} /></Link></div><div className={styles.faqs}>{faqs.map(([question, answer]) => <details key={question}><summary>{question}<span aria-hidden="true">+</span></summary><p>{answer}</p></details>)}</div></section>
        </div>
        <footer className={styles.footer}><Link href="/" className={styles.footerBrand}><Palmtree size={23} /> Tourz</Link><div><Link href="/about">Our story</Link><Link href="/become-a-host">Become a host</Link><Link href="/help">Get in touch</Link></div><span>Made for your Jamaica.</span></footer>
      </div>
    </PageShell>
  );
}

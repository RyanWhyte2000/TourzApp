import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Destination } from "@/lib/discovery/location";
import { eventsHref } from "@/lib/events/filters";
import { loadEvents } from "@/lib/events/queries";
import EventCard from "./EventCard";
import styles from "../home.module.css";
import eventStyles from "./events.module.css";

export default async function NearbyEvents({ destination }: { destination: Destination | "" }) {
  const result = await loadEvents(destination, { date: "upcoming", type: "all" }, 1, 4);
  return <section className={styles.listingSection} aria-labelledby="heading-events">
    <div className={styles.sectionHeading}><div><h3 id="heading-events">Events Near You</h3><p>{destination ? `Upcoming events in ${destination}` : "Upcoming events across Jamaica"}</p></div><Link href={eventsHref(destination)} className={styles.seeAll} prefetch={false}>View all <ArrowRight size={16} /></Link></div>
    {!result ? <div className={styles.empty}>Events are temporarily unavailable. Please check back later.</div>
      : result.items.length ? <div className={eventStyles.grid}>{result.items.map(event => <EventCard key={event.id} event={event} />)}</div>
      : <div className={styles.empty}><p>No upcoming published events{destination ? ` in ${destination}` : ""} yet.</p>{destination && <Link href={eventsHref("")}>Explore all Jamaica <ArrowRight size={15} /></Link>}</div>}
  </section>;
}

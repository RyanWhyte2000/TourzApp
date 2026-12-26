import Link from "next/link";
import { ArrowRight, CalendarDays, MapPin } from "lucide-react";
import type { Destination } from "@/lib/discovery/location";
import { eventsHref, eventDates, homeEventsHref, type EventDate } from "@/lib/events/filters";
import { loadEvents } from "@/lib/events/queries";
import EventCard from "./EventCard";
import styles from "../home.module.css";
import eventStyles from "./events.module.css";

export default async function NearbyEvents({ destination, date = "upcoming" }: { destination: Destination | ""; date?: EventDate }) {
  const filters = { date, type: "all" } as const;
  const result = await loadEvents(destination, filters, 1, 4);
  const area = destination || "Jamaica";
  return <section className={`${styles.listingSection} ${styles.eventsSection}`} aria-labelledby="heading-events">
    <div className={styles.sectionHeading}>
      <div><h3 id="heading-events">Events Near You</h3><p className={styles.eventLocation}><MapPin size={15} aria-hidden="true" /> {destination ? `Upcoming events in ${destination}` : "Upcoming events across Jamaica"}</p></div>
      <Link href={eventsHref(destination, filters)} className={styles.seeAll} prefetch={false}>View all <ArrowRight size={16} /></Link>
    </div>
    <nav className={styles.eventDateNav} aria-label="Homepage event dates">
      {eventDates.map(option => <Link key={option.value} href={homeEventsHref(destination, option.value)} aria-current={date === option.value ? "true" : undefined} prefetch={false}>{option.label}</Link>)}
    </nav>
    {!result ? <div className={styles.eventEmpty}><div className={styles.emptyEventIcon}><CalendarDays size={28} aria-hidden="true" /></div><div><strong>Events are temporarily unavailable</strong><p>Please check back later.</p></div></div>
      : result.items.length ? <div className={`${eventStyles.grid} ${styles.homeEventGrid}`}>{result.items.map(event => <EventCard key={event.id} event={event} variant="marketplace" />)}</div>
      : <div className={styles.eventEmpty}>
        <div className={styles.emptyEventIcon}><CalendarDays size={27} aria-hidden="true" /></div>
        <div><strong>No upcoming events {date === "upcoming" ? `in ${area} yet` : "for these dates"}</strong><p>Try another date or explore more of Jamaica.</p></div>
        <Link href={date !== "upcoming" ? homeEventsHref(destination) : eventsHref("")} prefetch={false} className={styles.emptyEventAction}>{date !== "upcoming" ? "See upcoming events" : destination ? "Explore all Jamaica" : "Browse events"} <ArrowRight size={16} /></Link>
      </div>}
  </section>;
}

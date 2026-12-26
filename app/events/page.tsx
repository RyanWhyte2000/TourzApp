import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft, CalendarDays } from "lucide-react";
import PageShell from "../PageShell";
import HomeLocation from "../HomeLocation";
import { discoveryHref, parseDestination, type Destination } from "@/lib/discovery/location";
import { eventsHref, eventDates, eventTypes, parseEventFilters, parseEventPage, type EventFilters } from "@/lib/events/filters";
import { loadEvents } from "@/lib/events/queries";
import EventCard from "./EventCard";
import styles from "../home.module.css";
import eventStyles from "./events.module.css";

export const metadata: Metadata = { title: "Events Near You | Tourz", description: "Discover upcoming events in Jamaica by destination, date and event category." };

async function EventResults({ destination, filters, page }: { destination: Destination | ""; filters: EventFilters; page: number }) {
  const result = await loadEvents(destination, filters, page);
  return <section id="event-results" className={eventStyles.results} aria-labelledby="results-title">
    <h2 id="results-title">{destination ? `Upcoming events in ${destination}` : "Upcoming events across Jamaica"}</h2>
    {!result ? <div className={styles.empty}>Events are temporarily unavailable. Please try again later.</div>
      : result.items.length ? <div className={eventStyles.grid}>{result.items.map(event => <EventCard key={event.id} event={event} />)}</div>
      : <div className={styles.empty}><p>No upcoming published events match these filters.</p><Link href={eventsHref(destination)}>Clear filters</Link>{destination && <Link href={eventsHref("", filters)}>Explore all Jamaica</Link>}</div>}
    {result && (page > 1 || (result.hasMore && page < 1000)) && <nav className={eventStyles.pagination} aria-label="Event result pages">
      {page > 1 && <Link href={eventsHref(destination, filters, page - 1)} prefetch={false}>Previous</Link>}
      <span>Page {page}</span>
      {result.hasMore && page < 1000 && <Link href={eventsHref(destination, filters, page + 1)} prefetch={false}>Next</Link>}
    </nav>}
  </section>;
}
export default async function EventsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const search = await searchParams;
  const destination = parseDestination(search.where);
  const filters = parseEventFilters(search);
  const page = parseEventPage(search.page);
  return <PageShell showSearch={false} variant="discovery">
    <div className={styles.home}><div className={styles.discover}>
      <Link className={eventStyles.back} href={discoveryHref(destination)}><ArrowLeft size={17} /> Back to Explore</Link>
      <div className={styles.intro}><div><p className={styles.place}><CalendarDays size={16} /> {destination ? `${destination}, Jamaica` : "Jamaica"}</p><h1>Events Near You</h1><p className={styles.introCopy}>Find upcoming parties, festivals, sports and local experiences. Times shown in Jamaica time.</p></div></div>
      <HomeLocation key={`${destination}-${filters.date}-${filters.type}`} destination={destination} category="all" eventFilters={filters} />
      <div className={eventStyles.filters}>
        <nav className={eventStyles.filterRow} aria-label="Event date"><span className={eventStyles.filterLabel}>When</span>{eventDates.map(option => <Link key={option.value} href={eventsHref(destination, { ...filters, date: option.value })} aria-current={filters.date === option.value ? "true" : undefined} prefetch={false}>{option.label}</Link>)}</nav>
        <nav className={eventStyles.filterRow} aria-label="Event categories"><span className={eventStyles.filterLabel}>Category</span><Link href={eventsHref(destination, { ...filters, type: "all" })} aria-current={filters.type === "all" ? "true" : undefined} prefetch={false}>All events</Link>{eventTypes.map(option => <Link key={option.value} href={eventsHref(destination, { ...filters, type: option.value })} aria-current={filters.type === option.value ? "true" : undefined} prefetch={false}>{option.label}</Link>)}</nav>
      </div>
      <Suspense key={`${destination}-${filters.date}-${filters.type}-${page}`} fallback={<div className={styles.empty} role="status">Loading events…</div>}><EventResults destination={destination} filters={filters} page={page} /></Suspense>
    </div></div>
  </PageShell>;
}

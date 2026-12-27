import { CalendarDays, MapPin, Ticket, ArrowUpRight } from "lucide-react";
import { eventTypes, safeHttpsUrl } from "@/lib/events/filters";
import { demoTitlePrefix, isDemoEvent } from "@/lib/events/demo";
import type { TourzEvent } from "@/lib/events/queries";
import styles from "./events.module.css";

const day = new Intl.DateTimeFormat("en-JM", { timeZone: "America/Jamaica", weekday: "short", month: "short", day: "numeric", year: "numeric" });
const time = new Intl.DateTimeFormat("en-JM", { timeZone: "America/Jamaica", hour: "numeric", minute: "2-digit" });

export default function EventCard({ event, variant = "default" }: { event: TourzEvent; variant?: "default" | "marketplace" }) {
  const demo = isDemoEvent(event);
  const image = safeHttpsUrl(event.image_url);
  const ticket = demo ? null : safeHttpsUrl(event.ticket_url);
  const price = event.price_from === null ? "Price not listed" : Number(event.price_from) === 0 ? "Free" : `From ${new Intl.NumberFormat("en-JM", { style: "currency", currency: event.currency, currencyDisplay: "code", maximumFractionDigits: 2 }).format(Number(event.price_from))}`;
  const type = eventTypes.find(option => option.value === event.event_type)?.label ?? "Event";
  return <article className={variant === "marketplace" ? `${styles.card} ${styles.marketplaceCard}` : styles.card}>
    <div className={styles.poster}>
      {demo ? <div className={styles.demoArtwork} data-event-type={event.event_type} aria-label="Fictional sample artwork">
        <span className={styles.demoStamp}>DEMO · NOT A REAL EVENT</span>
        <span className={styles.demoPosterTitle}>{event.title.slice(demoTitlePrefix.length)}</span>
        <span className={styles.demoPosterTown}>{event.town}, Jamaica</span>
      </div> : image ? (
        // Public organizer-hosted flyers can use any HTTPS host; no server-side image proxy.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} alt="" loading="lazy" referrerPolicy="no-referrer" />
      ) : <CalendarDays size={42} aria-hidden="true" />}
      <span className={styles.type}>{type}</span>
    </div>
    <div className={styles.cardBody}>
      <p className={styles.date}><CalendarDays size={16} aria-hidden="true" /><time dateTime={event.starts_at}>{day.format(new Date(event.starts_at))} · {time.format(new Date(event.starts_at))}</time></p>
      <h3>{event.title}</h3>
      {demo && <p className={styles.demoNotice}>Fictional test event · No tickets available</p>}
      <p className={styles.venue}><MapPin size={16} aria-hidden="true" /> {event.venue} · {event.town}</p>
      <p className={styles.price}><Ticket size={16} aria-hidden="true" /> {price}</p>
      {(event.description || event.organizer || event.ends_at) && <details className={styles.details}><summary>Event details</summary>
        {event.organizer && <p>Organizer: {event.organizer}</p>}
        {event.ends_at && <p>Ends {day.format(new Date(event.ends_at))} · {time.format(new Date(event.ends_at))}</p>}
        {event.description && <p>{event.description}</p>}
      </details>}
      {ticket && <a className={styles.ticket} href={ticket} rel="noopener noreferrer" target="_blank">Tickets / event website <ArrowUpRight size={15} /></a>}
    </div>
  </article>;
}

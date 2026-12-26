"use client";

import { LocateFixed, MapPin, Search } from "lucide-react";
import { useRef, useState } from "react";
import { destinations, discoveryHref, nearestDestination, type Destination } from "@/lib/discovery/location";
import { eventsHref, homeEventsHref, type EventDate, type EventFilters } from "@/lib/events/filters";
import styles from "./home.module.css";

export default function HomeLocation({ destination, category, eventFilters, homeEventDate, compact = false }: { destination: Destination | ""; category: string; eventFilters?: EventFilters; homeEventDate?: EventDate; compact?: boolean }) {
  const [selected, setSelected] = useState<Destination | "">(destination);
  const [locating, setLocating] = useState(false);
  const [message, setMessage] = useState("");
  const request = useRef(0);

  function href(town: Destination | "") {
    return eventFilters ? eventsHref(town, eventFilters) : homeEventDate && category === "all" ? homeEventsHref(town, homeEventDate) : discoveryHref(town, category);
  }

  function locate() {
    if (!navigator.geolocation) {
      setMessage("Location isn't available on this device. Choose a destination instead.");
      return;
    }
    const current = ++request.current;
    setLocating(true);
    setMessage("");
    navigator.geolocation.getCurrentPosition(position => {
      if (current !== request.current) return;
      setLocating(false);
      const town = nearestDestination(position.coords.latitude, position.coords.longitude);
      if (!town || position.coords.accuracy > 35000) {
        setMessage("We couldn't identify a nearby Jamaican town. Please choose one.");
        return;
      }
      setSelected(town);
      window.location.assign(href(town));
    }, () => {
      if (current !== request.current) return;
      setLocating(false);
      setMessage("We couldn't access your location. You can still choose any destination.");
    }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 });
  }

  return (
    <form className={styles.locationForm} action={eventFilters ? "/events" : "/"} method="get"
      onSubmit={event => {
        event.preventDefault();
        request.current++;
        window.location.assign(href(selected));
      }}>
      <div className={styles.locationField}>
        <MapPin size={22} aria-hidden="true" />
        <div>
          <label htmlFor="home-destination">Explore near</label>
          <select id="home-destination" name="where" value={selected} onChange={event => {
            request.current++;
            setLocating(false);
            setMessage("");
            setSelected(event.target.value as Destination | "");
          }}>
            <option value="">Anywhere in Jamaica</option>
            {destinations.map(town => <option key={town.name} value={town.name}>{town.name}, Jamaica</option>)}
          </select>
        </div>
      </div>
      {!eventFilters && category !== "all" && <input type="hidden" name="category" value={category} />}
      {!eventFilters && homeEventDate && homeEventDate !== "upcoming" && category === "all" && <input type="hidden" name="date" value={homeEventDate} />}
      {eventFilters && <><input type="hidden" name="date" value={eventFilters.date} /><input type="hidden" name="type" value={eventFilters.type} /></>}
      <button type="button" className={styles.locateButton} disabled={locating} onClick={locate}>
        <LocateFixed size={19} aria-hidden="true" /> <span className={styles.locateLabel}>{locating ? "Locating…" : "Use my location"}</span>
      </button>
      <button type="submit" className={styles.searchButton}><Search size={19} aria-hidden="true" /> <span>Explore</span></button>
      <p className={compact && !message ? "sr-only" : styles.locationNote} role="status">{message || "Device location matches the nearest supported town."}</p>
    </form>
  );
}

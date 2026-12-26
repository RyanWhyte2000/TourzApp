// City-level discovery is intentionally coarse: raw device coordinates stay on-device.
// Approximate town centre coordinates, not provider or user locations.
export const destinations = [
  { name: "Montego Bay", latitude: 18.4762, longitude: -77.8939 },
  { name: "Kingston", latitude: 17.9712, longitude: -76.7936 },
  { name: "Negril", latitude: 18.2684, longitude: -78.3472 },
  { name: "Ocho Rios", latitude: 18.4074, longitude: -77.1031 },
  { name: "Port Antonio", latitude: 18.1762, longitude: -76.4509 },
  { name: "Falmouth", latitude: 18.4936, longitude: -77.6559 },
  { name: "Runaway Bay", latitude: 18.4596, longitude: -77.3281 },
  { name: "Treasure Beach", latitude: 17.8791, longitude: -77.7661 },
  { name: "Mandeville", latitude: 18.0417, longitude: -77.5071 },
  { name: "Spanish Town", latitude: 17.994, longitude: -76.9569 },
] as const;

export type Destination = (typeof destinations)[number]["name"];

export function parseDestination(value?: string | string[]): Destination | "" {
  const input = (Array.isArray(value) ? value[0] : value)?.split(",")[0].trim().toLowerCase();
  return destinations.find(town => town.name.toLowerCase() === input)?.name ?? "";
}

export function nearestDestination(latitude: number, longitude: number): Destination | "" {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) ||
      latitude < 17.7 || latitude > 18.6 || longitude < -78.5 || longitude > -76.1) return "";
  const radians = Math.PI / 180;
  const distance = (town: (typeof destinations)[number]) => {
    const dLat = (town.latitude - latitude) * radians;
    const dLon = (town.longitude - longitude) * radians;
    const a = Math.sin(dLat / 2) ** 2 +
      Math.cos(latitude * radians) * Math.cos(town.latitude * radians) * Math.sin(dLon / 2) ** 2;
    return 6371 * 2 * Math.asin(Math.sqrt(Math.min(1, a)));
  };
  const nearest = destinations.reduce((best, town) => distance(town) < distance(best) ? town : best);
  return distance(nearest) <= 35 ? nearest.name : "";
}

export function discoveryHref(destination: Destination | "", category: string = "all") {
  const query = new URLSearchParams();
  if (destination) query.set("where", destination);
  if (category !== "all") query.set("category", category);
  return `/${query.size ? "?" + query.toString() : ""}#nearby`;
}

export function browseHref(path: string, destination: Destination | "") {
  return destination ? `${path}?${new URLSearchParams({ where: `${destination}, Jamaica` })}` : path;
}

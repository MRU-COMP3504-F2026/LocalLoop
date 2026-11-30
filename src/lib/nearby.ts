export const NEARBY_METERS = 15_000;

export type PlacePoint = {
  latitude: number;
  longitude: number;
};

export type RoutedPlace = {
  id: string;
  address: string;
};

const located = new Map<string, PlacePoint | null>();
let lookupChain = Promise.resolve();

function paced<T>(task: () => Promise<T>) {
  const run = lookupChain.then(async () => {
    const result = await task();
    await new Promise((resolve) => setTimeout(resolve, 1100));
    return result;
  });
  lookupChain = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

export function distanceMeters(from: PlacePoint, to: PlacePoint) {
  const earth = 6371000;
  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const lat = radians(to.latitude - from.latitude);
  const lng = radians(to.longitude - from.longitude);
  const fromLat = radians(from.latitude);
  const toLat = radians(to.latitude);
  const haversine =
    Math.sin(lat / 2) ** 2 + Math.cos(fromLat) * Math.cos(toLat) * Math.sin(lng / 2) ** 2;
  return 2 * earth * Math.asin(Math.min(1, Math.sqrt(haversine)));
}

export function isNearby(meters: number) {
  return Number.isFinite(meters) && meters >= 0 && meters <= NEARBY_METERS;
}

export function formatDistance(meters: number) {
  if (meters < 1000) {
    const rounded = Math.max(50, Math.round(meters / 50) * 50);
    return `${rounded} m away`;
  }
  const km = meters / 1000;
  const shown = km < 10 ? km.toFixed(1) : String(Math.round(km));
  return `${shown} km away`;
}

export function rememberPoint(address: string, point: PlacePoint) {
  const key = address.trim().toLowerCase();
  if (!key) return;
  located.set(key, point);
}

export function rememberedPoints() {
  const saved: Record<string, PlacePoint> = {};
  for (const [address, point] of located) {
    if (point) saved[address] = point;
  }
  return saved;
}

export async function locateAddress(address: string, fetchImpl: typeof fetch = fetch) {
  const key = address.trim().toLowerCase();
  if (!key) return null;
  if (located.has(key)) return located.get(key) ?? null;

  const point = await paced(async () => {
    const url = new URL("https://nominatim.openstreetmap.org/search");
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("limit", "1");
    url.searchParams.set("q", address.trim());

    const response = await fetchImpl(url, {
      headers: { Accept: "application/json", "User-Agent": "LocalLoop/0.1 (COMP3504 student project)" },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return null;

    const payload = (await response.json().catch(() => null)) as Array<{ lat?: string; lon?: string }> | null;
    const latitude = Number(payload?.[0]?.lat);
    const longitude = Number(payload?.[0]?.lon);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
    return { latitude, longitude };
  });

  if (point) located.set(key, point);
  return point;
}

export async function nearbyDistances(
  origin: PlacePoint,
  places: RoutedPlace[],
  fetchImpl: typeof fetch = fetch,
) {
  const distances = new Map<string, number>();
  let next = 0;
  let locatedCount = 0;

  async function worker() {
    while (next < places.length) {
      const place = places[next++];
      const point = await locateAddress(place.address, fetchImpl);
      if (!point) continue;
      locatedCount += 1;
      const meters = distanceMeters(origin, point);
      if (Number.isFinite(meters) && meters >= 0) distances.set(place.id, meters);
    }
  }

  const workers = Math.min(4, places.length);
  await Promise.all(Array.from({ length: workers }, () => worker()));
  if (places.length > 0 && locatedCount === 0) {
    throw new Error("Address lookup is unavailable right now.");
  }
  return distances;
}

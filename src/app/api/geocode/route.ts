import { NextResponse } from "next/server";

const NOMINATIM_URL = "https://nominatim.openstreetmap.org/search";
const CALGARY = { latitude: 51.0447, longitude: -114.0719 };

const suggestionCache = new Map<string, { expires: number; results: Suggestion[] }>();

type Suggestion = {
  latitude: number;
  longitude: number;
  title: string;
  subtitle: string;
  label: string;
};

// avenue/sw/etc show up on tons of streets, so they don't count as "the same street"
const skipWords = new Set([
  "street", "st", "avenue", "ave", "av", "road", "rd", "drive", "dr",
  "boulevard", "blvd", "crescent", "cres", "cr", "trail", "trl", "tr",
  "place", "pl", "court", "ct", "lane", "ln", "way", "highway", "hwy",
  "ne", "nw", "se", "sw", "n", "s", "e", "w",
]);

const shortForms: Record<string, string> = {
  st: "street",
  ave: "avenue",
  av: "avenue",
  rd: "road",
  dr: "drive",
  blvd: "boulevard",
  cres: "crescent",
  ct: "court",
  ln: "lane",
  pl: "place",
  tr: "trail",
  trl: "trail",
  hwy: "highway",
};

const otherCities = ["airdrie", "cochrane", "okotoks", "chestermere", "edmonton", "banff", "canmore", "strathmore", "high river", "red deer"];

type NominatimAddress = {
  house_number?: string;
  road?: string;
  suburb?: string;
  neighbourhood?: string;
  city?: string;
  town?: string;
  village?: string;
  state?: string;
};

type NominatimPlace = {
  lat?: string;
  lon?: string;
  name?: string;
  category?: string;
  type?: string;
  address?: NominatimAddress;
};

type Ranked = Suggestion & { rank: number; distance: number; key: string };

function clean(value: string) {
  return value.toLowerCase().replace(/[.,#]/g, " ").replace(/\s+/g, " ").trim();
}

function words(value: string) {
  return clean(value).split(" ").filter((word) => word.length > 0);
}

function expand(query: string) {
  return query
    .split(/\s+/)
    .map((token) => {
      const bare = token.replace(/[.,]/g, "").toLowerCase();
      return shortForms[bare] ?? token;
    })
    .join(" ");
}

function explicitCity(query: string) {
  const text = clean(query);
  if (/\bcalgary\b/.test(text)) return "calgary";
  for (const city of otherCities) {
    if (text === city || text.endsWith(` ${city}`)) return city;
  }
  return null;
}

function wantedCity(query: string) {
  return explicitCity(query) ?? "calgary";
}

function searchText(query: string) {
  const expanded = expand(query);
  if (explicitCity(expanded)) return expanded;
  return `${expanded}, Calgary`;
}

function sameStreet(street: string, query: string) {
  const typed = new Set(words(query));
  const streetWords = words(street);
  const important = streetWords.filter((word) => !skipWords.has(word));
  const needed = important.length > 0 ? important : streetWords;
  if (needed.length === 0) return false;
  for (const word of needed) {
    if (!typed.has(word)) return false;
  }
  return true;
}

function placeCity(address: NominatimAddress) {
  return clean(address.city || address.town || address.village || "");
}

function distanceMeters(fromLat: number, fromLng: number, toLat: number, toLng: number) {
  const toRad = Math.PI / 180;
  const x = (toLng - fromLng) * toRad * Math.cos(((fromLat + toLat) / 2) * toRad);
  const y = (toLat - fromLat) * toRad;
  return Math.hypot(x, y) * 6_371_000;
}

function readBias(url: URL) {
  const latRaw = url.searchParams.get("lat");
  const lngRaw = url.searchParams.get("lng");
  const latitude = latRaw === null ? Number.NaN : Number(latRaw);
  const longitude = lngRaw === null ? Number.NaN : Number(lngRaw);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return CALGARY;
  if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) return CALGARY;
  return { latitude, longitude };
}

function choosePlaceName(name: string, road: string, query: string, isHouse: boolean) {
  const options: string[] = [];
  if (road && sameStreet(road, query)) options.push(road);
  if (!isHouse && name && sameStreet(name, query)) options.push(name);
  if (options.length === 0) return "";
  options.sort((a, b) => words(b).length - words(a).length);
  return options[0];
}

function suggestionsFromNominatim(rows: NominatimPlace[], query: string, bias: { latitude: number; longitude: number }): Suggestion[] {
  const typedNumber = query.match(/^(\d+[a-zA-Z]?)\b/)?.[1] ?? "";
  const city = wantedCity(query);
  const ranked: Ranked[] = [];

  for (const row of rows) {
    const latitude = Number(row.lat);
    const longitude = Number(row.lon);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) continue;

    const address = row.address ?? {};
    const state = clean(address.state ?? "");
    if (state && state !== "alberta" && state !== "ab") continue;

    const road = address.road || "";
    const name = row.name || "";
    const isHighway = row.category === "highway";
    const listedNumber = address.house_number ?? "";
    const isHouse = listedNumber !== "";
    const placeName = choosePlaceName(name, road, query, isHouse);
    if (!placeName) continue;

    const here = placeCity(address);
    if (here && here !== city) continue;

    const street = road && sameStreet(road, query) ? road : placeName;
    const onStreet = sameStreet(street, query);
    const exact = typedNumber !== "" && listedNumber !== "" && clean(listedNumber) === clean(typedNumber);
    const numberIsTheStreet = typedNumber !== "" && words(street).includes(clean(typedNumber));
    const useTyped = typedNumber !== "" && onStreet && !exact && !numberIsTheStreet;
    const number = useTyped ? typedNumber : listedNumber;
    const title = [number, placeName].filter(Boolean).join(" ");
    const subtitle = [address.suburb || address.neighbourhood, address.city || address.town || address.village, address.state]
      .filter((part) => part && clean(part) !== clean(title))
      .join(", ");
    const label = [title, subtitle].filter(Boolean).join(", ");

    let rank = 3;
    if (exact) rank = 0;
    else if (isHighway) rank = 1;
    else if (row.category === "railway") rank = 4;
    else rank = 2;

    ranked.push({
      latitude,
      longitude,
      title,
      subtitle,
      label,
      rank,
      distance: distanceMeters(bias.latitude, bias.longitude, latitude, longitude),
      key: [number, placeName, here || city, address.state ?? ""].join("|").toLowerCase(),
    });
  }

  const hasStreet = ranked.some((row) => row.rank === 1);
  const considered = hasStreet ? ranked.filter((row) => row.rank <= 2) : ranked;
  const inCity = considered.filter((row) => row.subtitle.toLowerCase().includes(city) || row.title.toLowerCase().includes(city));
  const pool = inCity.length > 0 ? inCity : considered;
  pool.sort((a, b) => a.rank - b.rank || a.distance - b.distance);

  const kept = new Map<string, Ranked>();
  for (const row of pool) {
    const previous = kept.get(row.key);
    if (previous && previous.rank <= row.rank) continue;
    kept.set(row.key, row);
  }

  return [...kept.values()]
    .sort((a, b) => a.rank - b.rank || a.distance - b.distance)
    .slice(0, 6)
    .map(({ latitude, longitude, title, subtitle, label }) => ({ latitude, longitude, title, subtitle, label }));
}

const lookupHeaders = {
  Accept: "application/json",
  "Accept-Language": "en",
  "User-Agent": "LocalLoop/0.1 (COMP3504 student project)",
};

const directionWords = new Set(["n", "s", "ne", "nw", "se", "sw"]);
const streetWords = new Set(["street", "avenue", "road", "drive", "boulevard", "crescent", "lane", "trail", "way"]);

function hasDirection(query: string) {
  return words(query).some((word) => directionWords.has(word));
}

function asksForStreet(query: string) {
  return words(query).some((word) => streetWords.has(word));
}

function isMatchingHighway(row: NominatimPlace, query: string) {
  if (row.category !== "highway") return false;
  const road = row.address?.road || "";
  const name = row.name || "";
  return sameStreet(road, query) || sameStreet(name, query);
}

async function fetchPlaces(text: string, bias: { latitude: number; longitude: number }, signal: AbortSignal) {
  const url = new URL(NOMINATIM_URL);
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("addressdetails", "1");
  url.searchParams.set("limit", "20");
  url.searchParams.set("countrycodes", "ca");
  url.searchParams.set("q", text);
  const padLat = 0.45;
  const padLng = 0.7;
  url.searchParams.set(
    "viewbox",
    `${bias.longitude - padLng},${bias.latitude + padLat},${bias.longitude + padLng},${bias.latitude - padLat}`,
  );

  const response = await fetch(url, { headers: lookupHeaders, cache: "no-store", signal });
  if (!response.ok) return [];
  const payload = (await response.json().catch(() => null)) as NominatimPlace[] | null;
  return Array.isArray(payload) ? payload : [];
}

async function nominatimSuggestions(query: string, bias: { latitude: number; longitude: number }, signal: AbortSignal) {
  const primary = await fetchPlaces(searchText(query), bias, signal);
  let rows = primary;
  // "centre street" is a station; the road itself is centre street n / s
  if (asksForStreet(query) && !hasDirection(query) && !primary.some((row) => isMatchingHighway(row, query))) {
    const extras = await Promise.all(
      ["N", "S", "NE", "NW", "SE", "SW"].map((dir) =>
        fetchPlaces(searchText(`${query} ${dir}`), bias, signal).catch(() => [] as NominatimPlace[]),
      ),
    );
    rows = primary.concat(...extras);
  }
  return suggestionsFromNominatim(rows, query, bias);
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const query = expand(url.searchParams.get("q")?.trim() ?? "");

  if (!query || query.length > 200) {
    return NextResponse.json({ error: "Type an address to look up." }, { status: 400 });
  }

  const bias = readBias(url);
  const cacheKey = `v3|${query.toLowerCase()}|${bias.latitude.toFixed(2)}|${bias.longitude.toFixed(2)}`;
  const cached = suggestionCache.get(cacheKey);
  if (cached && cached.expires > Date.now()) {
    return NextResponse.json({ results: cached.results });
  }

  const timeout = new AbortController();
  const timer = setTimeout(() => timeout.abort(), 7000);
  const stop = () => timeout.abort();
  if (request.signal.aborted) stop();
  else request.signal.addEventListener("abort", stop, { once: true });

  try {
    const results = await nominatimSuggestions(query, bias, timeout.signal);
    suggestionCache.set(cacheKey, { expires: Date.now() + 10 * 60 * 1000, results });
    return NextResponse.json({ results });
  } catch (error) {
    if (request.signal.aborted || (error instanceof Error && error.name === "AbortError")) {
      return NextResponse.json({ results: [] });
    }
    return NextResponse.json({ error: "Address lookup is unavailable right now." }, { status: 502 });
  } finally {
    clearTimeout(timer);
  }
}

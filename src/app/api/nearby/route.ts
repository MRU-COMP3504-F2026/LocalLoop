import { NextResponse } from "next/server";
import { loadAddressPoints, saveAddressPoints } from "@/lib/addressPoints";
import { listBusinesses, type BusinessRecord } from "@/lib/database";
import { nearbyDistances } from "@/lib/nearby";

type NearbyBusiness = BusinessRecord & { distanceMeters: number };

const cache = new Map<string, { expires: number; businesses: NearbyBusiness[] }>();

function shopAddress(business: BusinessRecord) {
  const street = (business.address ?? "").trim();
  const area = (business.location ?? "").trim();
  if (street && area && area.toLowerCase().includes(street.toLowerCase())) return area;
  if (street && area) return `${street}, ${area}`;
  return street || area;
}

function coordinate(value: string | null, limit: number) {
  const number = Number(value);
  if (!Number.isFinite(number) || number < -limit || number > limit) return null;
  return Math.round(number * 1000) / 1000;
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const latitude = coordinate(params.get("lat"), 90);
  const longitude = coordinate(params.get("lng"), 180);
  if (latitude === null || longitude === null) {
    return NextResponse.json({ error: "Add a location to see shops near you." }, { status: 400 });
  }

  let businesses: BusinessRecord[];
  try {
    businesses = await listBusinesses();
  } catch {
    return NextResponse.json({ error: "Couldn't load shops just now." }, { status: 502 });
  }

  const places = businesses.flatMap((business) => {
    const address = shopAddress(business);
    if (!address) return [];
    return [{ id: business.business_id, address }];
  });

  const key = `v2|${latitude}|${longitude}|${places.map((place) => place.address).sort().join("||")}`;
  const saved = cache.get(key);
  if (saved && saved.expires > Date.now()) {
    return NextResponse.json({ businesses: saved.businesses });
  }

  let distances: Map<string, number>;
  try {
    loadAddressPoints();
    distances = await nearbyDistances({ latitude, longitude }, places);
    saveAddressPoints();
  } catch {
    return NextResponse.json({ error: "Couldn't check which shops are nearby." }, { status: 502 });
  }

  const nearby = businesses
    .flatMap((business) => {
      const meters = distances.get(business.business_id);
      if (meters === undefined) return [];
      return [{ ...business, distanceMeters: meters }];
    })
    .sort((a, b) => a.distanceMeters - b.distanceMeters);

  cache.set(key, { expires: Date.now() + 10 * 60 * 1000, businesses: nearby });
  return NextResponse.json({ businesses: nearby });
}

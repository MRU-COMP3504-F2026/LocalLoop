"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { BusinessCard } from "@/components/explore/businessCard";
import { useUserLocation } from "@/context/userLocationContext";
import { formatDistance } from "@/lib/nearby";
import type { BusinessRecord } from "@/lib/database";

type NearbyBusiness = BusinessRecord & { distanceMeters: number };

const PAGE_SIZE = 10;
const MAX_PAGES = 10;
const DEFAULT_DISTANCE = "10000";

const DISTANCES = [
  { label: "Within 10 km", meters: DEFAULT_DISTANCE },
  { label: "Within 5 km", meters: "5000" },
  { label: "Within 1 km", meters: "1000" },
  { label: "Any distance", meters: "" },
];

const INTERESTS_KEY = "localloop-shopper-interests";
const PREF_KEY = "localloop-shopper-prefs";

const INTEREST_ALIASES: Record<string, string[]> = {
  coffee: ["coffee", "cafe", "café", "espresso", "roaster"],
  books: ["book"],
  ceramics: ["ceramic", "pottery"],
  clothing: ["clothing", "apparel"],
  markets: ["market"],
  workshops: ["workshop"],
};

const fieldClass =
  "mt-2 h-12 w-full rounded-2xl border border-transparent bg-loop-cream px-4 text-base text-loop-green-dark outline-none focus:border-loop-green";

function readInterests() {
  if (typeof window === "undefined") return [];
  try {
    const saved = JSON.parse(window.localStorage.getItem(INTERESTS_KEY) ?? "[]");
    if (!Array.isArray(saved)) return [];
    return saved.filter((item): item is string => typeof item === "string" && item.trim().length > 0);
  } catch {
    return [];
  }
}

function readMatchInterests() {
  if (typeof window === "undefined") return true;
  try {
    const saved = JSON.parse(window.localStorage.getItem(PREF_KEY) ?? "null") as { matchInterests?: unknown } | null;
    if (saved && typeof saved.matchInterests === "boolean") return saved.matchInterests;
  } catch {
    // leave the default on
  }
  return true;
}

function interestNeedles(interest: string) {
  const word = interest.trim().toLowerCase();
  if (!word) return [];
  const aliases = INTEREST_ALIASES[word] ?? [];
  const stemmed = word.endsWith("s") && word.length > 4 ? [word.slice(0, -1)] : [];
  return [...new Set([word, ...stemmed, ...aliases])];
}

function matchesInterests(business: NearbyBusiness, interests: string[]) {
  const text = [business.name, business.category, business.description].filter(Boolean).join(" ").toLowerCase();
  return interests.some((interest) => interestNeedles(interest).some((needle) => text.includes(needle)));
}

function categoryParts(value: string | null) {
  return (value ?? "")
    .split("·")
    .map((part) => part.trim())
    .filter(Boolean);
}

function rounded(value: number) {
  return Math.round(value * 1000) / 1000;
}

export default function ExploreList() {
  const { location } = useUserLocation();
  const [businesses, setBusinesses] = useState<NearbyBusiness[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(0);
  const [nameQuery, setNameQuery] = useState("");
  const [category, setCategory] = useState("");
  const [maxDistance, setMaxDistance] = useState(DEFAULT_DISTANCE);
  const [interests, setInterests] = useState<string[]>([]);
  const [useInterests, setUseInterests] = useState(true);
  const [filtersReady, setFiltersReady] = useState(false);
  const listRef = useRef<HTMLUListElement>(null);
  const DEFAULT_BUSINESS_IMAGE = "/images/business-1.jpg";
  const latitude = location ? rounded(location.latitude) : null;
  const longitude = location ? rounded(location.longitude) : null;

  useEffect(() => {
    if (latitude === null || longitude === null) {
      setBusinesses([]);
      setError(null);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setError(null);
    setPage(0);

    fetch(`/api/nearby?lat=${latitude}&lng=${longitude}`, { signal: controller.signal })
      .then(async (response) => {
        const payload = (await response.json().catch(() => null)) as { businesses?: NearbyBusiness[]; error?: string } | null;
        if (!response.ok) throw new Error(payload?.error || "Couldn't check which shops are nearby.");
        return payload?.businesses ?? [];
      })
      .then((rows) => {
        if (!controller.signal.aborted) setBusinesses(rows);
      })
      .catch((loadError: Error) => {
        if (controller.signal.aborted) return;
        setBusinesses([]);
        setError(loadError.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [latitude, longitude]);

  useEffect(() => {
    setInterests(readInterests());
    setUseInterests(readMatchInterests());
    setFiltersReady(true);
  }, []);

  const categories = useMemo(() => {
    const names = new Set<string>();
    for (const business of businesses) {
      for (const part of categoryParts(business.category)) names.add(part);
    }
    return [...names].sort((a, b) => a.localeCompare(b));
  }, [businesses]);

  const filtered = useMemo(() => {
    const name = nameQuery.trim().toLowerCase();
    const limit = maxDistance ? Number(maxDistance) : null;
    const byInterest = useInterests && interests.length > 0 && !name && !category;
    const matches = businesses
      .filter((business) => {
        if (name && !business.name.toLowerCase().includes(name)) return false;
        if (category && !categoryParts(business.category).some((part) => part.toLowerCase() === category.toLowerCase())) {
          return false;
        }
        if (byInterest && !matchesInterests(business, interests)) return false;
        if (limit !== null && business.distanceMeters > limit) return false;
        return true;
      })
      .sort((a, b) => a.distanceMeters - b.distanceMeters);

    // a named search can reach a shop however far it is. an open search stays on the first 10 pages.
    if (limit === null && !name) return matches.slice(0, PAGE_SIZE * MAX_PAGES);
    return matches;
  }, [businesses, nameQuery, category, maxDistance, interests, useInterests]);

  useEffect(() => {
    setPage(0);
  }, [nameQuery, category, maxDistance, useInterests]);

  if (!location) {
    return <p className="text-loop-green">Add a location above to see shops near you.</p>;
  }

  function getBusinessImages(business: BusinessRecord): string[] {
    const hours = business.opening_hours as { image_urls?: unknown } | null;
    const urls = hours?.image_urls;
    if (!Array.isArray(urls)) return [];
    return urls.filter((url): url is string => typeof url === "string" && url.length > 0);
  }

  function getBusinessImage(business: BusinessRecord): string {
    return getBusinessImages(business)[0] ?? DEFAULT_BUSINESS_IMAGE;
  }

  const namedSearch = nameQuery.trim().length > 0;
  const interestFilter = filtersReady && useInterests && interests.length > 0 && !namedSearch && !category;
  const showResults = !loading && !error && filtersReady;
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount - 1);
  const visible = filtered.slice(currentPage * PAGE_SIZE, currentPage * PAGE_SIZE + PAGE_SIZE);

  function showPage(next: number) {
    setPage(next);
    listRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <>
    <div className="mb-6">
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <label className="block text-sm sm:col-span-2 lg:col-span-1">
        Business name
        <input
          value={nameQuery}
          onChange={(event) => setNameQuery(event.target.value)}
          placeholder="Type a shop name"
          className={fieldClass}
        />
      </label>
      <label className="block text-sm">
        Category
        <select value={category} onChange={(event) => setCategory(event.target.value)} className={fieldClass}>
          <option value="">Any category</option>
          {categories.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm">
        Distance
        <select value={maxDistance} onChange={(event) => setMaxDistance(event.target.value)} className={fieldClass}>
          {DISTANCES.map((option) => (
            <option key={option.label} value={option.meters}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
    </div>
    {filtersReady && interests.length > 0 ? (
      <button
        type="button"
        aria-pressed={useInterests}
        onClick={() => setUseInterests((on) => !on)}
        className={`mt-3 inline-flex h-10 items-center rounded-full px-4 text-sm font-semibold ${
          useInterests ? "bg-loop-green-dark text-white" : "border border-loop-border bg-white text-loop-green-dark"
        }`}
      >
        My interests
      </button>
    ) : null}
    </div>
    {loading || !filtersReady ? <p className="text-loop-green">Looking for shops near you...</p> : null}
    {error ? <p className="text-sm text-red-700">{error}</p> : null}
    {showResults && businesses.length === 0 ? (
      <p className="text-loop-green">No shops to show from there.</p>
    ) : null}
    {showResults && businesses.length > 0 && filtered.length === 0 ? (
      <p className="text-loop-green">{interestFilter ? "No shops match your interests." : "No shops match that search."}</p>
    ) : null}
    {showResults && visible.length > 0 ? (
    <>
    <ul ref={listRef} className="grid scroll-mt-24 gap-4 md:grid-cols-2">
      {visible.map((business) => (
        <li key={business.business_id} className="rounded-[28px] bg-white p-5">
          <BusinessCard
            id={business.business_id}
            name={business.name}
            imageUrl={getBusinessImage(business)}
            category={business.category ?? ""}
            location={business.location ?? business.address ?? ""}
            description={business.description ?? ""}
            distance={formatDistance(business.distanceMeters)}
          />
        </li>
      ))}
    </ul>
    {pageCount > 1 ? (
      <div className="mt-6 flex items-center justify-center gap-3">
        <button
          type="button"
          aria-label="Previous page"
          disabled={currentPage === 0}
          onClick={() => showPage(currentPage - 1)}
          className="inline-flex h-9 w-9 items-center justify-center rounded-full text-loop-green-dark hover:bg-loop-sage disabled:opacity-30"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden="true">
            <path d="M14.5 6.5 9 12l5.5 5.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <p className="text-sm text-loop-green">
          Page {currentPage + 1} of {pageCount}
        </p>
        <button
          type="button"
          aria-label="Next page"
          disabled={currentPage >= pageCount - 1}
          onClick={() => showPage(currentPage + 1)}
          className="inline-flex h-9 w-9 items-center justify-center rounded-full text-loop-green-dark hover:bg-loop-sage disabled:opacity-30"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden="true">
            <path d="M9.5 6.5 15 12l-5.5 5.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
    ) : null}
    </>
    ) : null}
    </>
  );
}
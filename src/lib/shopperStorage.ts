export const INTERESTS_KEY = "localloop-shopper-interests";
export const SHOPPER_PREFS_KEY = "localloop-shopper-prefs";

export function readInterests() {
  if (typeof window === "undefined") return [];
  try {
    const saved = JSON.parse(window.localStorage.getItem(INTERESTS_KEY) ?? "[]");
    if (!Array.isArray(saved)) return [];
    return saved.filter((item): item is string => typeof item === "string" && item.trim().length > 0);
  } catch {
    return [];
  }
}

export function writeInterests(interests: string[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(INTERESTS_KEY, JSON.stringify(interests));
}

export function readMatchInterests() {
  if (typeof window === "undefined") return true;
  try {
    const saved = JSON.parse(window.localStorage.getItem(SHOPPER_PREFS_KEY) ?? "null") as { matchInterests?: unknown } | null;
    if (saved && typeof saved.matchInterests === "boolean") return saved.matchInterests;
  } catch {
    // leave the default on
  }
  return true;
}

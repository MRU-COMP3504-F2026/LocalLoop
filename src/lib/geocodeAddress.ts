export type AddressSuggestion = {
  latitude: number;
  longitude: number;
  label: string;
  title: string;
  subtitle: string;
};

export async function searchAddresses(
  query: string,
  signal?: AbortSignal,
  near?: { latitude: number; longitude: number },
): Promise<AddressSuggestion[]> {
  const params = new URLSearchParams({ q: query });
  if (near && Number.isFinite(near.latitude) && Number.isFinite(near.longitude)) {
    params.set("lat", near.latitude.toFixed(2));
    params.set("lng", near.longitude.toFixed(2));
  }
  const response = await fetch(`/api/geocode?${params.toString()}`, { signal });
  const body = (await response.json().catch(() => null)) as { results?: AddressSuggestion[]; error?: string } | null;

  if (!response.ok || !body || !Array.isArray(body.results)) {
    throw new Error(body?.error || "Address lookup is unavailable right now.");
  }

  return body.results;
}

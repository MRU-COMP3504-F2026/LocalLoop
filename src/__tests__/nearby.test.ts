import { distanceMeters, formatDistance, isNearby, locateAddress, NEARBY_METERS } from "@/lib/nearby";

describe("nearby shops", () => {
  it("keeps a short hop and drops a long one", () => {
    const downtown = { latitude: 51.045, longitude: -114.071 };
    const kensington = { latitude: 51.0525, longitude: -114.085 };
    const edmonton = { latitude: 53.5461, longitude: -113.4938 };
    const close = distanceMeters(downtown, kensington);
    const far = distanceMeters(downtown, edmonton);

    expect(isNearby(close)).toBe(true);
    expect(close).toBeLessThan(NEARBY_METERS);
    expect(isNearby(far)).toBe(false);
    expect(formatDistance(800)).toBe("800 m away");
    expect(formatDistance(close)).toMatch(/km away/);
  });

  it("reads the first coordinates from an address lookup", async () => {
    const fetchImpl = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => [{ lat: "51.0525", lon: "-114.085" }],
    });

    const point = await locateAddress("Kensington Road NW, Calgary", fetchImpl as unknown as typeof fetch);
    expect(point).toEqual({ latitude: 51.0525, longitude: -114.085 });
  });
});

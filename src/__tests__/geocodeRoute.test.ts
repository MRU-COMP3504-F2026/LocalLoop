/**
 * @jest-environment node
 */
// address suggestions. a typed house number still shows up when the map only has the street
import { GET } from "@/app/api/geocode/route";

function nominatimResponse(rows: unknown[]) {
  return {
    ok: true,
    json: async () => rows,
  };
}

describe("GET /api/geocode", () => {
  beforeEach(() => {
    global.fetch = jest.fn();
  });

  it("returns a street address with its house number", async () => {
    (global.fetch as jest.Mock).mockResolvedValue(
      nominatimResponse([
        {
          category: "place",
          type: "house",
          name: "800",
          lat: "51.0455062",
          lon: "-114.0564712",
          address: {
            house_number: "800",
            road: "Macleod Trail SE",
            suburb: "Downtown Commercial Core",
            city: "Calgary",
            state: "Alberta",
          },
        },
      ]),
    );

    const response = await GET(new Request("http://localhost/api/geocode?q=800%20Macleod%20Trail%20SE"));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      results: [
        {
          latitude: 51.0455062,
          longitude: -114.0564712,
          title: "800 Macleod Trail SE",
          subtitle: "Downtown Commercial Core, Calgary, Alberta",
          label: "800 Macleod Trail SE, Downtown Commercial Core, Calgary, Alberta",
        },
      ],
    });
    expect((global.fetch as jest.Mock).mock.calls[0][1].headers["User-Agent"]).toContain("LocalLoop");
  });

  it("keeps a typed house number on the matching street", async () => {
    (global.fetch as jest.Mock).mockResolvedValue(
      nominatimResponse([
        {
          category: "highway",
          type: "tertiary",
          name: "Kensington Road NW",
          lat: "51.0525217",
          lon: "-114.0932563",
          address: {
            road: "Kensington Road NW",
            suburb: "Hillhurst",
            city: "Calgary",
            state: "Alberta",
          },
        },
        {
          category: "highway",
          type: "tertiary",
          name: "Kensington Road NW",
          lat: "51.0525003",
          lon: "-114.114398",
          address: {
            road: "Kensington Road NW",
            suburb: "West Hillhurst",
            city: "Calgary",
            state: "Alberta",
          },
        },
      ]),
    );

    const response = await GET(
      new Request("http://localhost/api/geocode?q=15%20Kensington%20Road%20NW%20Calgary"),
    );
    const body = await response.json();

    expect(body.results).toEqual([
      {
        latitude: 51.0525217,
        longitude: -114.0932563,
        title: "15 Kensington Road NW",
        subtitle: "Hillhurst, Calgary, Alberta",
        label: "15 Kensington Road NW, Hillhurst, Calgary, Alberta",
      },
    ]);
  });

  it("uses the typed house number instead of a nearby one on that street", async () => {
    (global.fetch as jest.Mock).mockResolvedValue(
      nominatimResponse([
        {
          category: "place",
          type: "house",
          name: "3320",
          lat: "51.0380995",
          lon: "-114.1347366",
          address: {
            house_number: "3320",
            road: "17 Avenue SW",
            suburb: "Killarney",
            city: "Calgary",
            state: "Alberta",
          },
        },
        {
          category: "place",
          type: "house",
          name: "1234",
          lat: "51.0160255",
          lon: "-114.0892231",
          address: {
            house_number: "1234",
            road: "Lansdowne Avenue SW",
            suburb: "Elbow Park",
            city: "Calgary",
            state: "Alberta",
          },
        },
        {
          category: "highway",
          type: "primary",
          name: "17 Avenue SW",
          lat: "51.0375218",
          lon: "-114.1821685",
          address: {
            road: "17 Avenue SW",
            suburb: "Signal Hill",
            city: "Calgary",
            state: "Alberta",
          },
        },
      ]),
    );

    const response = await GET(new Request("http://localhost/api/geocode?q=1234%2017%20Avenue%20SW%20Calgary"));
    const body = await response.json();

    expect(body.results[0]).toEqual({
      latitude: 51.0375218,
      longitude: -114.1821685,
      title: "1234 17 Avenue SW",
      subtitle: "Signal Hill, Calgary, Alberta",
      label: "1234 17 Avenue SW, Signal Hill, Calgary, Alberta",
    });
    expect(body.results.map((place: { title: string }) => place.title)).not.toContain("3320 17 Avenue SW");
    expect(body.results.map((place: { title: string }) => place.title)).not.toContain("1234 Lansdowne Avenue SW");
  });

  it("keeps calgary streets and drops the highway south of the city", async () => {
    (global.fetch as jest.Mock).mockResolvedValue(
      nominatimResponse([
        {
          category: "highway",
          type: "trunk",
          name: "Macleod Trail",
          lat: "50.8482209",
          lon: "-114.0228694",
          address: {
            road: "Macleod Trail",
            suburb: "Heritage Pointe",
            state: "Alberta",
          },
        },
        {
          category: "highway",
          type: "primary",
          name: "Macleod Trail SE",
          lat: "50.91",
          lon: "-114.07",
          address: {
            road: "Macleod Trail SE",
            suburb: "Millrise",
            city: "Calgary",
            state: "Alberta",
          },
        },
        {
          category: "highway",
          type: "primary",
          name: "Macleod Trail SE",
          lat: "51.04",
          lon: "-114.06",
          address: {
            road: "Macleod Trail SE",
            suburb: "Victoria Park",
            city: "Calgary",
            state: "Alberta",
          },
        },
        {
          category: "highway",
          type: "primary",
          name: "Macleod Trail SW",
          lat: "51.02",
          lon: "-114.07",
          address: {
            road: "Macleod Trail SW",
            suburb: "Windsor Park",
            city: "Calgary",
            state: "Alberta",
          },
        },
        {
          category: "highway",
          type: "primary",
          name: "Macleod Trail",
          lat: "43.65",
          lon: "-79.4",
          address: {
            road: "Macleod Trail",
            city: "Toronto",
            state: "Ontario",
          },
        },
      ]),
    );

    const response = await GET(new Request("http://localhost/api/geocode?q=Macleod%20Trail"));
    const body = await response.json();
    const called = String((global.fetch as jest.Mock).mock.calls[0][0]);

    expect(called).toContain("Calgary");
    expect(called).toContain("countrycodes=ca");
    expect(body.results.map((place: { title: string }) => place.title)).toEqual([
      "Macleod Trail SE",
      "Macleod Trail SW",
    ]);
    expect(body.results[0].subtitle).toBe("Victoria Park, Calgary, Alberta");
    expect(body.results[0].latitude).toBe(51.04);
  });

  it("follows quadrant streets when the plain name is only a station", async () => {
    (global.fetch as jest.Mock).mockImplementation((url: URL) => {
      const q = decodeURIComponent(String(url)).replace(/\+/g, " ");
      if (q.includes("Centre Street N,")) {
        return nominatimResponse([
          {
            category: "highway",
            type: "secondary",
            name: "Centre Street N",
            lat: "51.05",
            lon: "-114.06",
            address: {
              road: "Centre Street N",
              suburb: "Crescent Heights",
              city: "Calgary",
              state: "Alberta",
            },
          },
        ]);
      }
      if (q.includes("Centre Street S,")) {
        return nominatimResponse([
          {
            category: "highway",
            type: "secondary",
            name: "Centre Street S",
            lat: "51.02",
            lon: "-114.06",
            address: {
              road: "Centre Street S",
              suburb: "Manchester",
              city: "Calgary",
              state: "Alberta",
            },
          },
        ]);
      }
      return nominatimResponse([
        {
          category: "railway",
          type: "station",
          name: "Centre Street",
          lat: "51.046",
          lon: "-114.06",
          address: {
            road: "7 Avenue SE",
            suburb: "Downtown Commercial Core",
            city: "Calgary",
            state: "Alberta",
          },
        },
      ]);
    });

    const response = await GET(new Request("http://localhost/api/geocode?q=Centre%20Street"));
    const body = await response.json();

    expect(body.results.map((place: { title: string }) => place.title)).toEqual([
      "Centre Street N",
      "Centre Street S",
    ]);
    expect(body.results.map((place: { label: string }) => place.label).join(" ")).not.toContain("7 Avenue");
  });

  it("rejects an empty address", async () => {
    const response = await GET(new Request("http://localhost/api/geocode?q=%20%20"));
    expect(response.status).toBe(400);
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it("returns no places when nothing matches", async () => {
    (global.fetch as jest.Mock).mockResolvedValue(nominatimResponse([]));

    const response = await GET(new Request("http://localhost/api/geocode?q=nowhere-xyz"));
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ results: [] });
  });
});

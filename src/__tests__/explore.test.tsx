import "@testing-library/jest-dom";
import { fireEvent, render, screen } from "@testing-library/react";
import ExplorePage from "../app/(site)/explore/page";
import ExploreList from "@/components/explore/exploreList";
import { BusinessCard } from "@/components/explore/businessCard";
import { UserLocationProvider } from "@/context/userLocationContext";
import { USER_LOCATION_STORAGE_KEY } from "@/lib/userLocation";
import type { BusinessRecord } from "@/lib/database";

type Shop = BusinessRecord & { distanceMeters: number };

const SAMPLE_BUSINESS: Shop = {
  business_id: "b-1",
  owner_id: "o-1",
  name: "River Market Bakery",
  description: "Sourdough and coffee",
  category: "Bakery",
  location: "Calgary, AB",
  address: "123 Main Street",
  email: "hello@rivermarket.example",
  phone_number: null,
  online_store: null,
  opening_hours: null,
  distanceMeters: 800,
};

function shop(
  id: string,
  name: string,
  meters: number,
  details?: { category?: string; description?: string },
): Shop {
  return {
    ...SAMPLE_BUSINESS,
    business_id: id,
    name,
    description: details?.description ?? "A shop",
    category: details?.category ?? "Retail",
    location: "Calgary",
    distanceMeters: meters,
  };
}

function saveLocation() {
  window.localStorage.setItem(
    USER_LOCATION_STORAGE_KEY,
    JSON.stringify({
      latitude: 51.045,
      longitude: -114.071,
      label: "Downtown, Calgary",
      source: "address",
      accuracy: null,
      updatedAt: "2026-11-29T00:00:00.000Z",
    }),
  );
}

function mockNearby(businesses: Shop[] | Promise<Shop[]>) {
  global.fetch = jest.fn().mockImplementation(() => {
    if (businesses instanceof Promise) {
      return businesses.then((rows) => ({
        ok: true,
        json: async () => ({ businesses: rows }),
      }));
    }
    return Promise.resolve({
      ok: true,
      json: async () => ({ businesses }),
    });
  }) as unknown as typeof fetch;
}

function renderExplore() {
  return render(
    <UserLocationProvider>
      <ExplorePage />
    </UserLocationProvider>,
  );
}

function renderList(businesses: Shop[]) {
  saveLocation();
  mockNearby(businesses);
  return render(
    <UserLocationProvider>
      <ExploreList />
    </UserLocationProvider>,
  );
}

describe("ExplorePage component", () => {
  beforeEach(() => {
    window.localStorage.clear();
    global.fetch = jest.fn() as unknown as typeof fetch;
  });

  it("should render the ExplorePage component correctly", () => {
    renderExplore();

    expect(screen.getByRole("heading", { name: "explore" })).toBeInTheDocument();
    expect(screen.getByText("Local businesses around you.")).toBeInTheDocument();
    expect(screen.getByText("Add a location above to see shops near you.")).toBeInTheDocument();
  });

  it("starts at 10 km and lists the closest shops first", async () => {
    renderList([
      shop("far", "Far Shop", 50000),
      shop("near", "Near Shop", 500),
      shop("mid", "Mid Shop", 9000),
      shop("twelve", "Twelve Shop", 12000),
    ]);

    expect(await screen.findByRole("heading", { name: "Near Shop" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Mid Shop" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Twelve Shop" })).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Far Shop" })).not.toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Distance" })).toHaveValue("10000");

    const names = screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent);
    expect(names).toEqual(["Near Shop", "Mid Shop"]);
  });

  it("keeps an open search to 10 pages, and still finds a named shop however far it is", async () => {
    const many = Array.from({ length: 105 }, (_, index) => shop(String(index), `Shop ${index}`, (index + 1) * 100));
    many.push(shop("named", "Owl's Nest Books", 250000));
    renderList(many);

    await screen.findByRole("heading", { name: "Shop 0" });
    fireEvent.change(screen.getByRole("combobox", { name: "Distance" }), { target: { value: "" } });

    expect(await screen.findByText("Page 1 of 10")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Shop 100" })).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Owl's Nest Books" })).not.toBeInTheDocument();

    const firstPage = screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent);
    expect(firstPage[0]).toBe("Shop 0");
    expect(firstPage[9]).toBe("Shop 9");

    fireEvent.change(screen.getByRole("textbox", { name: "Business name" }), { target: { value: "Owl" } });

    expect(await screen.findByRole("heading", { name: "Owl's Nest Books" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Shop 0" })).not.toBeInTheDocument();
  });

  it("starts from saved interests, and a shop name can still find something else", async () => {
    window.localStorage.setItem("localloop-shopper-interests", JSON.stringify(["Coffee", "Books"]));
    renderList([
      shop("cafe", "Bridge Bakery", 800, { category: "Food & Beverage", description: "Espresso and morning buns." }),
      shop("books", "Page Turners", 900, { category: "Retail", description: "Used books and a reading chair." }),
      shop("bike", "Bankview Bike Works", 1000, { category: "Other", description: "Repairs and used city bikes." }),
    ]);

    expect(await screen.findByRole("heading", { name: "Bridge Bakery" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Page Turners" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Bankview Bike Works" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "My interests" })).toHaveAttribute("aria-pressed", "true");

    fireEvent.change(screen.getByRole("textbox", { name: "Business name" }), { target: { value: "Bike" } });
    expect(await screen.findByRole("heading", { name: "Bankview Bike Works" })).toBeInTheDocument();

    fireEvent.change(screen.getByRole("textbox", { name: "Business name" }), { target: { value: "" } });
    expect(await screen.findByRole("heading", { name: "Bridge Bakery" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Bankview Bike Works" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "My interests" }));
    expect(screen.getByRole("button", { name: "My interests" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("heading", { name: "Bankview Bike Works" })).toBeInTheDocument();
  });

  it("leaves the list alone when matching interests is turned off", async () => {
    window.localStorage.setItem("localloop-shopper-interests", JSON.stringify(["Coffee"]));
    window.localStorage.setItem(
      "localloop-shopper-prefs",
      JSON.stringify({ emailAlerts: true, nearbyShops: true, matchInterests: false }),
    );
    renderList([
      shop("cafe", "Bridge Bakery", 800, { description: "Espresso and morning buns." }),
      shop("bike", "Bankview Bike Works", 1000, { description: "Repairs and used city bikes." }),
    ]);

    expect(await screen.findByRole("heading", { name: "Bridge Bakery" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Bankview Bike Works" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "My interests" })).toHaveAttribute("aria-pressed", "false");
  });
});

describe("BusinessCard component", () => {
  it("renders a business card with the correct information", () => {
    render(
      <BusinessCard
        id="b-1"
        name="River Market Bakery"
        imageUrl="/images/business-1.jpg"
        category="Bakery"
        location="Calgary, AB"
        description="Sourdough and coffee"
      />,
    );

    expect(screen.getByRole("heading", { name: "River Market Bakery" })).toBeInTheDocument();
    expect(screen.getByText("Bakery")).toBeInTheDocument();
    expect(screen.getByText("Sourdough and coffee")).toBeInTheDocument();
    expect(screen.getByText("Calgary, AB")).toBeInTheDocument();
    expect(screen.getByAltText("River Market Bakery logo")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View Business Profile" })).toHaveAttribute("href", "/business/b-1");
  });
});

describe("ExplorePage with a saved location", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("renders businesses returned by the nearby lookup", async () => {
    saveLocation();
    mockNearby([SAMPLE_BUSINESS]);
    renderExplore();

    expect(await screen.findByRole("heading", { name: "River Market Bakery" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View Business Profile" })).toHaveAttribute("href", "/business/b-1");
  });

  it("renders one card per business", async () => {
    saveLocation();
    mockNearby([
      SAMPLE_BUSINESS,
      { ...SAMPLE_BUSINESS, business_id: "b-2", name: "Cara Cleaners", category: "Laundry" },
    ]);
    renderExplore();

    const links = await screen.findAllByRole("link", { name: "View Business Profile" });
    expect(links).toHaveLength(2);
    expect(links[0]).toHaveAttribute("href", "/business/b-1");
    expect(links[1]).toHaveAttribute("href", "/business/b-2");
    expect(screen.getByRole("heading", { name: "Cara Cleaners" })).toBeInTheDocument();
  });

  it("uses the record image when present and the default image otherwise", async () => {
    saveLocation();
    mockNearby([
      { ...SAMPLE_BUSINESS, opening_hours: { image_urls: ["/images/shopfront.jpg"] } },
      { ...SAMPLE_BUSINESS, business_id: "b-2", name: "Cara Cleaners", category: "Laundry" },
    ]);
    renderExplore();

    expect(await screen.findByAltText("River Market Bakery logo")).toHaveAttribute(
      "src",
      expect.stringContaining("shopfront.jpg"),
    );
    expect(screen.getByAltText("Cara Cleaners logo")).toHaveAttribute("src", expect.stringContaining("business-1.jpg"));
  });

  it("falls back to the address and hides the pill when fields are missing", async () => {
    saveLocation();
    mockNearby([{ ...SAMPLE_BUSINESS, location: null, category: null }]);
    renderExplore();

    expect(await screen.findByRole("heading", { name: "River Market Bakery" })).toBeInTheDocument();
    expect(screen.getByText("123 Main Street")).toBeInTheDocument();
    expect(screen.queryByText("Calgary, AB")).not.toBeInTheDocument();
    expect(screen.queryByText("Bakery")).not.toBeInTheDocument();
  });

  it("shows the load error when the nearby lookup fails", async () => {
    saveLocation();
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      json: async () => ({ error: "Could not load businesses." }),
    }) as unknown as typeof fetch;
    renderExplore();

    expect(await screen.findByText("Could not load businesses.")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Your location" })).toBeInTheDocument();
  });

  it("shows the loading state until the nearby lookup answers", () => {
    saveLocation();
    global.fetch = jest.fn().mockImplementation(() => new Promise(() => {})) as unknown as typeof fetch;
    renderExplore();

    expect(screen.getByText("Looking for shops near you...")).toBeInTheDocument();
    expect(screen.queryByText("No shops to show from there.")).not.toBeInTheDocument();
  });
});

import "@testing-library/jest-dom";
import { fireEvent, render, screen } from "@testing-library/react";
import ExplorePage from "../app/(site)/explore/page";
import ExploreList from "@/components/explore/exploreList";
import { UserLocationProvider } from "@/context/userLocationContext";
import { USER_LOCATION_STORAGE_KEY } from "@/lib/userLocation";

function shop(
  id: string,
  name: string,
  meters: number,
  details?: { category?: string; description?: string },
) {
  return {
    business_id: id,
    owner_id: "1",
    name,
    description: details?.description ?? "A shop",
    category: details?.category ?? "Retail",
    location: "Calgary",
    email: null,
    phone_number: null,
    address: "1 Street",
    online_store: null,
    opening_hours: null,
    distanceMeters: meters,
  };
}

function renderList(businesses: ReturnType<typeof shop>[]) {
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
  global.fetch = jest.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ businesses }),
  }) as unknown as typeof fetch;

  return render(
    <UserLocationProvider>
      <ExploreList />
    </UserLocationProvider>,
  );
}

describe("ExplorePage component", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("should render the ExplorePage component correctly", () => {
    render(
      <UserLocationProvider>
        <ExplorePage />
      </UserLocationProvider>,
    );

    expect(screen.getByRole("heading", { name: "explore" })).toBeInTheDocument();
    expect(screen.getByText("Local businesses around you.")).toBeInTheDocument();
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

// Test to render a business, product, or service card with the correct information


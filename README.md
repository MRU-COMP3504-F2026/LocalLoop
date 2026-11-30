# LocalLoop

LocalLoop is a Next.js app for neighbourhood shops. An owner can sign up, fill in a profile, and list products or services. A shopper can sign up and look through the public shop pages. Accounts, shops, and listings are stored in Supabase. The site is not hosted, so you run it locally. The repo is private.

**Release:** [v1.0.0](https://github.com/MRU-COMP3504-F2026/LocalLoop/releases/tag/v1.0.0)

**Communication channel:** https://discord.gg/PJrHRZRQz

**Shared Google folder:** https://drive.google.com/drive/u/0/folders/17E4nJSDre1vpC-BMe_WVjNl36kV6EfT5

**Project members:**
- Sayuj Mali
- Josh Nacionales
- Steven On
- Seila Kennedy
- Daniel Anzola

Guides: [docs/UserManual.md](docs/UserManual.md) and [docs/DeveloperGuide.md](docs/DeveloperGuide.md).

## Setup

Node.js 20 or newer, and npm.

```bash
npm install
```

Copy `.env.example` to `.env.local` and fill in the shared Supabase URL and publishable (or anon) key. Ask a teammate for the values. Don't commit `.env.local`. Automated tests still run without those keys.

## Run

```bash
npm run dev
```

Open http://localhost:3000.

## Test

```bash
npm test
```

Jest runs once and exits. `npm run test:coverage` prints a coverage report.

## Build

```bash
npm run build
npm start
```

`npm start` serves the production build at http://localhost:3000. Stop the dev server first if that port is already in use.

## What works

With a filled-in `.env.local`, accounts, shops, products, services, and photos are saved in Supabase. A refresh does not clear them.

- Home page, with Sign in and Create an account
- Business signup and shopper signup, including a phone number. One email can be a shopper and a business, but not two of the same kind
- Sign in asks which account you have, then the email and password. Sign out is on Settings. A refresh keeps the session
- Creating a business: account, location, description, categories, photos, hours, and an online store link. Submit goes to the publishing screen, then the profile
- Editing that profile, and a public preview of the same shop. The public page hides the email and phone unless the owner turns those on in Settings
- Adding, editing, and removing products and services, including photos. Listings shows them. Opening one from the preview shows the full description, and a shopper can add it to the cart
- Explore asks for a location. Current location uses the browser. Typing an address shows suggestions, and the shop list updates after Search or Enter. Shops are closest first. Distance starts at within 10 km, and you can also filter by shop name or category. Ten shops per page. Any distance with no name stops at 10 pages. A shop name plus any distance can still find a shop farther away
- A shopper can save interests on their profile. Explore starts from those when Match my interests is on. The My interests button on explore turns that filter off for this visit
- The cart keeps products and services in this browser. You can change the quantity or remove a line. Checkout is not built yet
- Settings. For a business, Show email on profile and Show phone on profile are saved with the shop. For a shopper, Match my interests is saved in this browser and is the starting filter on explore. The other switches stay in this browser

Address suggestions and shop distances use OpenStreetMap. The first explore load after a new shop is added can take a while, because each address is looked up once. Later loads reuse `data/address-points.json`.

## Not done yet

Saving still needs `.env.local`. Without those keys, signup and listings cannot be stored.

- Buying a product or service, and processing an order
- Changing the login password after signup
- The settings switches other than Show email, Show phone, and Match my interests. Those stay on this browser and don't change the public page

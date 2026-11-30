# Developer Guide

LocalLoop is one private repo. The site is not hosted, so you run it on your own machine. You need a GitHub account that already has access.

## Get the code

```bash
git clone https://github.com/MRU-COMP3504-F2026/LocalLoop.git
cd LocalLoop
```

Then follow [Prerequisites and build](#prerequisites-and-build).

## Folder layout

`.next` and `node_modules` show up after you install and build. They are not part of the clone.

- `.github/workflows/` — GitHub Actions
- `docs/` — these guides
- `excelfiles/` — files for Supabase
- `public/icons/` — icon files
- `public/images/` — logos and photos
- `data/` — written while the app runs
- `src/app/` — pages and API routes
- `src/components/` — reusable React components
- `src/context/` — shared React state
- `src/hooks/` — custom hooks
- `src/lib/` — non-UI logic
- `src/supabase/` — server Supabase client
- `src/__tests__/` — Jest tests

Two details that are easy to miss:

- `data/address-points.json` caches shop coordinates, so explore does not look up every address again.
- Nearby lookup lives in `src/app/api/geocode` and `src/app/api/nearby`.

## Prerequisites and build

You need Node.js 20 or later, and a current browser. VS Code is useful and not required.

**Environment**

1. Copy `.env.example` to `.env.local`.
2. Fill in the values below. Ask a teammate for the shared ones.
3. Don't commit `.env.local`.

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` or `NEXT_PUBLIC_SUPABASE_ANON_KEY`

Photos use the public bucket named `business-photos`. That bucket is already on the shared project.

**Dev server**

From the repo folder:

```bash
npm install
npm run dev
```

Open http://localhost:3000.

**Production build**

Stop the dev server if it is using port 3000, then:

```bash
npm run build
npm start
```

## Tests

```bash
npm test
npm run test:coverage
```

- Signup, listings, and photos need a real `.env.local`.
- The automated tests do not.
- Address suggestions and shop distances call OpenStreetMap from the server.
- They do not use a Google key.
- The first nearby lookup for a new address is slow. After that, the point is written to `data/address-points.json`.

To try the app yourself, run it with the steps in [Prerequisites and build](#prerequisites-and-build).

| What it covers | File |
| --- | --- |
| Home, partial | `src/__tests__/home.test.tsx` |
| Business owner account | `src/__tests__/ownerBusiness.test.ts` |
| Business dashboard | `src/__tests__/dashboard.test.tsx` |
| Business profile | `src/__tests__/profile.test.tsx` |
| Explore filters | `src/__tests__/explore.test.tsx` |
| Explore location field | `src/__tests__/userLocation.test.tsx` |
| Address suggestions | `src/__tests__/geocodeRoute.test.ts` |
| Shop distances | `src/__tests__/nearby.test.ts` |

`src/__tests__/samples/sample.test.tsx` is a dummy test. It is not part of the app.

## Add a test

1. Put the file in `src/__tests__`.
2. Name it `something.test.ts` or `something.test.tsx`.
3. Use Jest and React Testing Library, same as the tests that are already there.

Jest picks those files up on its own.

The rest of the conventions are in the living document, under **How to Add a New Test to the Code Base** in **Test Plan & Bugs**:

https://docs.google.com/document/d/14raTqii5k--X5kpMFcQpR-gfzxXWcpOyZ3CnWMT6Dbk/edit?usp=sharing

## Release

A release is a GitHub tag on the private repo, not a hosted site.

1. Pick a version, `major.minor.patch`, for example `1.0.0`.
2. Update the version everywhere it appears.
   - `package.json` and `package-lock.json`, with `npm version 1.0.0 --no-git-tag-version`
   - the release link in `README.md`, and the user guide if it names a version
3. Do that on a branch named `release/v1.0.0`. Open a PR, get a review, and merge.
4. On GitHub, open **Releases**, draft a release, choose the tag, paste the changelog, and publish.

## Check the release

Do these on a local production build (`npm run build`, then `npm start`), not the dev server.

- The site loads without console errors
- Sign up with a new test account works
- Log in and log out work, and a refresh keeps you logged in
- Signing up again with the same email and the same account type tells you to sign in instead
- Create a business profile, add an offering, and publish. The data appears in the Supabase table editor
- Image upload works and the image displays
- On explore, set a location and confirm shops show with a distance
- The README tag link opens the correct GitHub release

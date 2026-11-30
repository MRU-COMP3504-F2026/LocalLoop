# User Manual

LocalLoop helps shoppers find neighbourhood businesses, and gives those businesses a page for their shop, products, and services.

- The site is not hosted. You run it on your own computer.
- Accounts and shops are stored in the shared Supabase project.
- Checkout is still unfinished.

## Before you start

**On your computer**

- Git
- Node.js 20 or later, and npm
- Access to the private course repo

**Phone browser**

There is no phone app. These versions are only for opening the site in a phone browser, after someone is already running it on a computer.

- iOS 16.4 or later
- Android 7.0 or later

**Browsers**

- Chrome 111+
- Edge 111+
- Firefox 111+
- Safari 16.4+

## Install

Sign in to GitHub with an account that can see the repo, then:

```bash
git clone https://github.com/MRU-COMP3504-F2026/LocalLoop.git
cd LocalLoop
npm install
```

The repo does not include `.env.local`.

1. Copy `.env.example` to `.env.local`.
2. Ask a teammate for the shared values.
3. Don't commit `.env.local`.

You need one of these key names:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` or `NEXT_PUBLIC_SUPABASE_ANON_KEY`

Folder layout, tests, and release steps are in the developer guide.

## Run

From the project folder:

```bash
npm run dev
```

Open http://localhost:3000. Leave that terminal open while you use the site.

## Accounts

Home has **Sign in** and **Create an account**. Each one asks if you are a shopper or a business, because the tabs are different.

| Account | Tabs |
| --- | --- |
| Shopper | Explore, Cart, Profile, Settings |
| Business | Profile, Listings, Preview, Settings |

- One email can be one shopper and one business.
- It cannot be two shoppers, or two businesses.
- A second signup of the same type tells you the account already exists.
- Passwords need at least 6 characters.
- Phone number is optional.
- If you get a confirmation email, open that link before signing in.
- There is no ad tracking.

## What you can do

### Create a profile

Pick a business or a shopper.

**Business.** Name, email, phone, categories, images, a short description, hours, location, and an online store link.

**Shopper.** Name, email, phone, and interests. Interests stay in this browser.

### Edit a profile

You can change those details. You cannot change the password from the profile page.

### Explore

1. Use **Current location**, or type an address, pick a suggestion, and press **Search** or Enter.
2. Shops come back closest first.
3. Distance starts at within 10 km. You can also type a business name or pick a category.
4. Ten shops show at a time.

- **Any distance** with no name stops after 10 pages.
- A shop name plus **Any distance** can still find a shop that is far away.
- Saved interests filter the list when **Match my interests** is on.
- **My interests** turns that filter off until you turn it back on.

### Listings

A business adds a product or a service with:

- Name
- Type
- Description
- Images
- Price
- Quantity

You can edit or remove one later. A shopper can add one to the cart from the public page.

### Cart

- Shoppers can change quantities or remove a line.
- The cart stays in this browser.
- Checkout is not open yet. The items stay put.

### Preview

A business can see the public page in this order: about, gallery, products and services, then hours.

- **Visit** only shows up if there is an online store.
- The email only shows up if **Show email on profile** is on.
- The phone only shows up if **Show phone on profile** is on.

### Settings

Sign out is here.

- **Show email on profile** and **Show phone on profile** are saved with the shop. Both start off.
- **Match my interests** is the shopper's starting filter on explore.
- The other switches stay in this browser and don't change the public page.

## Not done yet

- Buying a product or service
- Processing a purchase
- Changing the password after signup
- The settings switches other than **Show email on profile**, **Show phone on profile**, and **Match my interests**

## Report a bug

The repo is private, so you need access before the link will work.

1. Open https://github.com/MRU-COMP3504-F2026/LocalLoop/issues
2. Set the label and the type to **Bug**.
3. Title it `Bug Report: <feature>`.

Include:

- What went wrong
- What you expected
- How severe you think it is, and why
- Steps to reproduce it
- Your browser, and whether you were a shopper or a business

A longer example of a good report: https://marker.io/blog/how-to-write-a-bug-report

## Known bugs

Nothing has been filed yet.

The list under **Not done yet** is unfinished work, not a list of bugs. If something that should work doesn't, report it with the steps above.

## Still to add to this guide

This manual has no screenshots yet. A later pass should add them, and shorter click-by-click steps, for:

- Creating a business profile
- Adding a product or a service

That was tester feedback. It is not part of this release.

# User Manual

## High Level Description

LocalLoop is a system designed to allow consumers to find and connect with local businesses. By taking the location of consumers and businesses alike, customers can freely explore and search for local businesses to support. In turn, businesses can better connect with local customers and with a platform to market their products and/or services.

The site isn't hosted, so you run it on your own computer. A shopper sets a location on explore and can filter the shops. Accounts and shops are stored in the shared Supabase project. Checkout is still work in progress.

## Getting Started

Starting the system is simple. Some requirements need to be met to run our application:

- Git
- Node.js 20 or later, and npm
- Access to the private course repo

Mobile Requirements:
- IOS 16.4 or Later
- Android 7.0 or Later

There isn't a separate phone app. Those versions are for opening the site in a phone browser once someone is already running it on a computer.

Browser Requirements:
- Google Chrome - Version 111+
- Microsoft Edge - Version 111+
- Mozilla Firefox - Version 111+
- Apple Safari - Version 16.4+

Sign in to GitHub with an account that can see the repo, then:

```bash
git clone https://github.com/MRU-COMP3504-F2026/LocalLoop.git
cd LocalLoop
npm install
```

The repo does not include `.env.local`. Copy `.env.example` to `.env.local` and ask a teammate for the shared values:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` or `NEXT_PUBLIC_SUPABASE_ANON_KEY`

Don't commit `.env.local`. If you want the folder layout, tests, or release steps, those are in the developer guide.

## How to run the application:

From the project folder, run:

```bash
npm run dev
```

Open http://localhost:3000 and create an account. Leave that terminal open while you use the site.

Home has Sign in and Create an account. Each one asks whether you are a shopper or a business, because those accounts see different tabs. A shopper gets Explore, Cart, Profile, and Settings. A business gets Profile, Listings, Preview, and Settings. There isn't any ad tracking.

One email can have one shopper account and one business account, but not two of the same type. If you try to register a second one, it tells you the account already exists and to sign in. Passwords need at least 6 characters. Phone number is optional. If you get a confirmation email, open that link before signing in.

Once an account has been created, a shopper can look for businesses near a location, or a business can run their shop.

## User Guide

As of its current iteration, LocalLoop is a web platform which can facilitate the following features:
- Profile creation: Create an account, then pick a business or a shopper. A business can set the name, email, phone, categories, images, a short description, hours, location, and an online store link before the profile goes public.
- Edit profile: the profile page lets you change those details, except the password. A shopper profile is the name, email, phone, and a list of interests. Interests stay in this browser.
- Explore: set a location with Current location, or type an address, pick a suggestion, and press Search or Enter. Shops come back closest first. The distance filter starts at within 10 km. You can also type a business name or pick a category. Ten shops show at a time. Any distance with no name stops after 10 pages, so it does not dump every shop. If you type a shop name and set distance to any distance, that shop can show up even when it is far. If you saved interests and Match my interests is on, explore starts with those. My interests turns that filter off until you turn it back on.
- Populate product/service listing: a tab which enables users to access their current listing and add a product or service. From here, users may add the product/service name, type, description, images, price, and quantity. You can edit or remove one later. A shopper can add one to the cart from the public page.
- Cart: shoppers can change quantities or remove a line. The cart stays in this browser. Checkout says it isn't open yet, and the items stay put.
- Preview account: business users can preview the profile and how shoppers will see it, from the details to the listings. The page goes about, gallery, products and services, then hours. Visit only shows up if there is an online store. The email only shows up if Show email on profile is on. The phone only shows up if Show phone on profile is on.
- Settings: sign out is here. A business has Show email on profile and Show phone on profile, and those are saved with the shop. Both start off. A shopper has Match my interests, which is the starting filter on explore. The other switches on either settings page stay in this browser and don't change the public page.

The following features are still in development/WIP as of writing:
- Purchase items/services (consumer)
- Process purchases (business)
- Changing the account password after signup
- The settings switches other than Show email on profile, Show phone on profile, and Match my interests

## How to Report a Bug
To report a bug, please create a new issue on GitHub Issues and assign both the label and type as “Bug”

The repo is private, so you need access before the link will work.

Title the issue as “Bug Report: <Bugged Feature>”

In the description, please add the following:
- Describe the overall bug,
- What you expected to happen,
- Prediction and explanation of the severity of the bug,
- And the steps to reproduce the bug.
- Your browser, and whether you were a shopper or a business

Link to GitHub Issues Page: https://github.com/MRU-COMP3504-F2026/LocalLoop/issues

If you want a longer example of a good report: https://marker.io/blog/how-to-write-a-bug-report

## Known Bugs

As of writing, no bugs or limitations have been reported within GitHub Issues or other means.

The WIP list above is unfinished work, not a list of filed bugs. If something that should work doesn't, report it with the steps above.

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { signOutAccount } from "@/lib/auth";
import { loadShopperProfile } from "@/lib/database";

const PREF_KEY = "localloop-shopper-prefs";
const INTERESTS_KEY = "localloop-shopper-interests";

const defaultPrefs = {
  emailAlerts: true,
  nearbyShops: true,
  matchInterests: true,
};

type Prefs = typeof defaultPrefs;

function ToggleRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-4 border-t border-loop-border py-4 text-left first:border-t-0 first:pt-0 last:pb-0"
    >
      <span className="font-semibold">{label}</span>
      <span
        className={`relative inline-flex h-7 w-12 shrink-0 rounded-full transition-colors ${
          checked ? "bg-loop-green-dark" : "bg-loop-border"
        }`}
      >
        <span
          className={`absolute top-0.5 h-6 w-6 rounded-full bg-white transition-transform ${
            checked ? "translate-x-5" : "translate-x-0.5"
          }`}
        />
      </span>
    </button>
  );
}

function readInterests() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(INTERESTS_KEY) ?? "[]");
    if (!Array.isArray(saved)) return [];
    return saved.filter((item): item is string => typeof item === "string" && item.trim().length > 0);
  } catch {
    return [];
  }
}

export default function ShopperAccount() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [interests, setInterests] = useState<string[]>([]);
  const [prefs, setPrefs] = useState<Prefs>(defaultPrefs);

  useEffect(() => {
    let cancelled = false;
    loadShopperProfile()
      .then((profile) => {
        if (cancelled || !profile) return;
        setName(profile.name);
        setEmail(profile.email);
      })
      .catch(() => undefined);

    setInterests(readInterests());

    try {
      const saved = window.localStorage.getItem(PREF_KEY);
      if (saved && !cancelled) {
        setPrefs((current) => ({ ...current, ...JSON.parse(saved) }));
      }
    } catch {
      // leave the defaults
    }

    return () => {
      cancelled = true;
    };
  }, []);

  function updatePref(key: keyof Prefs, value: boolean) {
    setPrefs((current) => {
      const next = { ...current, [key]: value };
      try {
        window.localStorage.setItem(PREF_KEY, JSON.stringify(next));
      } catch {
        // still flips on screen
      }
      return next;
    });
  }

  return (
    <main className="min-h-screen bg-loop-cream text-loop-green-dark md:pb-10">
      <div className="mx-auto flex w-full max-w-[430px] flex-col px-4 pt-6 sm:px-5 sm:pt-8 md:max-w-6xl md:px-8 lg:px-10">
        <header>
          <p className="text-sm uppercase tracking-[0.2em] text-loop-green">your account</p>
          <h1 className="mt-3 font-serif text-[2rem] leading-tight sm:text-[2.4rem] md:text-5xl lg:text-6xl">
            settings
          </h1>
          <p className="mt-3 max-w-md text-base text-loop-green md:text-lg">Alerts, help, and your profile</p>
        </header>

        <section className="mt-6 rounded-[28px] bg-loop-sage p-5 sm:mt-8 sm:p-7 md:mt-10">
          <p className="text-sm text-loop-green">Signed in as</p>
          <h2 className="mt-1 break-words font-serif text-2xl md:text-3xl">{name || "Shopper"}</h2>
          {email ? <p className="mt-2 break-words text-sm text-loop-green">{email}</p> : null}
        </section>

        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <div className="grid gap-4">
            <section className="rounded-[28px] bg-white p-5 sm:p-7">
              <h2 className="font-serif text-xl md:text-2xl">preferences</h2>
              <div className="mt-4">
                <ToggleRow
                  label="Email alerts"
                  checked={prefs.emailAlerts}
                  onChange={(next) => updatePref("emailAlerts", next)}
                />
                <ToggleRow
                  label="Shops near you"
                  checked={prefs.nearbyShops}
                  onChange={(next) => updatePref("nearbyShops", next)}
                />
                <ToggleRow
                  label="Match my interests"
                  checked={prefs.matchInterests}
                  onChange={(next) => updatePref("matchInterests", next)}
                />
              </div>
            </section>

            <section className="rounded-[28px] bg-white p-5 sm:p-7">
              <h2 className="font-serif text-xl md:text-2xl">help</h2>
              <a
                href="mailto:hello@localloop.ca"
                className="mt-4 flex min-h-12 w-full items-center justify-between border-t border-loop-border py-4 font-semibold hover:text-loop-green"
              >
                Contact us
                <span aria-hidden="true" className="text-loop-green">
                  →
                </span>
              </a>
            </section>
          </div>

          <section className="flex flex-col rounded-[28px] bg-white p-5 sm:p-7">
            <h2 className="font-serif text-xl md:text-2xl">your profile</h2>
            <p className="mt-3 text-sm leading-relaxed text-loop-green">
              {name ? `${name} is the name on your profile.` : "Add a display name on your profile."}
            </p>
            {interests.length > 0 ? (
              <div className="mt-4 flex flex-wrap gap-2">
                {interests.map((interest) => (
                  <span
                    key={interest}
                    className="inline-flex min-h-10 max-w-full items-center rounded-full bg-loop-sage px-4 text-sm text-loop-green-dark"
                  >
                    <span className="truncate">{interest}</span>
                  </span>
                ))}
              </div>
            ) : (
              <p className="mt-4 text-sm text-loop-green">No interests yet.</p>
            )}
            <Link
              href="/profile"
              className="mt-6 inline-flex min-h-12 w-full items-center justify-center rounded-full bg-loop-green-dark px-5 text-center text-sm font-semibold text-white hover:bg-loop-green md:mt-auto md:w-auto md:self-start md:px-8"
            >
              Open profile
            </Link>
          </section>
        </div>

        <Link
          href="/login"
          onClick={(event) => {
            event.preventDefault();
            void signOutAccount()
              .catch(() => undefined)
              .finally(() => {
                window.location.href = "/login";
              });
          }}
          className="mt-8 mb-4 inline-flex min-h-12 w-full items-center justify-center rounded-full border border-loop-border bg-white px-5 text-center text-sm font-semibold text-loop-green-dark hover:bg-loop-sage md:w-auto md:self-start md:px-8"
        >
          Sign out
        </Link>
      </div>
    </main>
  );
}

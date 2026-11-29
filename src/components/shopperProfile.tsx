"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { loadShopperProfile, updateShopperProfile } from "@/lib/database";

const fieldClass =
  "mt-2 h-12 w-full rounded-2xl border border-transparent bg-loop-cream px-4 text-base text-loop-green-dark outline-none focus:border-loop-green";

const pillClass =
  "inline-flex min-h-11 items-center rounded-full px-4 text-sm";

const INTERESTS_KEY = "localloop-shopper-interests";
const SUGGESTED_INTERESTS = ["Coffee", "Books", "Ceramics", "Food", "Clothing", "Markets", "Workshops"];

function readInterests() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(INTERESTS_KEY) ?? "[]");
    if (!Array.isArray(saved)) return [];
    return saved.filter((item): item is string => typeof item === "string" && item.trim().length > 0);
  } catch {
    return [];
  }
}

function writeInterests(interests: string[]) {
  window.localStorage.setItem(INTERESTS_KEY, JSON.stringify(interests));
}

export default function ShopperProfile() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [interests, setInterests] = useState<string[]>([]);
  const [interestDraft, setInterestDraft] = useState("");

  useEffect(() => {
    let cancelled = false;
    loadShopperProfile()
      .then((profile) => {
        if (cancelled || !profile) return;
        setName(profile.name);
        setEmail(profile.email);
        setPhone(profile.phone);
      })
      .catch((loadError: Error) => {
        if (!cancelled) setError(loadError.message);
      })
      .finally(() => {
        if (!cancelled) {
          setInterests(readInterests());
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  function rememberInterests(next: string[]) {
    setInterests(next);
    writeInterests(next);
  }

  function addInterest(value: string) {
    const next = value.trim();
    if (!next) return;
    if (interests.some((item) => item.toLowerCase() === next.toLowerCase())) {
      setInterestDraft("");
      return;
    }
    rememberInterests([...interests, next]);
    setInterestDraft("");
  }

  function removeInterest(value: string) {
    rememberInterests(interests.filter((item) => item !== value));
  }

  function save(event: FormEvent) {
    event.preventDefault();
    if (saving || !email) return;
    setSaving(true);
    setError(null);
    setSaved(false);
    updateShopperProfile(email, name.trim(), phone)
      .then(() => setSaved(true))
      .catch((saveError: Error) => setError(saveError.message))
      .finally(() => setSaving(false));
  }

  if (loading) {
    return (
      <main className="mx-auto flex w-full max-w-6xl flex-col px-5 pt-8 pb-10 text-loop-green-dark md:px-8 lg:px-10">
        <p className="text-loop-green">Loading your profile...</p>
      </main>
    );
  }

  const suggestions = SUGGESTED_INTERESTS.filter(
    (interest) => !interests.some((item) => item.toLowerCase() === interest.toLowerCase()),
  );

  return (
    <main className="mx-auto w-full max-w-6xl px-4 pt-6 text-loop-green-dark sm:px-5 sm:pt-8 md:px-8 lg:px-10">
      <header className="max-w-2xl">
        <p className="text-sm uppercase tracking-[0.2em] text-loop-green">shopping</p>
        <h1 className="mt-3 font-serif text-[2rem] leading-tight sm:text-[2.4rem] md:text-5xl">your profile</h1>
        <p className="mt-3 max-w-xl text-base text-loop-green md:text-lg">
          This is just you. Shops you want to visit are on the explore page.
        </p>
      </header>

      <div className="mt-6 grid gap-4 md:mt-8 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:items-start">
        <form onSubmit={save} className="rounded-[28px] bg-white p-5 sm:p-7">
          <h2 className="font-serif text-xl md:text-2xl">name</h2>
          <label className="mt-4 block text-sm">
            Your display name
            <input
              value={name}
              onChange={(event) => {
                setSaved(false);
                setName(event.target.value);
              }}
              className={fieldClass}
              autoComplete="name"
              required
            />
          </label>
          <label className="mt-4 block text-sm">
            Phone number
            <input
              value={phone}
              onChange={(event) => {
                setSaved(false);
                setPhone(event.target.value);
              }}
              className={fieldClass}
              type="tel"
              autoComplete="tel"
            />
          </label>
          <p className="mt-4 break-words text-sm leading-relaxed text-loop-green">
            Signed in as <span className="font-semibold text-loop-green-dark">{email || "your email"}</span>
          </p>
          {error ? <p className="mt-4 text-sm text-red-700">{error}</p> : null}
          <div className="mt-6 grid gap-3">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-12 items-center justify-center rounded-full bg-loop-green-dark px-5 text-sm font-semibold text-white hover:bg-loop-green disabled:opacity-60"
            >
              {saving ? "Saving..." : saved ? "Saved" : "Save"}
            </button>
            <Link
              href="/explore"
              className="inline-flex min-h-12 items-center justify-center rounded-full border border-loop-border bg-white px-5 text-sm font-semibold text-loop-green-dark hover:bg-loop-sage"
            >
              Back to explore
            </Link>
          </div>
        </form>

        <section className="rounded-[28px] bg-white p-5 sm:p-7">
          <h2 className="font-serif text-xl md:text-2xl">interests</h2>
          <p className="mt-2 text-sm leading-relaxed text-loop-green sm:text-base">
            Add some interests so your explore page can lean towards shops you care about.
          </p>

          <div className="mt-5 flex flex-wrap gap-2">
            {interests.length === 0 ? (
              <p className="rounded-2xl bg-loop-cream px-4 py-3 text-sm text-loop-green">None yet.</p>
            ) : (
              interests.map((interest) => (
                <button
                  key={interest}
                  type="button"
                  onClick={() => removeInterest(interest)}
                  className={`${pillClass} max-w-full bg-loop-sage text-loop-green-dark hover:bg-loop-green-dark hover:text-white`}
                >
                  <span className="truncate">{interest}</span>
                  <span aria-hidden="true" className="ml-2">
                    ×
                  </span>
                  <span className="sr-only">Remove {interest}</span>
                </button>
              ))
            )}
          </div>

          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <input
              value={interestDraft}
              onChange={(event) => setInterestDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  addInterest(interestDraft);
                }
              }}
              placeholder="Add an interest"
              aria-label="Add an interest"
              className="h-12 w-full min-w-0 rounded-2xl border border-transparent bg-loop-cream px-4 text-base text-loop-green-dark outline-none focus:border-loop-green sm:flex-1"
            />
            <button
              type="button"
              onClick={() => addInterest(interestDraft)}
              className="inline-flex h-12 w-full items-center justify-center rounded-full bg-loop-green-dark px-6 text-sm font-semibold text-white hover:bg-loop-green sm:w-auto sm:shrink-0"
            >
              Add
            </button>
          </div>

          {suggestions.length > 0 ? (
            <div className="mt-5 border-t border-loop-border pt-5">
              <p className="text-sm text-loop-green">Suggestions</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {suggestions.map((interest) => (
                  <button
                    key={interest}
                    type="button"
                    onClick={() => addInterest(interest)}
                    className={`${pillClass} border border-loop-border bg-loop-cream text-loop-green-dark hover:bg-loop-sage`}
                  >
                    {interest}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </section>
      </div>
    </main>
  );
}

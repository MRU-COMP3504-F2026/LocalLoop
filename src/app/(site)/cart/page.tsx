"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { readAccountRole, resolveAccountRole } from "@/lib/database";
import {
  cartCount,
  readCart,
  removeFromCart,
  setCartQuantity,
  subscribeToCart,
  type CartItem,
} from "@/lib/cart";

function formatMoney(price: number) {
  const rounded = Math.round(price * 100) / 100;
  const amount = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2);
  return `$${amount} CAD`;
}

export default function CartPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [items, setItems] = useState<CartItem[]>([]);

  useEffect(() => {
    const stored = readAccountRole();
    const role = stored ? Promise.resolve(stored) : resolveAccountRole().catch(() => "business" as const);
    let cancelled = false;
    role.then((next) => {
      if (cancelled) return;
      if (next !== "client") {
        router.replace("/dashboard");
        return;
      }
      setItems(readCart());
      setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, [router]);

  useEffect(() => {
    return subscribeToCart(() => setItems(readCart()));
  }, []);

  if (!ready) {
    return (
      <main className="mx-auto w-full max-w-6xl px-4 pt-6 text-loop-green sm:px-5 sm:pt-8 md:px-8">
        <p>Loading your cart...</p>
      </main>
    );
  }

  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  return (
    <main className="mx-auto w-full max-w-6xl px-4 pt-6 text-loop-green-dark sm:px-5 sm:pt-8 md:px-8 lg:px-10">
      <header className="max-w-2xl">
        <p className="text-sm uppercase tracking-[0.2em] text-loop-green">shopping</p>
        <h1 className="mt-3 font-serif text-[2rem] leading-tight sm:text-[2.4rem] md:text-5xl">your cart</h1>
        <p className="mt-3 max-w-xl text-base text-loop-green md:text-lg">
          {items.length === 0
            ? "Nothing saved here yet."
            : `${cartCount(items)} ${cartCount(items) === 1 ? "item" : "items"} from local shops.`}
        </p>
      </header>

      {items.length === 0 ? (
        <section className="mt-6 rounded-[28px] bg-white p-5 sm:mt-8 sm:p-7 md:max-w-xl">
          <p className="text-loop-green">Your cart is empty.</p>
          <Link
            href="/explore"
            className="mt-6 inline-flex min-h-12 w-full items-center justify-center rounded-full bg-loop-green-dark px-5 text-sm font-semibold text-white hover:bg-loop-green sm:w-auto"
          >
            Browse shops
          </Link>
        </section>
      ) : (
        <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
          <ul className="grid gap-3">
            {items.map((item) => (
              <li key={`${item.kind}-${item.id}`} className="rounded-[28px] bg-white p-4 sm:p-5">
                <div className="flex gap-3 sm:gap-4">
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt=""
                      className="h-20 w-20 shrink-0 rounded-2xl object-cover sm:h-24 sm:w-24"
                    />
                  ) : (
                    <div className="h-20 w-20 shrink-0 rounded-2xl bg-loop-sage sm:h-24 sm:w-24" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-xs uppercase tracking-[0.14em] text-loop-green">
                      {item.kind === "product" ? "Product" : "Service"}
                    </p>
                    <h2 className="mt-1 truncate font-serif text-xl">{item.name}</h2>
                    <p className="mt-1 text-sm text-loop-green">{formatMoney(item.price)}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <div className="inline-flex items-center rounded-full bg-loop-cream">
                        <button
                          type="button"
                          aria-label={`Fewer ${item.name}`}
                          onClick={() => setCartQuantity(item.id, item.kind, item.quantity - 1)}
                          className="inline-flex h-11 w-11 items-center justify-center text-lg"
                        >
                          −
                        </button>
                        <span className="min-w-6 text-center text-sm font-semibold">{item.quantity}</span>
                        <button
                          type="button"
                          aria-label={`More ${item.name}`}
                          onClick={() => setCartQuantity(item.id, item.kind, item.quantity + 1)}
                          className="inline-flex h-11 w-11 items-center justify-center text-lg"
                        >
                          +
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.id, item.kind)}
                        className="inline-flex min-h-11 items-center px-2 text-sm font-semibold text-loop-green underline"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <aside className="rounded-[28px] bg-white p-5 sm:p-7">
            <h2 className="font-serif text-xl md:text-2xl">total</h2>
            <p className="mt-3 font-serif text-3xl">{formatMoney(total)}</p>
            <p className="mt-3 text-sm leading-relaxed text-loop-green">
              Checkout isn't open yet. Your items stay in the cart.
            </p>
            <Link
              href="/explore"
              className="mt-6 inline-flex min-h-12 w-full items-center justify-center rounded-full border border-loop-border bg-white px-5 text-sm font-semibold text-loop-green-dark hover:bg-loop-sage"
            >
              Keep browsing
            </Link>
          </aside>
        </div>
      )}
    </main>
  );
}

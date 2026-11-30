"use client";

import { useEffect, useState } from "react";
import BusinessProfile from "@/components/businessProfile";
import ShopperProfile from "@/components/shopperProfile";
import { readAccountRole } from "@/lib/database";

export default function ProfilePage() {
  const [shopper, setShopper] = useState<boolean | null>(null);

  useEffect(() => {
    setShopper(readAccountRole() === "client");
  }, []);

  if (shopper === null) {
    return (
      <main className="mx-auto flex w-full max-w-6xl flex-col px-5 pt-8 pb-10 text-loop-green-dark md:px-8 lg:px-10">
        <p className="text-loop-green">Loading your profile...</p>
      </main>
    );
  }

  if (shopper) return <ShopperProfile />;
  return <BusinessProfile />;
}

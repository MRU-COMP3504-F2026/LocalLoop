"use client";

import { useEffect, useState } from "react";
import BusinessDashboard from "@/components/businessDashboard";
import ShopperAccount from "@/components/shopperAccount";
import { readAccountRole, resolveAccountRole, type AccountRole } from "@/lib/database";

export default function DashboardPage() {
  const [role, setRole] = useState<AccountRole | null>(null);

  useEffect(() => {
    const stored = readAccountRole();
    if (stored) {
      setRole(stored);
      return;
    }
    resolveAccountRole()
      .then(setRole)
      .catch(() => setRole("business"));
  }, []);

  if (!role) {
    return (
      <main className="mx-auto flex w-full max-w-6xl flex-col px-5 pt-8 text-loop-green-dark md:px-8">
        <p className="text-loop-green">Loading your account...</p>
      </main>
    );
  }

  if (role === "client") return <ShopperAccount />;
  return <BusinessDashboard />;
}

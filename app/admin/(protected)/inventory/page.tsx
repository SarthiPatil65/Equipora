"use client";

import { InventoryPanel } from "@/components/shared/inventory-panel";
import { getStoredSessionToken } from "@/lib/device";

export default function AdminInventoryPage() {
  const sessionToken = getStoredSessionToken() ?? "";

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-foreground">
          Inventory Management
        </h2>
        <p className="text-sm text-muted-foreground">
          Monitor branch stock levels, low-stock &amp; 90-day expiry alerts, and
          transfer stock between branches.
        </p>
      </div>
      <InventoryPanel sessionToken={sessionToken} isSuperAdmin />
    </div>
  );
}

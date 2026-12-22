"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import {
  Check,
  Clock,
  MapPin,
  Search,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { convexApi, type ConvexBuyer } from "@/lib/convex-api";
import { getStoredSessionToken } from "@/lib/device";
import type { OrgType, VerificationStatus } from "@/lib/types";

const ORG_TYPE_LABEL: Record<OrgType, string> = {
  hospital: "Hospital",
  clinic: "Clinic",
  pharmacy: "Pharmacy",
  diagnostic_lab: "Diagnostic Lab",
  distributor: "Distributor",
};

export default function AdminBuyerUsersPage() {
  const sessionToken = getStoredSessionToken() ?? "";
  const buyersList = useQuery(
    convexApi.buyers.listBuyers,
    sessionToken ? { sessionToken } : "skip"
  );
  const setStatusMutation = useMutation(
    convexApi.buyers.setBuyerVerificationStatus
  );

  const buyerUsers = useMemo(() => buyersList ?? [], [buyersList]);

  const districts = useMemo(() => {
    const names = Array.from(
      new Set(
        buyerUsers
          .map((u) => u.regionName)
          .filter((n): n is string => Boolean(n && n.trim()))
      )
    ).sort();
    return ["All Regions", ...names];
  }, [buyerUsers]);

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | VerificationStatus>("all");
  const [districtFilter, setDistrictFilter] = useState("All Regions");
  const [savingId, setSavingId] = useState<string | null>(null);

  const getStatus = (u: ConvexBuyer): VerificationStatus =>
    u.verificationStatus ?? (u.hasAccess ? "verified" : "pending");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return buyerUsers.filter((u) => {
      const st = getStatus(u);
      if (statusFilter !== "all" && st !== statusFilter) return false;
      if (
        districtFilter !== "All Regions" &&
        (u.regionName ?? "") !== districtFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        u.fullName.toLowerCase().includes(q) ||
        u.organisation.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.licenseNumber ?? "").toLowerCase().includes(q) ||
        (u.regionName ?? "").toLowerCase().includes(q)
      );
    });
  }, [buyerUsers, query, statusFilter, districtFilter]);

  const counts = useMemo(
    () => ({
      all: buyerUsers.length,
      pending: buyerUsers.filter((u) => getStatus(u) === "pending").length,
      verified: buyerUsers.filter((u) => getStatus(u) === "verified").length,
      rejected: buyerUsers.filter((u) => getStatus(u) === "rejected").length,
    }),
    [buyerUsers]
  );

  const updateStatus = async (
    buyer: ConvexBuyer,
    nextStatus: VerificationStatus
  ) => {
    if (!sessionToken) return;
    setSavingId(buyer._id);
    try {
      await setStatusMutation({
        sessionToken,
        buyerId: buyer._id,
        status: nextStatus,
      });
      toast.success(
        nextStatus === "verified"
          ? `Verified "${buyer.organisation}"`
          : `Marked "${buyer.organisation}" as ${nextStatus}`
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not update status."
      );
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-foreground">
          Registered Buyers &amp; Customers
        </h2>
        <p className="text-sm text-muted-foreground">
          Live view of hospitals, clinics &amp; pharmacies registered across all
          branches, including GSTIN / Drug License and verification status.
        </p>
      </div>

      {/* Filters */}
      <Card className="border border-border p-4 shadow-xs ring-0">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ["all", `All (${counts.all})`],
                ["pending", `Pending (${counts.pending})`],
                ["verified", `Verified (${counts.verified})`],
                ["rejected", `Rejected (${counts.rejected})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setStatusFilter(key)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  statusFilter === key
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <select
              aria-label="Filter by region"
              value={districtFilter}
              onChange={(e) => setDistrictFilter(e.target.value)}
              className="h-9 rounded-md border border-input bg-background px-3 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {districts.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search name, org, license..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="h-9 pl-8 text-xs"
              />
            </div>
          </div>
        </div>
      </Card>

      {filtered.length === 0 ? (
        <Card className="border border-dashed border-border bg-muted/20 p-12 text-center shadow-xs ring-0">
          <Clock className="mx-auto size-8 text-muted-foreground" />
          <p className="mt-3 text-sm font-semibold text-foreground">
            {buyerUsers.length === 0
              ? "No registered buyers yet"
              : "No buyers match your current filters"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Buyers registered via the public signup form will appear here live.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((buyer) => {
            const status = getStatus(buyer);
            const busy = savingId === buyer._id;
            return (
              <Card
                key={buyer._id}
                className="flex flex-col justify-between border border-border p-5 shadow-xs ring-0"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold text-foreground">
                        {buyer.organisation}
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        {buyer.fullName}
                        {buyer.role ? ` · ${buyer.role}` : ""}
                      </p>
                    </div>
                    <Badge
                      variant={
                        status === "verified"
                          ? "secondary"
                          : status === "rejected"
                            ? "destructive"
                            : "outline"
                      }
                      className="shrink-0 capitalize text-[10px]"
                    >
                      {status === "verified" && (
                        <ShieldCheck className="mr-1 size-3 text-primary" />
                      )}
                      {status}
                    </Badge>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {buyer.orgType && (
                      <Badge variant="outline" className="text-[10px]">
                        {ORG_TYPE_LABEL[buyer.orgType] ?? buyer.orgType}
                      </Badge>
                    )}
                    <Badge variant="secondary" className="gap-1 text-[10px]">
                      <MapPin className="size-2.5 text-primary" />
                      {buyer.regionName || "Unassigned"}
                    </Badge>
                  </div>

                  <div className="rounded-lg border border-border bg-muted/30 p-3 text-xs">
                    <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                      GSTIN / License No.
                    </p>
                    <p className="mt-0.5 font-mono text-sm font-semibold text-foreground">
                      {buyer.licenseNumber || "Not provided"}
                    </p>
                  </div>

                  <div className="space-y-0.5 text-[11px] text-muted-foreground">
                    <p className="truncate">{buyer.email}</p>
                    {buyer.phone && <p className="font-mono">{buyer.phone}</p>}
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-2 border-t border-border pt-3">
                  <Button
                    size="sm"
                    disabled={busy || status === "verified"}
                    className="h-8 flex-1 text-xs"
                    onClick={() => updateStatus(buyer, "verified")}
                  >
                    <Check className="size-3.5" />
                    {status === "verified" ? "Verified" : "Verify"}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy || status === "rejected"}
                    className="h-8 flex-1 text-xs text-destructive hover:bg-destructive/10"
                    onClick={() => updateStatus(buyer, "rejected")}
                  >
                    <XCircle className="size-3.5" />
                    Reject
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

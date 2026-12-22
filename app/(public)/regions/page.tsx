"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useQuery } from "convex/react";
import { ArrowRight, Globe2, MapPin, Search, UserCog } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { convexApi } from "@/lib/convex-api";

export default function AllRegionsPage() {
  const regions = useQuery(convexApi.auth.listPublicActiveRegions, {});
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const list = regions ?? [];
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (r) =>
        r.name.toLowerCase().includes(q) || r.code.toLowerCase().includes(q)
    );
  }, [regions, query]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <nav
        aria-label="Breadcrumb"
        className="mb-3 flex items-center gap-2 text-xs text-muted-foreground"
      >
        <Link href="/" className="hover:text-primary">
          Home
        </Link>
        <span>/</span>
        <span className="font-medium text-foreground">Regions</span>
      </nav>

      <div className="flex flex-col items-start justify-between gap-4 border-b border-border pb-6 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            All Active Regions
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
            Explore every registered Equipora supply region and connect with the
            local team for partner verification or manager access.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {regions && (
            <span className="font-mono text-xs text-muted-foreground">
              {filtered.length} region{filtered.length === 1 ? "" : "s"}
            </span>
          )}
          <Link href="/admin/login">
            <Button variant="outline" size="sm" className="h-9">
              <UserCog className="size-4 text-primary" />
              Manager Portal
            </Button>
          </Link>
        </div>
      </div>

      {/* Search bar (scales effortlessly for 10, 20, or 100+ regions) */}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search region name or code..."
            className="h-9 bg-card pl-9 text-sm"
            aria-label="Search active regions"
          />
        </div>
        <Link href="/signup">
          <Button size="sm" className="h-9">
            Register Hospital / Pharmacy
            <ArrowRight className="size-4" />
          </Button>
        </Link>
      </div>

      {/* Grid */}
      {regions === undefined ? (
        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="rounded-xl border border-border bg-card p-5 space-y-3"
            >
              <Skeleton className="size-10 rounded-xl" />
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-4 w-full" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Card className="mt-8 border border-dashed border-border p-14 text-center shadow-xs ring-0">
          <Globe2 className="mx-auto size-8 text-muted-foreground" />
          <p className="mt-3 text-sm font-medium text-foreground">
            {query.trim()
              ? `No regions match "${query.trim()}".`
              : "No active regions registered yet."}
          </p>
          {query.trim() && (
            <Button
              variant="outline"
              size="sm"
              className="mt-4"
              onClick={() => setQuery("")}
            >
              Clear Search
            </Button>
          )}
        </Card>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((region) => (
            <article
              key={region._id}
              className="card-calm flex flex-col justify-between p-5"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-secondary text-primary">
                    <MapPin className="size-5" />
                  </span>
                  <Badge variant="outline" className="font-mono text-[10px]">
                    {region.code}
                  </Badge>
                </div>
                <h2 className="mt-4 text-base font-semibold text-foreground">
                  {region.name}
                </h2>
                <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                  {region.description ??
                    `Active supply branch and verified partner onboarding hub for ${region.name}.`}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-border/70 pt-3.5 text-xs">
                <Link
                  href="/signup"
                  className="font-medium text-primary hover:underline"
                >
                  Register →
                </Link>
                <Link
                  href="/admin/login"
                  className="text-muted-foreground hover:text-foreground"
                >
                  Manager access
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

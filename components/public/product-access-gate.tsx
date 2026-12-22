"use client";

import Link from "next/link";
import { Clock, LockKeyhole, LogOut, ShieldCheck, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useEquipora } from "@/lib/store";

interface ProductAccessGateProps {
  nextPath?: string;
}

export function ProductAccessGate({ nextPath = "/products" }: ProductAccessGateProps) {
  const { currentBuyer, logoutBuyer } = useEquipora();

  if (currentBuyer && !currentBuyer.hasAccess) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <Card className="border border-border shadow-sm ring-0">
          <CardContent className="flex flex-col items-center p-8 text-center sm:p-10">
            <div className="flex size-14 items-center justify-center rounded-full bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
              <Clock className="size-7" />
            </div>
            <h1 className="mt-5 text-2xl font-semibold tracking-tight text-foreground">
              Access Pending Approval
            </h1>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
              Hi <strong className="text-foreground">{currentBuyer.fullName}</strong>{" "}
              ({currentBuyer.organisation}). Your buyer account is registered and
              currently awaiting verification from an Equipora administrator.
            </p>
            <div className="mt-5 rounded-md border border-border bg-muted/50 px-4 py-2 font-mono text-xs text-muted-foreground">
              Signed in as {currentBuyer.email}
            </div>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Link href="/contact">
                <Button>Contact Procurement Desk</Button>
              </Link>
              <Link href="/catalogues">
                <Button variant="outline">Browse PDF Catalogues</Button>
              </Link>
              <Button variant="ghost" onClick={logoutBuyer} className="text-muted-foreground">
                <LogOut className="size-4" />
                Sign Out
              </Button>
            </div>
            <p className="mt-6 text-[11px] text-muted-foreground">
              Admins can approve access immediately from{" "}
              <Link href="/admin/users" className="text-primary hover:underline">
                Admin → Buyer Access
              </Link>
              .
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <Card className="border border-border shadow-sm ring-0">
        <CardContent className="flex flex-col items-center p-8 text-center sm:p-10">
          <div className="flex size-14 items-center justify-center rounded-full bg-secondary text-primary">
            <LockKeyhole className="size-7" />
          </div>
          <h1 className="mt-5 text-2xl font-semibold tracking-tight text-foreground">
            Authorized Access Required
          </h1>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
            Our complete product catalogue, SKU specifications, and MOQ pricing
            sheets are restricted to verified hospitals, healthcare institutions,
            and approved buyers.
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link href={`/login?next=${encodeURIComponent(nextPath)}`}>
              <Button size="lg" className="h-10 px-6">
                Sign In to View Products
              </Button>
            </Link>
            <Link href="/signup">
              <Button size="lg" variant="outline" className="h-10 px-5">
                <UserPlus className="size-4" />
                Create Account
              </Button>
            </Link>
          </div>

          <div className="mt-7 inline-flex items-center gap-2 rounded-md border border-border bg-muted/50 px-3 py-1.5 text-xs text-muted-foreground">
            <ShieldCheck className="size-3.5 text-primary" />
            Fast approval for hospitals, pharmacies &amp; procurement teams
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

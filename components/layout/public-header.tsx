"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  ChevronDown,
  ClipboardList,
  Clock,
  FileText,
  LogOut,
  Menu,
  Moon,
  Search,
  Settings,
  ShieldCheck,
  Sun,
  X,
} from "lucide-react";
import { useTheme } from "next-themes";
import { useQuery } from "convex/react";
import { cn } from "cn";
import { BrandLogo } from "@/components/shared/brand-logo";
import { Button } from "@/components/ui/button";
import { convexApi } from "@/lib/convex-api";
import { useShortlist } from "@/lib/shortlist";
import { useEquipora } from "@/lib/store";

const NAV_ITEMS = [
  { href: "/", label: "Home" },
  { href: "/products", label: "Products" },
  { href: "/catalogues", label: "Catalogues" },
  { href: "/contact", label: "Contact" },
];

export function PublicHeader({
  onOpenSearch,
}: {
  onOpenSearch?: () => void;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement>(null);
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const { currentBuyer: rawBuyer, hydrated, logoutBuyer } = useEquipora();
  const currentBuyer = mounted && hydrated ? rawBuyer : null;
  const { items, setDrawerOpen } = useShortlist();
  const liveBuyerStatus = useQuery(
    convexApi.buyers.getBuyerStatusByEmail,
    currentBuyer?.email ? { email: currentBuyer.email } : "skip"
  );
  const isVerified = liveBuyerStatus
    ? liveBuyerStatus.verificationStatus === "verified" || liveBuyerStatus.hasAccess
    : Boolean(currentBuyer?.hasAccess);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  // Close account dropdown on outside click or Escape
  useEffect(() => {
    if (!accountOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        accountMenuRef.current &&
        !accountMenuRef.current.contains(e.target as Node)
      ) {
        setAccountOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAccountOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [accountOpen]);

  const firstName = currentBuyer?.fullName.split(" ")[0] ?? "";
  const initials = currentBuyer
    ? currentBuyer.fullName
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((n) => n[0]?.toUpperCase() ?? "")
        .join("")
    : "";

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-card/90 backdrop-blur-md transition-colors">
      <div className="mx-auto grid h-16 max-w-7xl grid-cols-[auto_1fr_auto] items-center gap-4 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Brand */}
        <BrandLogo href="/" />

        {/* Zone 2: Centered primary navigation */}
        <nav
          className="hidden items-center justify-center gap-1 md:flex"
          aria-label="Main navigation"
        >
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative rounded-md px-3.5 py-2 text-sm font-medium transition-colors",
                  active
                    ? "text-primary"
                    : "text-muted-foreground hover:bg-muted/70 hover:text-foreground"
                )}
              >
                {item.label}
                {active && (
                  <span className="absolute inset-x-3.5 -bottom-[13px] h-0.5 rounded-full bg-primary" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Zone 3: Compact, structured utility & account controls */}
        <div className="hidden items-center justify-end gap-2 md:flex">
          {/* Search trigger */}
          <button
            type="button"
            onClick={onOpenSearch}
            className="hidden h-9 w-44 items-center justify-between gap-2 rounded-lg border border-border/80 bg-background/70 px-3 text-xs text-muted-foreground transition-colors hover:border-border hover:bg-background hover:text-foreground lg:inline-flex"
            aria-label="Open quick search"
          >
            <span className="flex items-center gap-2">
              <Search className="size-3.5" />
              <span>Search...</span>
            </span>
            <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] leading-none text-muted-foreground">
              ⌘K
            </kbd>
          </button>

          {/* Search icon-only on medium screens */}
          <Button
            variant="ghost"
            size="icon"
            onClick={onOpenSearch}
            aria-label="Open quick search"
            className="size-9 text-muted-foreground hover:text-foreground lg:hidden"
          >
            <Search className="size-4" />
          </Button>

          {/* Quote shortlist button */}
          {currentBuyer && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDrawerOpen(true)}
              className="h-9 gap-1.5 rounded-lg border-border/80 bg-background/70 px-3 text-xs font-medium hover:bg-background"
              aria-label="Open Quote Shortlist"
            >
              <ClipboardList className="size-3.5 text-primary" />
              <span>Quote</span>
              {items.length > 0 && (
                <span className="ml-0.5 rounded-full bg-primary px-1.5 py-0.5 font-mono text-[10px] font-semibold leading-none text-primary-foreground">
                  {items.length}
                </span>
              )}
            </Button>
          )}

          {/* Theme toggle */}
          <Button
            variant="ghost"
            size="icon"
            aria-label="Toggle theme"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="size-9 rounded-lg text-muted-foreground hover:bg-muted/70 hover:text-foreground"
          >
            <Sun className="size-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
            <Moon className="absolute size-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
          </Button>

          {/* Subtle divider */}
          <span className="mx-0.5 h-5 w-px bg-border" aria-hidden="true" />

          {currentBuyer ? (
            <div className="relative" ref={accountMenuRef}>
              <button
                type="button"
                onClick={() => setAccountOpen((prev) => !prev)}
                aria-expanded={accountOpen}
                aria-haspopup="menu"
                className={cn(
                  "flex h-9 items-center gap-2 rounded-lg border border-border/80 bg-background/70 pl-1.5 pr-2.5 text-sm transition-colors hover:bg-muted/70",
                  accountOpen && "border-primary/40 bg-muted/70"
                )}
              >
                <span className="relative flex size-6 items-center justify-center rounded-full bg-primary/12 text-[11px] font-semibold text-primary">
                  {currentBuyer.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={currentBuyer.avatarUrl}
                      alt={currentBuyer.fullName}
                      className="size-full rounded-full object-cover"
                    />
                  ) : (
                    initials || "U"
                  )}
                  <span
                    className={cn(
                      "absolute -bottom-0.5 -right-0.5 size-2 rounded-full ring-2 ring-card",
                      isVerified ? "bg-emerald-500" : "bg-amber-500"
                    )}
                    title={
                      isVerified
                        ? "Verified Account"
                        : "Verification Pending"
                    }
                  />
                </span>
                <span className="max-w-[96px] truncate text-xs font-medium text-foreground">
                  {firstName}
                </span>
                <ChevronDown
                  className={cn(
                    "size-3.5 text-muted-foreground transition-transform duration-150",
                    accountOpen && "rotate-180"
                  )}
                />
              </button>

              {accountOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-11 z-50 w-64 overflow-hidden rounded-xl border border-border bg-card shadow-lg"
                >
                  {/* Account summary */}
                  <div className="border-b border-border/80 px-3.5 py-3">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {currentBuyer.fullName}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {currentBuyer.organisation || currentBuyer.email}
                    </p>
                    <div
                      className={cn(
                        "mt-2 inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium",
                        isVerified
                          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                          : "bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                      )}
                    >
                      {isVerified ? (
                        <>
                          <ShieldCheck className="size-3" />
                          Verified Buyer
                        </>
                      ) : (
                        <>
                          <Clock className="size-3" />
                          Verification Pending
                        </>
                      )}
                    </div>
                  </div>

                  {/* Menu links */}
                  <div className="p-1.5">
                    <Link
                      href="/profile"
                      role="menuitem"
                      onClick={() => setAccountOpen(false)}
                      className={cn(
                        "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors",
                        isActive("/profile")
                          ? "bg-secondary text-primary"
                          : "text-foreground hover:bg-muted"
                      )}
                    >
                      <Settings className="size-3.5 text-muted-foreground" />
                      <span>Profile Settings</span>
                    </Link>
                    <Link
                      href="/my-enquiries"
                      role="menuitem"
                      onClick={() => setAccountOpen(false)}
                      className={cn(
                        "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors",
                        isActive("/my-enquiries")
                          ? "bg-secondary text-primary"
                          : "text-foreground hover:bg-muted"
                      )}
                    >
                      <FileText className="size-3.5 text-muted-foreground" />
                      My Enquiries
                    </Link>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setAccountOpen(false);
                        setDrawerOpen(true);
                      }}
                      className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium text-foreground transition-colors hover:bg-muted"
                    >
                      <span className="flex items-center gap-2.5">
                        <ClipboardList className="size-3.5 text-muted-foreground" />
                        Quote Shortlist
                      </span>
                      {items.length > 0 && (
                        <span className="rounded-full bg-primary/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-primary">
                          {items.length}
                        </span>
                      )}
                    </button>
                  </div>

                  {/* Sign out */}
                  <div className="border-t border-border/80 p-1.5">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setAccountOpen(false);
                        logoutBuyer();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-destructive transition-colors hover:bg-destructive/10"
                    >
                      <LogOut className="size-3.5" />
                      Sign out
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <Link href="/login">
                <Button variant="ghost" size="sm" className="h-9 px-3 text-xs font-medium">
                  Sign in
                </Button>
              </Link>
              <Link href="/signup">
                <Button size="sm" className="h-9 px-3.5 text-xs font-medium">
                  Sign up
                </Button>
              </Link>
            </div>
          )}
        </div>

        {/* Mobile menu button */}
        <div className="flex items-center justify-end gap-1.5 md:hidden">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Toggle theme"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="size-9 text-muted-foreground"
          >
            <Sun className="size-4 dark:hidden" />
            <Moon className="hidden size-4 dark:block" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="size-9"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </Button>
        </div>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="border-t border-border bg-card px-4 pb-5 pt-3 md:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            {NAV_ITEMS.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
                    active
                      ? "bg-secondary text-primary"
                      : "text-foreground hover:bg-muted"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
            {currentBuyer && (
              <Link
                href="/my-enquiries"
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
                  isActive("/my-enquiries")
                    ? "bg-secondary text-primary"
                    : "text-foreground hover:bg-muted"
                )}
              >
                My Enquiries
              </Link>
            )}
          </nav>

          <div className="mt-4 flex flex-col gap-2 border-t border-border pt-4">
            {currentBuyer ? (
              <>
                <div className="mb-1 flex items-center justify-between rounded-lg bg-muted/50 px-3 py-2">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-foreground">
                      {currentBuyer.fullName}
                    </p>
                    <p className="truncate text-[11px] text-muted-foreground">
                      {isVerified
                        ? "Verified Buyer"
                        : "Verification Pending"}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "size-2.5 shrink-0 rounded-full",
                      isVerified ? "bg-emerald-500" : "bg-amber-500"
                    )}
                  />
                </div>
                <Button
                  variant="outline"
                  className="h-9 w-full justify-center text-xs"
                  onClick={() => {
                    setMobileOpen(false);
                    setDrawerOpen(true);
                  }}
                >
                  <ClipboardList className="size-3.5 text-primary" />
                  Quote Shortlist ({items.length})
                </Button>
                <Button
                  variant="outline"
                  className="h-9 w-full justify-center text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                  onClick={() => {
                    logoutBuyer();
                    setMobileOpen(false);
                  }}
                >
                  <LogOut className="size-3.5" />
                  Sign out
                </Button>
              </>
            ) : (
              <>
                <Link href="/signup" onClick={() => setMobileOpen(false)}>
                  <Button className="h-10 w-full justify-center">
                    Create Buyer Account
                  </Button>
                </Link>
                <Link href="/login" onClick={() => setMobileOpen(false)}>
                  <Button variant="outline" className="h-9 w-full justify-center">
                    Sign In
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

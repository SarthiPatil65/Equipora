"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import {
  BookOpen,
  Box,
  ChevronDown,
  FolderTree,
  Globe2,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Sun,
  UserCog,
  X,
} from "lucide-react";
import { useTheme } from "next-themes";
import { cn } from "cn";
import { BrandLogo } from "@/components/shared/brand-logo";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { convexApi } from "@/lib/convex-api";
import { getStoredSessionToken, setStoredSessionToken } from "@/lib/device";
import { useEquipora } from "@/lib/store";

const NAV_ITEMS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/products", label: "Products", icon: Box },
  { href: "/admin/categories", label: "Categories", icon: FolderTree },
  { href: "/admin/catalogues", label: "Catalogues", icon: BookOpen },
  { href: "/admin/enquiries", label: "Emergency Enquiries", icon: Mail },
  { href: "/admin/regions", label: "Regions", icon: Globe2 },
  { href: "/admin/managers", label: "Managers", icon: UserCog },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

function getPageTitle(pathname: string) {
  if (pathname === "/admin") return "Dashboard";
  if (pathname === "/admin/products/new") return "Products / Add Product";
  if (pathname.startsWith("/admin/products/") && pathname.endsWith("/edit")) {
    return "Products / Edit Product";
  }
  if (pathname.startsWith("/admin/products")) return "Products";
  if (pathname.startsWith("/admin/categories")) return "Categories";
  if (pathname.startsWith("/admin/catalogues")) return "Catalogues";
  if (pathname.startsWith("/admin/enquiries")) return "Emergency Enquiries";
  if (pathname.startsWith("/admin/regions")) return "Regions";
  if (pathname.startsWith("/admin/managers")) return "Managers";
  if (pathname.startsWith("/admin/settings")) return "Settings";
  return "Admin Console";
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const { hydrated, logoutAdmin } = useEquipora();
  const sessionToken = hydrated ? (getStoredSessionToken() ?? "") : "";
  const sessionData = useQuery(
    convexApi.auth.getCurrentSession,
    hydrated && sessionToken ? { sessionToken } : "skip"
  );
  const logoutMutation = useMutation(convexApi.auth.logout);
  const escalatedEnquiries = useQuery(
    convexApi.enquiries.listEscalatedEnquiries,
    hydrated && sessionToken && sessionData?.user?.role === "super_admin"
      ? { sessionToken }
      : "skip"
  );

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const newEnquiryCount = (escalatedEnquiries ?? []).filter(
    (e) => e.status === "new"
  ).length;

  // Protect admin routes using the real Convex session token and Super Admin role
  useEffect(() => {
    if (hydrated && !sessionToken) {
      router.replace("/admin/login");
      return;
    }
    if (sessionData === null) {
      setStoredSessionToken(null);
      router.replace("/admin/login");
      return;
    }
    if (sessionData?.user && sessionData.user.role !== "super_admin") {
      router.replace(
        sessionData.user.regionId
          ? `/regional?region=${encodeURIComponent(sessionData.user.regionId)}`
          : "/regional"
      );
    }
  }, [hydrated, sessionToken, sessionData, router]);

  // Close profile dropdown on outside click
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const ready =
    hydrated &&
    Boolean(sessionToken) &&
    sessionData?.user?.role === "super_admin";

  const displayName = sessionData?.user?.fullName ?? "Super Admin";
  const displayRole =
    sessionData?.user?.role === "super_admin"
      ? "Super Admin"
      : sessionData?.user?.role === "regional_manager"
        ? "Regional Manager"
        : "Admin";
  const displayInitials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("") || "SA";

  const handleLogout = async () => {
    if (sessionToken) {
      try {
        await logoutMutation({ sessionToken });
      } catch {
        // Proceed clearing local session regardless
      }
    }
    setStoredSessionToken(null);
    logoutAdmin();
    router.replace("/admin/login");
  };

  const isNavActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname.startsWith(href);

  const pageTitle = getPageTitle(pathname);

  const renderNavLinks = (isCollapsed: boolean, onClick?: () => void) => (
    <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Admin navigation">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = isNavActive(item.href, item.exact);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onClick}
            title={isCollapsed ? item.label : undefined}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              isCollapsed && "justify-center px-0",
              active
                ? "bg-secondary text-primary"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            <Icon className="size-4 shrink-0" />
            {!isCollapsed && (
              <span className="flex flex-1 items-center justify-between gap-2 truncate">
                <span>{item.label}</span>
                {item.label === "Emergency Enquiries" && newEnquiryCount > 0 && (
                  <span className="rounded-full bg-primary/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-primary">
                    {newEnquiryCount}
                  </span>
                )}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <>
      {!ready && (
        <div className="flex min-h-screen items-center justify-center bg-background p-6">
          <div className="w-full max-w-sm space-y-3 rounded-xl border border-border bg-card p-6">
            <Skeleton className="h-6 w-36" />
            <Skeleton className="h-4 w-56" />
            <Skeleton className="h-9 w-full" />
          </div>
        </div>
      )}
      <div
        className={cn("min-h-screen bg-background", ready ? "flex" : "hidden")}
        aria-hidden={!ready}
      >
      {/* Desktop collapsible sidebar */}
      <aside
        className={cn(
          "hidden shrink-0 flex-col border-r border-sidebar-border bg-sidebar transition-[width] duration-200 lg:flex",
          collapsed ? "w-[68px]" : "w-60"
        )}
      >
        <div
          className={cn(
            "flex h-16 items-center border-b border-sidebar-border px-4",
            collapsed && "justify-center px-2"
          )}
        >
          <BrandLogo
            href="/admin"
            subtitle="ADMIN CONSOLE"
            collapsed={collapsed}
          />
        </div>

        {renderNavLinks(collapsed)}

        <div className="border-t border-sidebar-border p-3">
          <button
            type="button"
            onClick={handleLogout}
            title={collapsed ? "Logout" : undefined}
            className={cn(
              "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive",
              collapsed && "justify-center px-0"
            )}
          >
            <LogOut className="size-4 shrink-0" />
            {!collapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/30 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex w-64 max-w-[80vw] flex-col border-r border-sidebar-border bg-sidebar shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-sidebar-border px-4">
              <BrandLogo href="/admin" subtitle="ADMIN CONSOLE" />
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => setMobileOpen(false)}
                aria-label="Close sidebar"
              >
                <X className="size-4" />
              </Button>
            </div>
            {renderNavLinks(false, () => setMobileOpen(false))}
            <div className="border-t border-sidebar-border p-3">
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
              >
                <LogOut className="size-4" />
                <span>Logout</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-border bg-card px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <Button
              variant="ghost"
              size="icon-sm"
              className="lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu className="size-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              className="hidden text-muted-foreground lg:inline-flex"
              onClick={() => setCollapsed((c) => !c)}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {collapsed ? (
                <PanelLeftOpen className="size-4" />
              ) : (
                <PanelLeftClose className="size-4" />
              )}
            </Button>
            <h1 className="truncate text-base font-semibold tracking-tight text-foreground">
              {pageTitle}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              target="_blank"
              className="hidden rounded-md px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground sm:inline-block"
            >
              View Site ↗
            </Link>

            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Toggle theme"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="text-muted-foreground"
            >
              <Sun className="size-4 dark:hidden" />
              <Moon className="hidden size-4 dark:block" />
            </Button>

            {/* Profile dropdown matching Framework.pdf pp.10,12-15 */}
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setProfileMenuOpen((v) => !v)}
                className="flex items-center gap-2.5 rounded-lg border border-transparent px-2 py-1 text-left transition-colors hover:border-border hover:bg-muted/60"
              >
                <span className="flex size-8 items-center justify-center rounded-full bg-secondary font-mono text-xs font-semibold text-primary">
                  {displayInitials}
                </span>
                <span className="hidden flex-col leading-tight sm:flex">
                  <span className="text-xs font-medium text-foreground">
                    {displayName}
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    {displayRole}
                  </span>
                </span>
                <ChevronDown className="hidden size-3.5 text-muted-foreground sm:block" />
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-1.5 w-48 rounded-lg border border-border bg-popover p-1 shadow-lg">
                  <Link
                    href="/admin/settings"
                    onClick={() => setProfileMenuOpen(false)}
                    className="flex items-center gap-2 rounded-md px-3 py-2 text-xs font-medium text-foreground hover:bg-muted"
                  >
                    <Settings className="size-3.5 text-muted-foreground" />
                    Settings &amp; Profile
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-xs font-medium text-destructive hover:bg-destructive/10"
                  >
                    <LogOut className="size-3.5" />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
    </>
  );
}

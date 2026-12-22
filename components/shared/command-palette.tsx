"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Box,
  FolderTree,
  Mail,
  Moon,
  Search,
  Shield,
  Sun,
} from "lucide-react";
import { useTheme } from "next-themes";
import { useQuery } from "convex/react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { convexApi } from "@/lib/convex-api";

interface CommandItem {
  id: string;
  group: "Actions" | "Products" | "Categories" | "Catalogues";
  label: string;
  subtitle?: string;
  icon: React.ComponentType<{ className?: string }>;
  onSelect: () => void;
}

export function CommandPalette({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const categoriesRaw = useQuery(convexApi.categories.listPublicCategories, {});
  const productsRaw = useQuery(convexApi.products.listPublishedProducts, {});
  const cataloguesRaw = useQuery(convexApi.catalogues.listCatalogues, {});
  const categories = useMemo(
    () =>
      (categoriesRaw ?? []).map((c) => ({
        id: c._id,
        name: c.name,
        slug: c.slug,
        visible: c.visible,
      })),
    [categoriesRaw]
  );
  const products = useMemo(
    () =>
      (productsRaw ?? []).map((p) => ({
        id: p._id,
        name: p.name,
        slug: p.slug,
        sku: p.sku,
        moq: p.moq,
        status: p.status,
      })),
    [productsRaw]
  );
  const catalogues = useMemo(
    () =>
      (cataloguesRaw ?? []).map((c) => ({
        id: c._id,
        title: c.title,
        categoryLabel: c.categoryLabel,
        fileSize: c.fileSize,
      })),
    [cataloguesRaw]
  );
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  // Global Ctrl+K / Cmd+K shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onOpenChange]);

  const items = useMemo<CommandItem[]>(() => {
    const go = (href: string) => () => {
      onOpenChange(false);
      setQuery("");
      router.push(href);
    };

    const actions: CommandItem[] = [
      {
        id: "act-contact",
        group: "Actions",
        label: "Submit Procurement Enquiry",
        subtitle: "Request quotes or bulk pricing",
        icon: Mail,
        onSelect: go("/contact"),
      },
      {
        id: "act-catalogues",
        group: "Actions",
        label: "Download PDF Catalogues",
        subtitle: "Browse technical spec books",
        icon: BookOpen,
        onSelect: go("/catalogues"),
      },
      {
        id: "act-theme",
        group: "Actions",
        label: `Switch to ${theme === "dark" ? "Light" : "Dark"} Mode`,
        subtitle: "Toggle visual appearance",
        icon: theme === "dark" ? Sun : Moon,
        onSelect: () => {
          setTheme(theme === "dark" ? "light" : "dark");
          onOpenChange(false);
        },
      },
      {
        id: "act-admin",
        group: "Actions",
        label: "Admin Console",
        subtitle: "Manage products & enquiries",
        icon: Shield,
        onSelect: go("/admin/login"),
      },
    ];

    const catItems: CommandItem[] = categories
      .filter((c) => c.visible)
      .map((c) => ({
        id: `cat-${c.id}`,
        group: "Categories",
        label: c.name,
        subtitle: `/${c.slug}`,
        icon: FolderTree,
        onSelect: go(`/products?category=${c.slug}`),
      }));

    const prodItems: CommandItem[] = products
      .filter((p) => p.status === "published")
      .map((p) => ({
        id: `prod-${p.id}`,
        group: "Products",
        label: p.name,
        subtitle: `${p.sku} · MOQ ${p.moq}`,
        icon: Box,
        onSelect: go(`/products/${p.slug}`),
      }));

    const docItems: CommandItem[] = catalogues.map((d) => ({
      id: `doc-${d.id}`,
      group: "Catalogues",
      label: d.title,
      subtitle: `${d.categoryLabel} · ${d.fileSize}`,
      icon: BookOpen,
      onSelect: go("/catalogues"),
    }));

    const all = [...actions, ...catItems, ...prodItems, ...docItems];
    const q = query.trim().toLowerCase();
    if (!q) return all.slice(0, 10);
    return all
      .filter(
        (item) =>
          item.label.toLowerCase().includes(q) ||
          (item.subtitle ?? "").toLowerCase().includes(q) ||
          item.group.toLowerCase().includes(q)
      )
      .slice(0, 12);
  }, [query, products, categories, catalogues, theme, setTheme, router, onOpenChange]);

  const safeIndex = Math.min(activeIndex, Math.max(0, items.length - 1));

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => (items.length ? (i + 1) % items.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => (items.length ? (i - 1 + items.length) % items.length : 0));
    } else if (e.key === "Enter" && items[safeIndex]) {
      e.preventDefault();
      items[safeIndex].onSelect();
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) {
          setQuery("");
          setActiveIndex(0);
        }
      }}
    >
      <DialogContent
        className="gap-0 overflow-hidden p-0 sm:max-w-lg"
        showCloseButton={false}
      >
        <DialogTitle className="sr-only">Quick Search Command Palette</DialogTitle>
        <div className="flex items-center gap-2.5 border-b border-border px-4 py-3">
          <Search className="size-4 shrink-0 text-muted-foreground" />
          <input
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Search products, SKUs, categories, or actions..."
            className="flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
          />
          <kbd className="hidden rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:inline-block">
            ESC
          </kbd>
        </div>

        <div className="max-h-80 overflow-y-auto p-2">
          {items.length === 0 ? (
            <p className="py-10 text-center text-xs text-muted-foreground">
              No results found for &ldquo;{query}&rdquo;.
            </p>
          ) : (
            <ul className="space-y-0.5">
              {items.map((item, idx) => {
                const Icon = item.icon;
                const active = idx === safeIndex;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={item.onSelect}
                      className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors ${
                        active
                          ? "bg-secondary text-primary"
                          : "text-foreground hover:bg-muted/70"
                      }`}
                    >
                      <span
                        className={`flex size-8 shrink-0 items-center justify-center rounded-md ${
                          active
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        <Icon className="size-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">
                          {item.label}
                        </span>
                        {item.subtitle && (
                          <span className="block truncate font-mono text-[11px] text-muted-foreground">
                            {item.subtitle}
                          </span>
                        )}
                      </span>
                      <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                        {item.group}
                      </span>
                      <ArrowRight className="size-3.5 shrink-0 opacity-60" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-border bg-muted/40 px-4 py-2 text-[11px] text-muted-foreground">
          <span>Use ↑ ↓ arrows to navigate</span>
          <span>↵ Enter to open</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}

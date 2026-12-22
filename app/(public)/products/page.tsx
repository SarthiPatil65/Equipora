"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  PackageSearch,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { ProductCard } from "@/components/public/product-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useQuery } from "convex/react";
import { Skeleton } from "@/components/ui/skeleton";
import { convexApi, type ConvexCategory, type ConvexProduct } from "@/lib/convex-api";
import { useEquipora } from "@/lib/store";
import type { Category, Product } from "@/lib/types";

const PAGE_SIZE = 6;

function ProductsListingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { currentBuyer } = useEquipora();
  const publicRegions = useQuery(convexApi.auth.listPublicActiveRegions, {});
  const buyerRegionName = currentBuyer?.regionName?.trim().toLowerCase() ?? "";
  const buyerRegion = buyerRegionName
    ? (publicRegions ?? []).find((r) => r.name.trim().toLowerCase() === buyerRegionName)
    : undefined;
  const categoriesRaw = useQuery(convexApi.categories.listPublicCategories, {});
  const waitingForBuyerRegion = Boolean(buyerRegionName) && publicRegions === undefined;
  const productsRaw = useQuery(
    convexApi.products.listPublishedProducts,
    waitingForBuyerRegion
      ? "skip"
      : buyerRegion
        ? { regionId: buyerRegion._id }
        : {}
  );
  const hydrated = categoriesRaw !== undefined && productsRaw !== undefined;
  const categories = useMemo<Category[]>(
    () =>
      ((categoriesRaw ?? []) as ConvexCategory[]).map((c) => ({
        id: c._id,
        name: c.name,
        slug: c.slug,
        description: c.description,
        image: c.image,
        icon: c.icon,
        visible: c.visible,
        displayOrder: c.displayOrder,
        updatedAt: new Date(c.updatedAt).toISOString(),
      })),
    [categoriesRaw]
  );
  const products = useMemo<Product[]>(() => {
    const slugById = new Map(categories.map((c) => [c.id, c.slug]));
    return ((productsRaw ?? []) as ConvexProduct[]).map((p) => ({
      id: p._id,
      sku: p.sku,
      name: p.name,
      slug: p.slug,
      categoryId: p.categoryId,
      categorySlug: slugById.get(p.categoryId) ?? "",
      shortDescription: p.shortDescription,
      description: p.description,
      images: p.images,
      specifications: p.specifications,
      complianceBadges: p.complianceBadges,
      moq: p.moq,
      leadTime: p.leadTime,
      status: p.status,
      outOfStock: p.outOfStock,
      featured: p.featured,
      createdAt: new Date(p.createdAt).toISOString(),
      updatedAt: new Date(p.updatedAt).toISOString(),
    }));
  }, [productsRaw, categories]);

  const urlCategory = searchParams.get("category") ?? "all";
  const urlQuery = searchParams.get("q") ?? "";

  const [query, setQuery] = useState(urlQuery);
  const [selectedCategory, setSelectedCategory] = useState(urlCategory);
  const [lastUrlParams, setLastUrlParams] = useState({
    q: urlQuery,
    category: urlCategory,
  });
  const [sortBy, setSortBy] = useState<"featured" | "name-asc" | "newest">("featured");
  const [page, setPage] = useState(1);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  // Keep state synchronized when navigating with new URL query/category params
  if (lastUrlParams.q !== urlQuery || lastUrlParams.category !== urlCategory) {
    setLastUrlParams({ q: urlQuery, category: urlCategory });
    setQuery(urlQuery);
    setSelectedCategory(urlCategory);
    setPage(1);
  }

  const visibleCategories = useMemo(
    () =>
      [...categories]
        .filter((c) => c.visible)
        .sort((a, b) => a.displayOrder - b.displayOrder),
    [categories]
  );

  const categoryNameById = useMemo(
    () => new Map(categories.map((c) => [c.id, c.name])),
    [categories]
  );

  const publishedProducts = useMemo(
    () => products.filter((p) => p.status === "published"),
    [products]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = publishedProducts.filter((p) => {
      if (selectedCategory !== "all" && p.categorySlug !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      const catName = (categoryNameById.get(p.categoryId) ?? "").toLowerCase();
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.categorySlug.toLowerCase().includes(q) ||
        catName.includes(q) ||
        p.shortDescription.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.complianceBadges.some((b) => b.toLowerCase().includes(q))
      );
    });

    const sorted = [...list];
    if (sortBy === "featured") {
      sorted.sort((a, b) => Number(b.featured) - Number(a.featured));
    } else if (sortBy === "name-asc") {
      sorted.sort((a, b) => a.name.localeCompare(b.name));
    } else {
      sorted.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    }
    return sorted;
  }, [publishedProducts, selectedCategory, query, sortBy, categoryNameById]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const applyCategory = (slug: string) => {
    setSelectedCategory(slug);
    setPage(1);
    const params = new URLSearchParams();
    if (slug !== "all") params.set("category", slug);
    if (query.trim()) params.set("q", query.trim());
    const qs = params.toString();
    router.replace(qs ? `/products?${qs}` : "/products", { scroll: false });
  };

  const resetFilters = () => {
    setQuery("");
    setSelectedCategory("all");
    setSortBy("featured");
    setPage(1);
    router.replace("/products", { scroll: false });
  };

  const activeCategoryObj = visibleCategories.find((c) => c.slug === selectedCategory);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Breadcrumb & Heading */}
      <nav aria-label="Breadcrumb" className="mb-3 flex items-center gap-2 text-xs text-muted-foreground">
        <Link href="/" className="hover:text-primary">
          Home
        </Link>
        <span>/</span>
        <span className="font-medium text-foreground">Products</span>
      </nav>

      <div className="flex flex-col items-start justify-between gap-4 border-b border-border pb-6 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            {activeCategoryObj ? activeCategoryObj.name : "All Healthcare Products"}
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
            {activeCategoryObj
              ? activeCategoryObj.description
              : "Browse verified hospital equipment, sterile disposables, CSSD sterilization systems, and surgical instruments."}
          </p>
        </div>
        <span className="font-mono text-xs text-muted-foreground">
          {filtered.length} product{filtered.length === 1 ? "" : "s"}
        </span>
      </div>

      {/* Main layout: Sidebar + Grid */}
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Desktop category sidebar */}
        <aside className="hidden lg:col-span-3 lg:block">
          <div className="sticky top-24 rounded-lg border border-border bg-card p-4 shadow-xs">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-foreground">
                Categories
              </h2>
              {selectedCategory !== "all" && (
                <button
                  type="button"
                  onClick={() => applyCategory("all")}
                  className="text-xs font-medium text-primary hover:underline"
                >
                  Clear
                </button>
              )}
            </div>
            <ul className="mt-3 space-y-1">
              <li>
                <button
                  type="button"
                  onClick={() => applyCategory("all")}
                  className={`flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm transition-colors ${
                    selectedCategory === "all"
                      ? "bg-secondary font-medium text-primary"
                      : "text-foreground hover:bg-muted"
                  }`}
                >
                  <span>All Divisions</span>
                  <span className="font-mono text-xs text-muted-foreground">
                    {publishedProducts.length}
                  </span>
                </button>
              </li>
              {visibleCategories.map((cat) => {
                const count = publishedProducts.filter(
                  (p) => p.categoryId === cat.id
                ).length;
                const active = selectedCategory === cat.slug;
                return (
                  <li key={cat.id}>
                    <button
                      type="button"
                      onClick={() => applyCategory(cat.slug)}
                      className={`flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm transition-colors ${
                        active
                          ? "bg-secondary font-medium text-primary"
                          : "text-foreground hover:bg-muted"
                      }`}
                    >
                      <span>{cat.name}</span>
                      <span className="font-mono text-xs text-muted-foreground">
                        {count}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </aside>

        {/* Results column */}
        <div className="lg:col-span-9">
          {/* Toolbar */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 sm:max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by name, SKU, ISO standard..."
                className="h-9 bg-card pl-9 text-sm"
                aria-label="Filter products"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setPage(1);
                  }}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="h-9 lg:hidden"
                onClick={() => setMobileFilterOpen((v) => !v)}
              >
                <SlidersHorizontal className="size-3.5" />
                Filter
              </Button>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                aria-label="Sort products"
                className="h-9 rounded-lg border border-border bg-card px-3 text-xs font-medium text-foreground outline-none focus:border-ring focus:ring-2 focus:ring-ring/30"
              >
                <option value="featured">Sort: Featured</option>
                <option value="name-asc">Sort: Name (A–Z)</option>
                <option value="newest">Sort: Recently Updated</option>
              </select>
            </div>
          </div>

          {/* Mobile category pills */}
          {mobileFilterOpen && (
            <div className="mt-4 flex flex-wrap gap-2 rounded-lg border border-border bg-card p-3 lg:hidden">
              <button
                type="button"
                onClick={() => applyCategory("all")}
                className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                  selectedCategory === "all"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-foreground"
                }`}
              >
                All ({publishedProducts.length})
              </button>
              {visibleCategories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => applyCategory(cat.slug)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                    selectedCategory === cat.slug
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-foreground"
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          )}

          {/* Active filter chips */}
          {(selectedCategory !== "all" || query.trim()) && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {selectedCategory !== "all" && (
                <Badge variant="secondary" className="gap-1.5 pr-1.5">
                  Category: {activeCategoryObj?.name ?? selectedCategory}
                  <button
                    type="button"
                    onClick={() => applyCategory("all")}
                    aria-label="Remove category filter"
                  >
                    <X className="size-3" />
                  </button>
                </Badge>
              )}
              {query.trim() && (
                <Badge variant="secondary" className="gap-1.5 pr-1.5">
                  Search: &ldquo;{query.trim()}&rdquo;
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    aria-label="Remove search filter"
                  >
                    <X className="size-3" />
                  </button>
                </Badge>
              )}
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-medium text-muted-foreground hover:text-primary"
              >
                Reset all
              </button>
            </div>
          )}

          {/* Grid */}
          {!hydrated ? (
            <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="overflow-hidden rounded-lg border border-border bg-card p-3">
                  <Skeleton className="aspect-[4/3] w-full rounded-md" />
                  <Skeleton className="mt-3 h-4 w-2/3" />
                  <Skeleton className="mt-2 h-3 w-full" />
                  <Skeleton className="mt-2 h-3 w-4/5" />
                </div>
              ))}
            </div>
          ) : pageItems.length === 0 ? (
            <div className="mt-8 flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card px-6 py-16 text-center">
              <div className="flex size-12 items-center justify-center rounded-lg bg-secondary text-primary">
                <PackageSearch className="size-6" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-foreground">
                No matching products found
              </h3>
              <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                Try clearing your search term or selecting another healthcare
                product category.
              </p>
              <Button variant="outline" className="mt-5" onClick={resetFilters}>
                Reset Filters
              </Button>
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {pageItems.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  categoryName={categoryNameById.get(product.categoryId)}
                />
              ))}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-8 flex items-center justify-between border-t border-border pt-5">
              <p className="text-xs text-muted-foreground">
                Page <span className="font-mono text-foreground">{safePage}</span> of{" "}
                <span className="font-mono text-foreground">{totalPages}</span>
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="size-4" />
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                  <ChevronRight className="size-4" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ProductsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <Skeleton className="h-8 w-64" />
          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-72 rounded-lg" />
            ))}
          </div>
        </div>
      }
    >
      <ProductsListingContent />
    </Suspense>
  );
}

"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useMemo } from "react";
import { useQuery } from "convex/react";
import { ArrowLeft, CalendarDays, Printer, ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/shared/brand-logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { convexApi, type ConvexCategory, type ConvexProduct } from "@/lib/convex-api";

interface PrintProduct {
  id: string;
  sku: string;
  name: string;
  categoryId: string;
  shortDescription: string;
  moq: string;
  leadTime: string;
  image: string;
  badges: string[];
}

interface PrintCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
}

function LiveCataloguePrintInner() {
  const searchParams = useSearchParams();
  const categorySlug = searchParams.get("category") ?? "";

  const convexCategoriesRaw = useQuery(
    convexApi.categories.listPublicCategories,
    {}
  );
  const convexProductsRaw = useQuery(
    convexApi.products.listPublishedProducts,
    { includeAllMaster: true }
  );

  const { categories, products } = useMemo(() => {
    const cCats = (convexCategoriesRaw ?? []) as ConvexCategory[];
    const cProds = (convexProductsRaw ?? []) as ConvexProduct[];

    return {
      categories: cCats.map<PrintCategory>((c) => ({
        id: c._id,
        name: c.name,
        slug: c.slug,
        description: c.description,
      })),
      products: cProds.map<PrintProduct>((p) => ({
        id: p._id,
        sku: p.sku,
        name: p.name,
        categoryId: p.categoryId,
        shortDescription: p.shortDescription,
        moq: p.moq,
        leadTime: p.leadTime,
        image: p.images[0] || "/images/sterile-storage-hero.jpg",
        badges: p.complianceBadges,
      })),
    };
  }, [convexCategoriesRaw, convexProductsRaw]);

  const activeCategories = useMemo(() => {
    if (!categorySlug) return categories;
    return categories.filter((c) => c.slug === categorySlug);
  }, [categories, categorySlug]);

  const totalProducts = useMemo(() => {
    const allowedIds = new Set(activeCategories.map((c) => c.id));
    return products.filter((p) => allowedIds.has(p.categoryId)).length;
  }, [activeCategories, products]);

  const title =
    categorySlug && activeCategories[0]
      ? `${activeCategories[0].name} — Live Product Catalogue`
      : "Equipora Complete Master Product Catalogue";

  return (
    <div className="min-h-screen bg-muted/30 py-8 print:bg-white print:py-0">
      {/* Toolbar (hidden in saved PDF) */}
      <div className="mx-auto mb-5 flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 print:hidden">
        <Link
          href="/catalogues"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-primary"
        >
          <ArrowLeft className="size-3.5" />
          Back to Catalogues
        </Link>
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="text-[11px] text-primary">
            Live Auto-Generated · {totalProducts} Products
          </Badge>
          <Button size="sm" onClick={() => window.print()}>
            <Printer className="size-3.5" />
            Download / Print PDF
          </Button>
        </div>
      </div>

      {/* Printable Catalogue Document */}
      <div className="mx-auto max-w-5xl bg-white p-8 text-slate-900 shadow-sm print:max-w-none print:p-6 print:shadow-none sm:p-10">
        {/* Cover Header */}
        <header className="flex flex-col items-start justify-between gap-4 border-b-2 border-teal-700 pb-6 sm:flex-row sm:items-center">
          <div>
            <BrandLogo href="/" subtitle="AUTO-GENERATED LIVE CATALOGUE" />
            <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
              {title}
            </h1>
            <p className="mt-1 text-xs text-slate-600">
              Always up to date — automatically includes every newly published
              product added by Super Admin.
            </p>
          </div>
          <div className="text-left text-xs text-slate-600 sm:text-right">
            <p className="inline-flex items-center gap-1 font-medium text-teal-800">
              <ShieldCheck className="size-3.5" />
              ISO 13485 Certified
            </p>
            <p className="mt-1 flex items-center gap-1 sm:justify-end">
              <CalendarDays className="size-3.5" />
              Generated: 2026-12-22
            </p>
            <p className="mt-0.5 font-mono font-semibold text-slate-900">
              {activeCategories.length} Categories · {totalProducts} Products
            </p>
          </div>
        </header>

        {/* Category Sections */}
        <div className="mt-8 space-y-10">
          {activeCategories.map((cat) => {
            const catProducts = products.filter((p) => p.categoryId === cat.id);
            if (catProducts.length === 0) return null;
            return (
              <section key={cat.id} className="break-inside-avoid-page">
                <div className="mb-4 flex items-end justify-between border-b border-slate-200 pb-2">
                  <div>
                    <h2 className="text-lg font-bold text-teal-800">{cat.name}</h2>
                    <p className="text-xs text-slate-500">{cat.description}</p>
                  </div>
                  <span className="font-mono text-xs font-semibold text-slate-600">
                    {catProducts.length} items
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {catProducts.map((prod) => (
                    <div
                      key={prod.id}
                      className="flex break-inside-avoid gap-3 rounded-lg border border-slate-200 p-3"
                    >
                      <div className="relative size-16 shrink-0 overflow-hidden rounded-md border border-slate-200 bg-slate-100">
                        <Image
                          src={prod.image}
                          alt={prod.name}
                          fill
                          sizes="64px"
                          className="object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[10px] font-semibold text-teal-700">
                            {prod.sku}
                          </span>
                          <span className="text-[10px] text-slate-500">
                            MOQ: {prod.moq}
                          </span>
                        </div>
                        <h3 className="mt-0.5 text-xs font-semibold text-slate-900">
                          {prod.name}
                        </h3>
                        <p className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-slate-600">
                          {prod.shortDescription}
                        </p>
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {prod.badges.slice(0, 2).map((b) => (
                            <span
                              key={b}
                              className="rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-medium text-slate-700"
                            >
                              {b}
                            </span>
                          ))}
                          <span className="text-[9px] text-slate-500">
                            · {prod.leadTime}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>

        <footer className="mt-10 border-t border-slate-200 pt-4 text-center text-[10px] text-slate-500">
          Equipora B2B Healthcare Equipment Supplier Platform · Auto-generated live
          from latest published product inventory.
        </footer>
      </div>
    </div>
  );
}

export default function LiveCataloguePrintPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background" />}>
      <LiveCataloguePrintInner />
    </Suspense>
  );
}

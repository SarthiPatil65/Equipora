"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useQuery } from "convex/react";
import {
  ArrowRight,
  Award,
  Building2,
  CheckCircle2,
  Clock,
  FileDown,
  FileText,
  Layers,
  MapPin,
  PackageCheck,
  Search,
  ShieldCheck,
  Stethoscope,
  Syringe,
  Truck,
  UserCog,
} from "lucide-react";
import { ProductCard } from "@/components/public/product-card";
import {
  ProcurementFaq,
  ProcurementWorkflow,
} from "@/components/public/procurement-sections";
import { AnimatedCounter } from "@/components/shared/animated-counter";
import { Reveal } from "@/components/shared/reveal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { convexApi, type ConvexCategory, type ConvexProduct } from "@/lib/convex-api";
import type { Category, Product } from "@/lib/types";

const CATEGORY_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  Syringe,
  ShieldCheck,
  PackageCheck,
  Layers,
  Stethoscope,
};

const QUICK_SEARCHES = [
  { label: "Luer-Lock Syringes", query: "syringe" },
  { label: "CSSD Trays", query: "cssd" },
  { label: "Nitrile Gloves", query: "nitrile" },
  { label: "Surgical Kits", query: "surgery" },
];

const WHY_CHOOSE_US = [
  {
    icon: Award,
    title: "ISO 13485 & CE Certified",
    description:
      "Every sterile lot ships with batch-level Certificates of Analysis, EO validation summaries, and full regulatory traceability.",
  },
  {
    icon: Truck,
    title: "Reliable Bulk Fulfillment",
    description:
      "Dedicated climate-controlled distribution hubs support standing quarterly contracts and multi-campus split deliveries.",
  },
  {
    icon: FileText,
    title: "Tender-Ready Documentation",
    description:
      "Instant access to technical spec sheets, DIN/EN compliance dossiers, and downloadable procurement PDF catalogues.",
  },
  {
    icon: Clock,
    title: "24-Hour Quote Turnaround",
    description:
      "Dedicated hospital account specialists respond to every RFQ with transparent tiered volume pricing within one business day.",
  },
];

export default function HomePage() {
  const router = useRouter();
  const publicRegions = useQuery(convexApi.auth.listPublicActiveRegions, {});
  const categoriesRaw = useQuery(convexApi.categories.listPublicCategories, {});
  const productsRaw = useQuery(convexApi.products.listPublishedProducts, {
    includeAllMaster: true,
  });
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
  const topRegions = (publicRegions ?? []).slice(0, 3);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategorySlug, setActiveCategorySlug] = useState<string | null>(null);

  const visibleCategories = [...categories]
    .filter((c) => c.visible)
    .sort((a, b) => a.displayOrder - b.displayOrder);

  const activeCategory =
    visibleCategories.find((c) => c.slug === activeCategorySlug) ??
    visibleCategories[0];

  const publishedProducts = products.filter((p) => p.status === "published");
  const featuredProducts = publishedProducts
    .filter((p) => p.featured)
    .slice(0, 4);

  const activeCategoryProducts = activeCategory
    ? publishedProducts.filter((p) => p.categoryId === activeCategory.id)
    : [];

  const categoryNameById = new Map(categories.map((c) => [c.id, c.name]));

  const liveSearchResults = searchQuery.trim()
    ? publishedProducts
        .filter((p) => {
          const q = searchQuery.trim().toLowerCase();
          const catName = (categoryNameById.get(p.categoryId) ?? "").toLowerCase();
          return (
            p.name.toLowerCase().includes(q) ||
            p.sku.toLowerCase().includes(q) ||
            catName.includes(q) ||
            p.shortDescription.toLowerCase().includes(q) ||
            p.complianceBadges.some((b) => b.toLowerCase().includes(q))
          );
        })
        .slice(0, 5)
    : [];

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    router.push(q ? `/products?q=${encodeURIComponent(q)}` : "/products");
  };

  return (
    <div className="flex flex-col">
      {/* Calm ambient Hero */}
      <section className="soft-hero-glow relative z-20 overflow-visible border-b border-border/70 bg-card/60">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-14 sm:px-6 md:py-20 lg:grid-cols-12 lg:gap-12 lg:px-8">
          <div className="animate-fade-up relative z-30 lg:col-span-6">
            <Badge
              variant="secondary"
              className="mb-5 border border-primary/20 bg-card/80 px-3 py-1 text-xs font-medium text-primary shadow-2xs backdrop-blur-sm"
            >
              <span className="animate-pulse-soft inline-block size-1.5 rounded-full bg-primary" />
              ISO 13485 Certified · Multi-Region Healthcare Supply
            </Badge>

            <h1 className="text-3xl font-semibold leading-[1.15] tracking-tight text-foreground sm:text-4xl lg:text-[44px]">
              Calm, dependable supply for modern clinical care.
            </h1>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground">
              Equipora supports hospitals, CSSD departments, and pharmaceutical
              buyers with verified syringes, sterilization systems, consumables,
              surgical linen, and precision instruments.
            </p>

            {/* Quick search bar with live instant results */}
            <form
              onSubmit={handleSearch}
              className="relative z-40 mt-7 flex max-w-lg flex-col gap-2.5 sm:flex-row"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search syringes, CSSD trays, SKU..."
                  className="h-11 rounded-xl border-border/80 bg-card/95 pl-10 text-sm shadow-xs transition-shadow focus-visible:shadow-sm"
                  aria-label="Search medical products"
                />
                {searchQuery.trim() && (
                  <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-50 overflow-hidden rounded-xl border border-border bg-card shadow-xl">
                    {liveSearchResults.length === 0 ? (
                      <div className="px-4 py-3 text-xs text-muted-foreground">
                        No products matching &ldquo;{searchQuery.trim()}&rdquo;.
                      </div>
                    ) : (
                      <ul className="divide-y divide-border/70">
                        {liveSearchResults.map((prod) => (
                          <li key={prod.id}>
                            <button
                              type="button"
                              onClick={() => {
                                setSearchQuery("");
                                router.push(`/products/${prod.slug}`);
                              }}
                              className="flex w-full cursor-pointer items-center gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-muted/60"
                            >
                              <div className="relative size-9 shrink-0 overflow-hidden rounded-md border border-border bg-muted">
                                <Image
                                  src={
                                    prod.images[0] ||
                                    "/images/sterile-storage-hero.jpg"
                                  }
                                  alt={prod.name}
                                  fill
                                  sizes="36px"
                                  className="object-cover"
                                />
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-xs font-semibold text-foreground">
                                  {prod.name}
                                </p>
                                <p className="truncate font-mono text-[10px] text-muted-foreground">
                                  {categoryNameById.get(prod.categoryId) ?? "Product"} ·{" "}
                                  {prod.sku}
                                </p>
                              </div>
                              <ArrowRight className="size-3.5 shrink-0 text-primary/70" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                    <button
                      type="submit"
                      className="flex w-full cursor-pointer items-center justify-between border-t border-border bg-muted/40 px-3.5 py-2 text-[11px] font-medium text-primary hover:bg-muted/70"
                    >
                      <span>View all results for &ldquo;{searchQuery.trim()}&rdquo;</span>
                      <ArrowRight className="size-3" />
                    </button>
                  </div>
                )}
              </div>
              <Button
                type="submit"
                className="h-11 rounded-xl px-5 font-medium shadow-xs transition-transform active:scale-[0.98]"
              >
                Search
              </Button>
            </form>

            {/* Interactive quick-search chips */}
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[11px] font-medium text-muted-foreground">
                Popular:
              </span>
              {QUICK_SEARCHES.map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() =>
                    router.push(`/products?q=${encodeURIComponent(chip.query)}`)
                  }
                  className="rounded-full border border-border/80 bg-card/80 px-2.5 py-1 text-[11px] font-medium text-foreground/85 transition-all hover:border-primary/40 hover:bg-secondary hover:text-primary"
                >
                  {chip.label}
                </button>
              ))}
            </div>

            {/* Dual CTAs */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link href="/products">
                <Button variant="outline" className="h-9 rounded-lg bg-card/80 px-4">
                  Explore All Products
                  <ArrowRight className="size-4" />
                </Button>
              </Link>
              <Link href="/signup">
                <Button
                  variant="secondary"
                  className="h-9 rounded-lg px-4 text-primary"
                >
                  <ShieldCheck className="size-4" />
                  Verify Hospital / Pharmacy
                </Button>
              </Link>
              <Link href="/catalogues">
                <Button
                  variant="ghost"
                  className="h-9 rounded-lg px-3 text-primary hover:bg-secondary/80"
                >
                  <FileDown className="size-4" />
                  Catalogues
                </Button>
              </Link>
            </div>

            {/* Live catalogue metrics */}
            <dl className="mt-9 grid max-w-lg grid-cols-3 gap-4 border-t border-border/70 pt-6">
              <div>
                <dt className="text-xs text-muted-foreground">Categories</dt>
                <dd className="mt-0.5 font-mono text-xl font-semibold text-foreground">
                  <AnimatedCounter end={visibleCategories.length} />
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Published Products</dt>
                <dd className="mt-0.5 font-mono text-xl font-semibold text-foreground">
                  <AnimatedCounter end={publishedProducts.length} />
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Active Regions</dt>
                <dd className="mt-0.5 font-mono text-xl font-semibold text-foreground">
                  <AnimatedCounter end={(publicRegions ?? []).length} />
                </dd>
              </div>
            </dl>
          </div>

          {/* Right hero image with soft floating pill */}
          <div className="animate-fade-up-delay relative lg:col-span-6">
            <div className="relative overflow-hidden rounded-2xl border border-border/80 bg-card shadow-lg">
              <div className="relative aspect-[4/3] w-full">
                <Image
                  src="/images/sterile-storage-hero.jpg"
                  alt="Equipora sterile medical supply storage room with stainless steel shelving and trays"
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 bg-card/95 px-4 py-3 text-xs backdrop-blur-sm">
                <span className="inline-flex items-center gap-2 font-medium text-foreground">
                  <Building2 className="size-3.5 text-primary" />
                  Central Sterile Core Distribution
                </span>
                <span className="font-mono text-muted-foreground">
                  EN ISO 11607 · SAL 10⁻⁶
                </span>
              </div>
            </div>

            {/* Subtle floating assurance pill */}
            <div className="animate-float-slow hidden items-center gap-2.5 rounded-xl border border-border/80 bg-card/95 px-3.5 py-2.5 shadow-md backdrop-blur-md sm:flex sm:absolute sm:-left-5 sm:top-6">
              <span className="flex size-8 items-center justify-center rounded-lg bg-secondary text-primary">
                <CheckCircle2 className="size-4" />
              </span>
              <div className="leading-tight">
                <p className="text-xs font-semibold text-foreground">
                  Batch Traceable
                </p>
                <p className="text-[11px] text-muted-foreground">
                  CoA &amp; EO validated lots
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Division Spotlight */}
      <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              Product Divisions
            </p>
            <h2 className="mt-1.5 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Explore our five clinical divisions
            </h2>
          </div>
          <Link
            href="/products"
            className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
          >
            Browse full catalogue
            <ArrowRight className="size-4" />
          </Link>
        </div>

        {/* Interactive selector tabs */}
        <div className="mt-7 flex flex-wrap gap-2">
          {visibleCategories.map((category) => {
            const Icon = CATEGORY_ICONS[category.icon] ?? ShieldCheck;
            const selected = activeCategory?.id === category.id;
            return (
              <button
                key={category.id}
                type="button"
                onClick={() => setActiveCategorySlug(category.slug)}
                className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition-all duration-200 ${
                  selected
                    ? "border-primary/40 bg-secondary text-primary shadow-xs"
                    : "border-border/80 bg-card text-muted-foreground hover:border-primary/25 hover:text-foreground"
                }`}
              >
                <Icon className="size-3.5" />
                {category.name}
              </button>
            );
          })}
        </div>

        {/* Spotlight panel */}
        {activeCategory && (
          <div
            key={activeCategory.id}
            className="animate-fade-up mt-5 grid grid-cols-1 overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm lg:grid-cols-12"
          >
            <div className="relative aspect-[16/10] bg-muted/50 lg:col-span-5 lg:aspect-auto">
              <Image
                src={activeCategory.image}
                alt={activeCategory.name}
                fill
                sizes="(max-width: 1024px) 100vw, 42vw"
                className="object-cover"
              />
            </div>
            <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-7">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="secondary" className="text-primary">
                    Active Division
                  </Badge>
                  <span className="font-mono text-xs text-muted-foreground">
                    {activeCategoryProducts.length} available SKU
                    {activeCategoryProducts.length === 1 ? "" : "s"}
                  </span>
                </div>
                <h3 className="mt-3 text-2xl font-semibold tracking-tight text-foreground">
                  {activeCategory.name}
                </h3>
                <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
                  {activeCategory.description}
                </p>

                {activeCategoryProducts.length > 0 && (
                  <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {activeCategoryProducts.slice(0, 4).map((prod) => (
                      <Link
                        key={prod.id}
                        href={`/products/${prod.slug}`}
                        className="group flex items-center justify-between gap-2 rounded-lg border border-border/70 bg-background/70 px-3 py-2 text-xs transition-all hover:border-primary/35 hover:bg-secondary/50"
                      >
                        <span className="truncate font-medium text-foreground group-hover:text-primary">
                          {prod.name}
                        </span>
                        <ArrowRight className="size-3 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-6 flex flex-wrap gap-3 border-t border-border/60 pt-5">
                <Link href={`/products?category=${activeCategory.slug}`}>
                  <Button className="h-9 rounded-lg px-4">
                    View {activeCategory.name}
                    <ArrowRight className="size-4" />
                  </Button>
                </Link>
                <Link href={`/contact?category=${activeCategory.slug}`}>
                  <Button variant="outline" className="h-9 rounded-lg px-4">
                    Request Division Quote
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Featured Products with Quick View */}
      <section className="border-y border-border/70 bg-card/55 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                Featured Specifications
              </p>
              <h2 className="mt-1.5 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                Most-requested clinical products
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Hover any card to open a quick specification preview.
              </p>
            </div>
            <Link href="/products">
              <Button variant="outline" className="h-9 rounded-lg bg-card">
                View All Products
                <ArrowRight className="size-4" />
              </Button>
            </Link>
          </div>

          {featuredProducts.length === 0 ? (
            <div className="mt-8 rounded-xl border border-dashed border-border bg-card p-10 text-center text-sm text-muted-foreground">
              No featured products published yet. Products added in the Admin Console will appear here.
            </div>
          ) : (
          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {featuredProducts.map((product, idx) => (
              <Reveal key={product.id} delayMs={idx * 75} variant="up" className="h-full">
                <ProductCard
                  product={product}
                  categoryName={categoryNameById.get(product.categoryId)}
                />
              </Reveal>
            ))}
          </div>
          )}
        </div>
      </section>

      {/* Why Choose Us */}
      <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            Why Choose Equipora
          </p>
          <h2 className="mt-1.5 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Designed for calm, confident procurement
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            From hospital tender reviews to recurring ward replenishment, our
            operations reduce compliance friction and supply risk.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {WHY_CHOOSE_US.map((item, idx) => {
            const Icon = item.icon;
            return (
              <Reveal key={item.title} delayMs={idx * 75} variant="up">
                <div className="card-calm group flex h-full flex-col p-5">
                  <div className="flex size-10 items-center justify-center rounded-xl bg-secondary text-primary transition-colors duration-300 group-hover:bg-primary group-hover:text-primary-foreground">
                    <Icon className="size-4.5" />
                  </div>
                  <h3 className="mt-4 text-sm font-semibold text-foreground">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                    {item.description}
                  </p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* Interactive 4-step Procurement Workflow */}
      <ProcurementWorkflow />

      {/* Maharashtra Regional Supply Network */}
      <section className="border-y border-border/70 bg-card/55 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                Regional Supply Network
              </p>
              <h2 className="mt-1.5 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                Local regional coverage &amp; partner verification
              </h2>
              <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
                Browse all products openly anytime. Register with your GSTIN or
                Drug License for verified institutional onboarding under your
                local regional team.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href="/regions">
                <Button size="sm" className="h-9 rounded-lg">
                  See All Regions
                  <ArrowRight className="size-4" />
                </Button>
              </Link>
              <Link href="/admin/login">
                <Button variant="outline" size="sm" className="h-9 rounded-lg bg-card">
                  <UserCog className="size-4 text-primary" />
                  Regional Manager Portal
                </Button>
              </Link>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
            {publicRegions === undefined ? (
              Array.from({ length: 3 }).map((_, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-border bg-card p-6 space-y-3"
                >
                  <Skeleton className="size-10 rounded-xl" />
                  <Skeleton className="h-5 w-32" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-3/4" />
                </div>
              ))
            ) : topRegions.length === 0 ? (
              <div className="col-span-full rounded-xl border border-dashed border-border bg-card p-10 text-center text-sm text-muted-foreground">
                No active regions registered yet. Add branches in the Admin Console.
              </div>
            ) : (
              topRegions.map((hub, idx) => (
                <Reveal key={hub._id} delayMs={idx * 75} variant="up">
                  <div className="card-calm flex h-full flex-col justify-between p-6">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="flex size-10 items-center justify-center rounded-xl bg-secondary text-primary">
                          <MapPin className="size-5" />
                        </span>
                        <Badge variant="outline" className="font-mono text-[10px]">
                          {hub.code}
                        </Badge>
                      </div>
                      <h3 className="mt-4 text-lg font-semibold text-foreground">
                        {hub.name}
                      </h3>
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                        {hub.description ??
                          `Active supply branch and verified partner onboarding hub for ${hub.name}.`}
                      </p>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-border/70 pt-3.5 text-xs">
                      <Link
                        href="/signup"
                        className="font-medium text-primary hover:underline"
                      >
                        Register partner →
                      </Link>
                      <Link
                        href="/admin/login"
                        className="text-muted-foreground hover:text-foreground"
                      >
                        Manager access
                      </Link>
                    </div>
                  </div>
                </Reveal>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Procurement FAQ Accordion */}
      <ProcurementFaq />

      {/* Soft Enquiry CTA */}
      <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <Reveal variant="scale">
          <div className="relative flex flex-col items-start justify-between gap-6 overflow-hidden rounded-2xl border border-primary/20 bg-primary/95 px-6 py-10 text-primary-foreground shadow-lg sm:px-10 md:flex-row md:items-center">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full bg-white/10 blur-3xl"
          />
          <div className="relative max-w-xl">
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Need bulk pricing or tender documentation?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-primary-foreground/85">
              Share your annual volume estimate or bill of quantities. Our
              procurement desk replies with ISO dossiers and formal quotes
              within 24 business hours.
            </p>
          </div>
          <div className="relative flex flex-wrap gap-3">
            <Link href="/contact">
              <Button
                size="lg"
                variant="secondary"
                className="h-10 rounded-xl bg-background px-5 font-medium text-primary shadow-xs hover:bg-background/95"
              >
                Submit Procurement Enquiry
                <ArrowRight className="size-4" />
              </Button>
            </Link>
            <Link href="/catalogues">
              <Button
                size="lg"
                variant="outline"
                className="h-10 rounded-xl border-primary-foreground/30 bg-transparent px-4 text-primary-foreground hover:bg-primary-foreground/10"
              >
                Browse Catalogues
              </Button>
            </Link>
          </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
}

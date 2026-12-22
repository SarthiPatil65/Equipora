"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { useQuery } from "convex/react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  FileDown,
  Lock,
  Package,
  Plus,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { ProductCard } from "@/components/public/product-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { convexApi, type ConvexCategory, type ConvexProduct } from "@/lib/convex-api";
import { useShortlist } from "@/lib/shortlist";
import { useEquipora } from "@/lib/store";
import type { Category, Product } from "@/lib/types";

function ProductDetailInner() {
  const router = useRouter();
  const params = useParams<{ slug: string }>();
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
  const { addItem, hasItem } = useShortlist();
  const [activeImage, setActiveImage] = useState(0);

  const product = products.find((p) => p.slug === params.slug);
  const category = product
    ? categories.find((c) => c.id === product.categoryId)
    : undefined;

  if (productsRaw === undefined || categoriesRaw === undefined) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center text-sm text-muted-foreground sm:px-6">
        Loading product...
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
        <h1 className="text-2xl font-semibold text-foreground">Product not found</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This product may have been archived or moved to a different category.
        </p>
        <Link href="/products" className="mt-6 inline-block">
          <Button>
            <ArrowLeft className="size-4" />
            Back to Products
          </Button>
        </Link>
      </div>
    );
  }

  const related = products
    .filter(
      (p) =>
        p.status === "published" &&
        p.id !== product.id &&
        p.categoryId === product.categoryId
    )
    .slice(0, 4);

  const currentImg =
    product.images[activeImage] ?? product.images[0] ?? "/images/sterile-storage-hero.jpg";

  const handleSpecDownload = () => {
    toast.success(`Spec sheet prepared for ${product.sku}`, {
      description: "Download will connect directly to Convex file storage when enabled.",
    });
  };

  const shortlisted = hasItem(product.id);
  const handleQuoteClick = () => {
    if (!currentBuyer) {
      toast.info("Please sign in to add products to your Quote list.");
      router.push(`/login?next=${encodeURIComponent(`/products/${product.slug}`)}`);
      return;
    }
    addItem(product);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <Link href="/" className="hover:text-primary">
          Home
        </Link>
        <span>/</span>
        <Link href="/products" className="hover:text-primary">
          Products
        </Link>
        {category && (
          <>
            <span>/</span>
            <Link
              href={`/products?category=${category.slug}`}
              className="hover:text-primary"
            >
              {category.name}
            </Link>
          </>
        )}
        <span>/</span>
        <span className="font-medium text-foreground">{product.sku}</span>
      </nav>

      {/* Main 2-column hero */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Image gallery */}
        <div className="lg:col-span-6">
          <div className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
            <div className="relative aspect-[4/3] w-full bg-muted/40">
              <Image
                src={currentImg}
                alt={product.name}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
            </div>
          </div>
          {product.images.length > 1 && (
            <div className="mt-3 grid grid-cols-4 gap-3">
              {product.images.map((img, idx) => (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  onClick={() => setActiveImage(idx)}
                  aria-label={`View image ${idx + 1}`}
                  className={`relative aspect-[4/3] overflow-hidden rounded-lg border transition-all ${
                    activeImage === idx
                      ? "border-primary ring-2 ring-primary/25"
                      : "border-border opacity-80 hover:opacity-100"
                  }`}
                >
                  <Image
                    src={img}
                    alt={`${product.name} view ${idx + 1}`}
                    fill
                    sizes="160px"
                    className="object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Summary & CTA */}
        <div className="flex flex-col lg:col-span-6">
          <div className="flex flex-wrap items-center gap-2">
            {category && (
              <Badge variant="secondary" className="text-primary">
                {category.name}
              </Badge>
            )}
            <Badge variant="outline" className="font-mono text-[11px]">
              SKU: {product.sku}
            </Badge>
          </div>

          <h1 className="mt-3 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            {product.name}
          </h1>

          <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
            {product.description}
          </p>

          {/* Compliance chips */}
          {product.complianceBadges.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-2">
              {product.complianceBadges.map((badge) => (
                <span
                  key={badge}
                  className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2.5 py-1 text-xs font-medium text-foreground"
                >
                  <CheckCircle2 className="size-3.5 text-primary" />
                  {badge}
                </span>
              ))}
            </div>
          )}

          {/* Procurement quick facts */}
          <div className="mt-6 grid grid-cols-1 gap-3 rounded-lg border border-border bg-card p-4 sm:grid-cols-2">
            <div className="flex items-start gap-2.5">
              <Package className="mt-0.5 size-4 shrink-0 text-primary" />
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                  Minimum Order Qty
                </p>
                <p className="mt-0.5 font-mono text-sm font-medium text-foreground">
                  {product.moq}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Clock className="mt-0.5 size-4 shrink-0 text-primary" />
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                  Standard Lead Time
                </p>
                <p className="mt-0.5 font-mono text-sm font-medium text-foreground">
                  {product.leadTime}
                </p>
              </div>
            </div>
          </div>

          {/* Primary Actions */}
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href={`/contact?product=${encodeURIComponent(product.name)}&category=${encodeURIComponent(product.categorySlug)}`}
              className="flex-1 sm:flex-initial"
            >
              <Button size="lg" className="h-10 w-full px-6 font-medium sm:w-auto">
                Request an Enquiry
                <ArrowRight className="size-4" />
              </Button>
            </Link>
            <Button
              size="lg"
              variant={shortlisted ? "secondary" : "outline"}
              onClick={handleQuoteClick}
              className="h-10 px-5"
            >
              {!currentBuyer ? (
                <>
                  <Lock className="size-4" />
                  Sign in to Quote
                </>
              ) : shortlisted ? (
                <>
                  <Check className="size-4 text-primary" />
                  In Quote List
                </>
              ) : (
                <>
                  <Plus className="size-4 text-primary" />
                  Add to Quote
                </>
              )}
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={handleSpecDownload}
              className="h-10 px-5"
            >
              <FileDown className="size-4" />
              Download Spec Sheet
            </Button>
          </div>

          <p className="mt-4 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <ShieldCheck className="size-3.5 text-primary" />
            Institutional supply only. No online payment required.
          </p>
        </div>
      </div>

      {/* Technical Specifications table */}
      <section className="mt-14">
        <h2 className="text-xl font-semibold tracking-tight text-foreground">
          Technical Specifications
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Verified engineering and regulatory specifications for tender review.
        </p>

        <div className="mt-5 overflow-hidden rounded-xl border border-border bg-card shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <tbody className="divide-y divide-border">
                {product.specifications.map((spec, idx) => (
                  <tr
                    key={spec.label}
                    className={idx % 2 === 1 ? "bg-muted/35" : "bg-card"}
                  >
                    <th className="w-1/3 px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      {spec.label}
                    </th>
                    <td className="px-5 py-3.5 font-mono text-sm text-foreground">
                      {spec.value}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Related products */}
      {related.length > 0 && (
        <section className="mt-14 border-t border-border pt-12">
          <div className="flex items-end justify-between gap-4">
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              Related Products
            </h2>
            <Link
              href={category ? `/products?category=${category.slug}` : "/products"}
              className="text-sm font-medium text-primary hover:underline"
            >
              View category →
            </Link>
          </div>
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((item) => (
              <ProductCard
                key={item.id}
                product={item}
                categoryName={category?.name}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default function ProductDetailPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-12" />}>
      <ProductDetailInner />
    </Suspense>
  );
}

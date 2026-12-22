"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useMemo } from "react";
import { useQuery } from "convex/react";
import { ProductEditorForm } from "@/components/admin/product-editor-form";
import { Button } from "@/components/ui/button";
import {
  convexApi,
  type ConvexCategory,
  type ConvexProduct,
} from "@/lib/convex-api";
import { getStoredSessionToken } from "@/lib/device";
import type { Product } from "@/lib/types";

function EditProductInner() {
  const params = useParams<{ id: string }>();
  const sessionToken = getStoredSessionToken() ?? "";
  const convexProductsRaw = useQuery(
    convexApi.products.listAllProducts,
    sessionToken ? { sessionToken } : "skip"
  );
  const convexCategoriesRaw = useQuery(
    convexApi.categories.listAllCategories,
    sessionToken ? { sessionToken } : "skip"
  );

  const product = useMemo<Product | null>(() => {
    const products = (convexProductsRaw ?? []) as ConvexProduct[];
    const categories = (convexCategoriesRaw ?? []) as ConvexCategory[];
    const match = products.find((p) => p._id === params.id);
    if (!match) return null;
    return {
      id: match._id,
      sku: match.sku,
      name: match.name,
      slug: match.slug,
      categoryId: match.categoryId,
      categorySlug:
        categories.find((c) => c._id === match.categoryId)?.slug ?? "",
      shortDescription: match.shortDescription,
      description: match.description,
      images: match.images,
      specifications: match.specifications,
      complianceBadges: match.complianceBadges,
      moq: match.moq,
      leadTime: match.leadTime,
      status: match.status,
      outOfStock: match.outOfStock,
      featured: match.featured,
      createdAt: new Date(match.createdAt).toISOString(),
      updatedAt: new Date(match.updatedAt).toISOString(),
    };
  }, [convexProductsRaw, convexCategoriesRaw, params.id]);

  if (
    sessionToken &&
    (convexProductsRaw === undefined || convexCategoriesRaw === undefined)
  ) {
    return (
      <div className="mx-auto max-w-md py-16 text-center text-sm text-muted-foreground">
        Loading product from Convex...
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-md py-16 text-center">
        <h2 className="text-lg font-semibold text-foreground">Product not found</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          It may have been deleted from the catalogue.
        </p>
        <Link href="/admin/products" className="mt-5 inline-block">
          <Button variant="outline">Back to Products</Button>
        </Link>
      </div>
    );
  }

  return <ProductEditorForm existingProduct={product} />;
}

export default function EditProductPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-6xl py-10" />}>
      <EditProductInner />
    </Suspense>
  );
}

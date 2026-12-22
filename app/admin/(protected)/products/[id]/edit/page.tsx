"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense } from "react";
import { ProductEditorForm } from "@/components/admin/product-editor-form";
import { Button } from "@/components/ui/button";
import { useEquipora } from "@/lib/store";

function EditProductInner() {
  const params = useParams<{ id: string }>();
  const { products } = useEquipora();
  const product = products.find((p) => p.id === params.id);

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

"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Check, CheckCircle2, Clock, Eye, Lock, Package, Plus } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useShortlist } from "@/lib/shortlist";
import { useEquipora } from "@/lib/store";
import type { Product } from "@/lib/types";

interface ProductCardProps {
  product: Product;
  categoryName?: string;
}

export function ProductCard({ product, categoryName }: ProductCardProps) {
  const router = useRouter();
  const [quickViewOpen, setQuickViewOpen] = useState(false);
  const { currentBuyer } = useEquipora();
  const { addItem, hasItem } = useShortlist();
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
    <>
      <article className="group card-calm flex h-full flex-col overflow-hidden">
        <div className="relative aspect-[4/3] overflow-hidden bg-muted/50">
          <Link href={`/products/${product.slug}`} className="block h-full w-full">
            <Image
              src={product.images[0] || "/images/sterile-storage-hero.jpg"}
              alt={product.name}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
              className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
            />
          </Link>

          {product.featured && (
            <Badge
              variant="secondary"
              className="absolute left-3 top-3 border border-border/60 bg-card/85 text-[11px] font-medium text-primary shadow-2xs backdrop-blur-sm"
            >
              Featured
            </Badge>
          )}

          {/* Soft interactive Quick View button on hover */}
          <button
            type="button"
            onClick={() => setQuickViewOpen(true)}
            className="absolute bottom-3 right-3 inline-flex translate-y-1.5 items-center gap-1.5 rounded-lg border border-border/70 bg-card/90 px-2.5 py-1.5 text-[11px] font-medium text-foreground opacity-0 shadow-sm backdrop-blur-sm transition-all duration-200 hover:border-primary/40 hover:text-primary focus-visible:translate-y-0 focus-visible:opacity-100 group-hover:translate-y-0 group-hover:opacity-100"
            aria-label={`Quick preview ${product.name}`}
          >
            <Eye className="size-3.5" />
            Quick view
          </button>
        </div>

        <div className="flex flex-1 flex-col p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium uppercase tracking-wider text-primary/90">
              {categoryName ?? product.categorySlug.replace(/-/g, " ")}
            </span>
            <span className="font-mono text-[11px] text-muted-foreground">
              {product.sku}
            </span>
          </div>

          <Link href={`/products/${product.slug}`} className="mt-2 block">
            <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-foreground transition-colors group-hover:text-primary">
              {product.name}
            </h3>
          </Link>

          <p className="mt-1.5 line-clamp-2 flex-1 text-xs leading-relaxed text-muted-foreground">
            {product.shortDescription}
          </p>

          <div className="mt-4 flex items-center justify-between gap-2 border-t border-border/60 pt-3">
            <button
              type="button"
              onClick={handleQuoteClick}
              className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-medium transition-all ${
                shortlisted && currentBuyer
                  ? "border-primary/40 bg-secondary text-primary"
                  : "border-border/80 bg-background text-foreground hover:border-primary/40 hover:text-primary"
              }`}
            >
              {!currentBuyer ? (
                <>
                  <Lock className="size-3" />
                  Sign in to quote
                </>
              ) : shortlisted ? (
                <>
                  <Check className="size-3" />
                  In Quote
                </>
              ) : (
                <>
                  <Plus className="size-3" />
                  Add to Quote
                </>
              )}
            </button>
            <Link
              href={`/products/${product.slug}`}
              className="inline-flex items-center gap-1 text-xs font-medium text-primary transition-colors hover:text-primary/80"
            >
              Details
              <ArrowRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>
      </article>

      {/* Interactive Quick View Modal */}
      <Dialog open={quickViewOpen} onOpenChange={setQuickViewOpen}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <div className="flex flex-wrap items-center gap-2 pr-6">
              <Badge variant="secondary" className="text-primary">
                {categoryName ?? product.categorySlug.replace(/-/g, " ")}
              </Badge>
              <span className="font-mono text-xs text-muted-foreground">
                {product.sku}
              </span>
            </div>
            <DialogTitle className="mt-1 leading-snug">
              {product.name}
            </DialogTitle>
            <DialogDescription>{product.shortDescription}</DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="relative aspect-[4/3] overflow-hidden rounded-lg border border-border/80 bg-muted/40">
              <Image
                src={product.images[0] || "/images/sterile-storage-hero.jpg"}
                alt={product.name}
                fill
                sizes="260px"
                className="object-cover"
              />
            </div>
            <div className="flex flex-col justify-between space-y-3 text-xs">
              <div className="space-y-2">
                <div className="flex items-center gap-2 rounded-lg border border-border/70 bg-muted/40 px-3 py-2">
                  <Package className="size-3.5 text-primary" />
                  <span className="text-muted-foreground">MOQ:</span>
                  <span className="font-mono font-medium text-foreground">
                    {product.moq}
                  </span>
                </div>
                <div className="flex items-center gap-2 rounded-lg border border-border/70 bg-muted/40 px-3 py-2">
                  <Clock className="size-3.5 text-primary" />
                  <span className="text-muted-foreground">Lead time:</span>
                  <span className="font-mono font-medium text-foreground">
                    {product.leadTime}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {product.complianceBadges.slice(0, 4).map((badge) => (
                  <span
                    key={badge}
                    className="inline-flex items-center gap-1 rounded-md border border-border/70 bg-background px-2 py-0.5 text-[11px] font-medium text-foreground"
                  >
                    <CheckCircle2 className="size-3 text-primary" />
                    {badge}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {product.specifications.length > 0 && (
            <div className="overflow-hidden rounded-lg border border-border/70">
              <table className="w-full text-left text-xs">
                <tbody className="divide-y divide-border/60">
                  {product.specifications.slice(0, 3).map((spec) => (
                    <tr key={spec.label}>
                      <th className="w-2/5 bg-muted/35 px-3 py-2 font-medium text-muted-foreground">
                        {spec.label}
                      </th>
                      <td className="px-3 py-2 font-mono text-foreground">
                        {spec.value}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setQuickViewOpen(false)}>
              Close
            </Button>
            <Link
              href={`/contact?product=${encodeURIComponent(product.name)}&category=${encodeURIComponent(product.categorySlug)}`}
              onClick={() => setQuickViewOpen(false)}
            >
              <Button variant="secondary">Request Enquiry</Button>
            </Link>
            <Link
              href={`/products/${product.slug}`}
              onClick={() => setQuickViewOpen(false)}
            >
              <Button>
                Full Specifications
                <ArrowRight className="size-4" />
              </Button>
            </Link>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

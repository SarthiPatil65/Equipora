"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { ConfirmDeleteDialog } from "@/components/shared/confirm-delete-dialog";
import { ProductStatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useEquipora } from "@/lib/store";
import type { Product } from "@/lib/types";

const PAGE_SIZE = 6;

export default function AdminProductsPage() {
  const {
    products,
    categories,
    toggleProductStatus,
    deleteProduct,
  } = useEquipora();

  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "published" | "draft">("all");
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);

  const categoryNameById = useMemo(
    () => new Map(categories.map((c) => [c.id, c.name])),
    [categories]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== "all" && p.categoryId !== categoryFilter) {
        return false;
      }
      if (statusFilter !== "all" && p.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q)
      );
    });
  }, [products, query, categoryFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleToggleStatus = (product: Product) => {
    toggleProductStatus(product.id);
    const next = product.status === "published" ? "Draft" : "Published";
    toast.success(`${product.sku} moved to ${next}`);
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    deleteProduct(deleteTarget.id);
    toast.success(`Deleted ${deleteTarget.name}`);
    setDeleteTarget(null);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-foreground">
            Products Management
          </h2>
          <p className="text-sm text-muted-foreground">
            Add, edit, publish, and maintain technical specifications for your catalogue.
          </p>
        </div>
        <Link href="/admin/products/new">
          <Button className="h-9">
            <Plus className="size-4" />
            Add Product
          </Button>
        </Link>
      </div>

      {/* Filters toolbar */}
      <Card className="border border-border p-4 shadow-xs ring-0">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1 md:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, SKU, slug..."
              className="h-9 pl-9 text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by category"
              className="h-9 rounded-lg border border-border bg-background px-3 text-xs font-medium text-foreground outline-none focus:border-ring"
            >
              <option value="all">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as typeof statusFilter);
                setPage(1);
              }}
              aria-label="Filter by status"
              className="h-9 rounded-lg border border-border bg-background px-3 text-xs font-medium text-foreground outline-none focus:border-ring"
            >
              <option value="all">All Statuses</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Product Blocks Grid */}
      {pageItems.length === 0 ? (
        <Card className="border border-dashed border-border p-14 text-center shadow-xs ring-0">
          <p className="text-sm font-medium text-foreground">
            No products match your current filters.
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Try clearing your search or selecting another category.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {pageItems.map((product) => (
            <article
              key={product.id}
              className="card-calm group flex flex-col overflow-hidden"
            >
              <div className="relative aspect-[16/10] overflow-hidden bg-muted/50">
                <Image
                  src={product.images[0] || "/images/sterile-storage-hero.jpg"}
                  alt={product.name}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <div className="absolute left-3 top-3 flex items-center gap-1.5">
                  <ProductStatusBadge status={product.status} />
                  {product.featured && (
                    <Badge
                      variant="secondary"
                      className="border border-border/70 bg-card/90 text-[10px] text-primary backdrop-blur-xs"
                    >
                      Featured
                    </Badge>
                  )}
                </div>
              </div>

              <div className="flex flex-1 flex-col p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium uppercase tracking-wider text-primary">
                    {categoryNameById.get(product.categoryId) ?? "General"}
                  </span>
                  <span className="font-mono text-[11px] text-muted-foreground">
                    {product.sku}
                  </span>
                </div>

                <h3 className="mt-2 line-clamp-2 text-sm font-semibold leading-snug text-foreground">
                  {product.name}
                </h3>

                <p className="mt-1 line-clamp-2 flex-1 text-xs leading-relaxed text-muted-foreground">
                  {product.shortDescription}
                </p>

                <div className="mt-3 flex items-center justify-between rounded-lg bg-muted/40 px-3 py-2 text-[11px]">
                  <span className="text-muted-foreground">
                    Specs:{" "}
                    <span className="font-mono font-medium text-foreground">
                      {product.specifications.length}
                    </span>
                  </span>
                  <span className="font-mono text-muted-foreground">
                    {product.moq}
                  </span>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-border/70 pt-3">
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={product.status === "published"}
                      onCheckedChange={() => handleToggleStatus(product)}
                      aria-label={`Toggle publish status for ${product.name}`}
                    />
                    <span className="text-[11px] text-muted-foreground">
                      {product.status === "published" ? "Live" : "Draft"}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Link
                      href={`/products/${product.slug}`}
                      target="_blank"
                      title="Preview public page"
                    >
                      <Button variant="ghost" size="icon-sm">
                        <ExternalLink className="size-3.5 text-muted-foreground" />
                      </Button>
                    </Link>
                    <Link
                      href={`/admin/products/${product.id}/edit`}
                      title="Edit product"
                    >
                      <Button variant="ghost" size="icon-sm">
                        <Pencil className="size-3.5 text-foreground" />
                      </Button>
                    </Link>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      title="Delete product"
                      onClick={() => setDeleteTarget(product)}
                      className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Pagination footer */}
      <Card className="flex flex-row items-center justify-between border border-border px-4 py-3 text-xs text-muted-foreground shadow-xs ring-0">
        <span>
          Showing{" "}
          <span className="font-mono text-foreground">{pageItems.length}</span> of{" "}
          <span className="font-mono text-foreground">{filtered.length}</span>{" "}
          products
        </span>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            <ChevronLeft className="size-3.5" />
            Prev
          </Button>
          <span className="font-mono">
            {safePage}/{totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            Next
            <ChevronRight className="size-3.5" />
          </Button>
        </div>
      </Card>

      <ConfirmDeleteDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Delete product?"
        description={`This will permanently remove "${deleteTarget?.name ?? ""}" (${deleteTarget?.sku ?? ""}) from your catalogue.`}
        confirmLabel="Delete Product"
        onConfirm={confirmDelete}
      />
    </div>
  );
}

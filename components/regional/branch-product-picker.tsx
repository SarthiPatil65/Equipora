"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import {
  CheckCircle2,
  Lock,
  Package,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  convexApi,
  type ConvexInventoryItem,
  type ConvexProduct,
} from "@/lib/convex-api";

interface BranchProductPickerProps {
  sessionToken: string;
  regionId?: string;
  branchName: string;
}

export function BranchProductPicker({
  sessionToken,
  regionId,
  branchName,
}: BranchProductPickerProps) {
  const masterProductsRaw = useQuery(
    convexApi.products.listAllProducts,
    sessionToken ? { sessionToken, regionId } : "skip"
  );
  const categoriesRaw = useQuery(
    convexApi.categories.listAllCategories,
    sessionToken ? { sessionToken, regionId } : "skip"
  );
  const branchInventoryRaw = useQuery(
    convexApi.inventory.listBranchInventory,
    sessionToken && regionId ? { sessionToken, regionId } : "skip"
  );

  const upsertStock = useMutation(convexApi.inventory.upsertBranchStock);
  const removeBranchStock = useMutation(convexApi.inventory.removeBranchStock);

  const masterProducts = useMemo(
    () => (masterProductsRaw ?? []) as ConvexProduct[],
    [masterProductsRaw]
  );
  const categories = useMemo(() => categoriesRaw ?? [], [categoriesRaw]);
  const branchInventory = useMemo(
    () => (branchInventoryRaw ?? []) as ConvexInventoryItem[],
    [branchInventoryRaw]
  );

  const categoryNameById = useMemo(
    () => new Map(categories.map((c) => [c._id, c.name])),
    [categories]
  );

  const inventoryByProductId = useMemo(
    () => new Map(branchInventory.map((item) => [item.productId, item])),
    [branchInventory]
  );

  const [subTab, setSubTab] = useState<"in_branch" | "master">("in_branch");
  const [query, setQuery] = useState("");
  const [saving, setSaving] = useState(false);

  // Add / Edit modal
  const [targetProduct, setTargetProduct] = useState<ConvexProduct | null>(null);
  const [formQty, setFormQty] = useState("50");
  const [formThreshold, setFormThreshold] = useState("15");
  const [formBatch, setFormBatch] = useState("");
  const [formExpiry, setFormExpiry] = useState("");

  // Split Admin's master products into: added to this branch vs available to add
  const inBranchProducts = useMemo(
    () => masterProducts.filter((p) => inventoryByProductId.has(p._id)),
    [masterProducts, inventoryByProductId]
  );
  const availableFromAdmin = useMemo(
    () => masterProducts.filter((p) => !inventoryByProductId.has(p._id)),
    [masterProducts, inventoryByProductId]
  );

  const visibleList = useMemo(() => {
    const source = subTab === "in_branch" ? inBranchProducts : availableFromAdmin;
    const q = query.trim().toLowerCase();
    if (!q) return source;
    return source.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        (categoryNameById.get(p.categoryId) ?? "").toLowerCase().includes(q)
    );
  }, [subTab, inBranchProducts, availableFromAdmin, query, categoryNameById]);

  const openModal = (prod: ConvexProduct, existing?: ConvexInventoryItem) => {
    setTargetProduct(prod);
    setFormQty(existing ? String(existing.stockQty) : "50");
    setFormThreshold(existing ? String(existing.lowStockThreshold) : "15");
    setFormBatch(existing?.batchNumber ?? "");
    setFormExpiry(existing?.expiryDate ?? "");
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetProduct || !regionId) {
      toast.error("Branch context is required to add products.");
      return;
    }
    setSaving(true);
    try {
      await upsertStock({
        sessionToken,
        regionId,
        productId: targetProduct._id,
        stockQty: Math.max(0, Number(formQty) || 0),
        lowStockThreshold: Math.max(0, Number(formThreshold) || 0),
        batchNumber: formBatch.trim() || undefined,
        expiryDate: formExpiry.trim() || undefined,
        note: inventoryByProductId.has(targetProduct._id)
          ? "Branch stock updated"
          : `Added from Admin Master Catalogue to ${branchName}`,
      });
      toast.success(
        inventoryByProductId.has(targetProduct._id)
          ? `Updated "${targetProduct.name}" in ${branchName}`
          : `Added "${targetProduct.name}" to ${branchName}`
      );
      setTargetProduct(null);
      setSubTab("in_branch");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save product.");
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async (prod: ConvexProduct, inv: ConvexInventoryItem) => {
    setSaving(true);
    try {
      await removeBranchStock({ sessionToken, inventoryId: inv._id });
      toast.success(`Removed "${prod.name}" from ${branchName}`);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not remove from branch."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <Card className="border border-border bg-muted/20 p-3.5 shadow-xs ring-0">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Lock className="size-3.5 shrink-0 text-primary" />
            <span>
              Select products exclusively from{" "}
              <strong className="text-foreground">
                Super Admin&apos;s Master Catalogue
              </strong>{" "}
              ({masterProducts.length} total). Managers can only add or remove those
              approved products for <strong>{branchName}</strong>.
            </span>
          </div>
          <div className="relative w-full lg:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search master products..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="h-8 pl-8 text-xs"
            />
          </div>
        </div>
      </Card>

      {/* Sub-tabs: In My Branch vs Available from Admin */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSubTab("in_branch")}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
            subTab === "in_branch"
              ? "bg-primary text-primary-foreground shadow-xs"
              : "border border-border bg-card text-muted-foreground hover:text-foreground"
          }`}
        >
          <CheckCircle2 className="size-3.5" />
          In {branchName} ({inBranchProducts.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab("master")}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
            subTab === "master"
              ? "bg-primary text-primary-foreground shadow-xs"
              : "border border-border bg-card text-muted-foreground hover:text-foreground"
          }`}
        >
          <Plus className="size-3.5" />
          Available from Admin ({availableFromAdmin.length})
        </button>
      </div>

      {visibleList.length === 0 ? (
        <Card className="border border-dashed border-border bg-muted/20 p-10 text-center shadow-xs ring-0">
          <Package className="mx-auto size-8 text-muted-foreground" />
          <p className="mt-3 text-sm font-semibold text-foreground">
            {subTab === "in_branch"
              ? `No products added to ${branchName} yet`
              : masterProducts.length === 0
                ? "Super Admin hasn't added any master products yet"
                : `All Admin master products are already added to ${branchName}!`}
          </p>
          {subTab === "in_branch" && availableFromAdmin.length > 0 && (
            <Button
              size="sm"
              className="mt-4"
              onClick={() => setSubTab("master")}
            >
              <Plus className="size-3.5" />
              Browse {availableFromAdmin.length} Available Products
            </Button>
          )}
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {visibleList.map((prod) => {
            const inv = inventoryByProductId.get(prod._id);
            return (
              <Card
                key={prod._id}
                className="overflow-hidden border border-border shadow-xs ring-0 transition-colors hover:border-primary/40"
              >
                <div className="relative h-36 w-full bg-muted">
                  <Image
                    src={prod.images[0] || "/images/sterile-storage-hero.jpg"}
                    alt={prod.name}
                    fill
                    sizes="300px"
                    className="object-cover"
                  />
                  {inv && (
                    <div className="absolute left-2.5 top-2.5">
                      <Badge
                        variant={
                          inv.stockStatus === "in_stock"
                            ? "secondary"
                            : inv.stockStatus === "low_stock"
                              ? "outline"
                              : "destructive"
                        }
                        className={`text-[10px] ${
                          inv.stockStatus === "low_stock"
                            ? "border-amber-500/40 bg-amber-500/90 text-white"
                            : ""
                        }`}
                      >
                        {inv.stockStatus === "in_stock"
                          ? `In Stock · ${inv.stockQty}`
                          : inv.stockStatus === "low_stock"
                            ? `Low Stock · ${inv.stockQty}`
                            : "Out of Stock"}
                      </Badge>
                    </div>
                  )}
                </div>
                <CardContent className="flex flex-col justify-between p-4">
                  <div>
                    <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                      <span className="font-semibold uppercase text-primary">
                        {categoryNameById.get(prod.categoryId) ?? "General"}
                      </span>
                      <span className="font-mono">{prod.sku}</span>
                    </div>
                    <h4 className="mt-1.5 line-clamp-1 text-sm font-semibold text-foreground">
                      {prod.name}
                    </h4>
                    <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                      {prod.shortDescription}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center gap-2 border-t border-border pt-3">
                    {inv ? (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 flex-1 text-xs"
                          onClick={() => openModal(prod, inv)}
                        >
                          <Pencil className="size-3" />
                          Edit Stock
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={saving}
                          title={`Remove from ${branchName}`}
                          className="h-8 px-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                          onClick={() => handleRemove(prod, inv)}
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </>
                    ) : (
                      <Button
                        size="sm"
                        className="h-8 w-full text-xs"
                        onClick={() => openModal(prod)}
                      >
                        <Plus className="size-3.5" />
                        Add to {branchName}
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Add / Edit Branch Stock Modal */}
      <Dialog
        open={!!targetProduct}
        onOpenChange={(o) => !o && setTargetProduct(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {targetProduct && inventoryByProductId.has(targetProduct._id)
                ? `Update Stock — ${branchName}`
                : `Add to ${branchName}`}
            </DialogTitle>
            <DialogDescription>
              {targetProduct?.name} ({targetProduct?.sku})
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-3.5 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="bpQty">Branch Stock Qty *</Label>
                <Input
                  id="bpQty"
                  type="number"
                  min={0}
                  className="font-mono"
                  value={formQty}
                  onChange={(e) => setFormQty(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="bpThresh">Low-Stock Alert Below</Label>
                <Input
                  id="bpThresh"
                  type="number"
                  min={0}
                  className="font-mono"
                  value={formThreshold}
                  onChange={(e) => setFormThreshold(e.target.value)}
                  required
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="bpBatch">Batch No. (optional)</Label>
                <Input
                  id="bpBatch"
                  placeholder="B-2026-04A"
                  className="font-mono"
                  value={formBatch}
                  onChange={(e) => setFormBatch(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="bpExpiry">Expiry Date (optional)</Label>
                <Input
                  id="bpExpiry"
                  type="date"
                  value={formExpiry}
                  onChange={(e) => setFormExpiry(e.target.value)}
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setTargetProduct(null)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving
                  ? "Saving..."
                  : targetProduct && inventoryByProductId.has(targetProduct._id)
                    ? "Save Stock"
                    : `Add to ${branchName}`}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

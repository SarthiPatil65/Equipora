"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import {
  AlertTriangle,
  ArrowLeftRight,
  CalendarClock,
  History,
  MapPin,
  Package,
  Pencil,
  Plus,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { convexApi, type ConvexInventoryItem } from "@/lib/convex-api";

interface ProductOption {
  _id: string;
  name: string;
  sku: string;
}

interface InventoryPanelProps {
  sessionToken: string;
  isSuperAdmin: boolean;
  regionId?: string;
  branchLabel?: string;
}

export function InventoryPanel({
  sessionToken,
  isSuperAdmin,
  regionId,
  branchLabel,
}: InventoryPanelProps) {
  const [selectedRegion, setSelectedRegion] = useState<string>(regionId ?? "__all__");
  const activeRegionFilter = isSuperAdmin
    ? selectedRegion === "__all__"
      ? undefined
      : selectedRegion
    : regionId;

  const inventoryRows = useQuery(
    convexApi.inventory.listBranchInventory,
    sessionToken
      ? { sessionToken, regionId: activeRegionFilter }
      : "skip"
  );
  const movementRows = useQuery(
    convexApi.inventory.listStockMovements,
    sessionToken
      ? { sessionToken, regionId: activeRegionFilter, limit: 25 }
      : "skip"
  );
  const productsRaw = useQuery(
    convexApi.products.listAllProducts,
    sessionToken ? { sessionToken, regionId: activeRegionFilter } : "skip"
  );
  const regions = useQuery(convexApi.auth.listPublicActiveRegions, {});

  const upsertStock = useMutation(convexApi.inventory.upsertBranchStock);
  const transferStock = useMutation(convexApi.inventory.transferStock);

  const items = useMemo(() => inventoryRows ?? [], [inventoryRows]);
  const movements = useMemo(() => movementRows ?? [], [movementRows]);
  const productOptions = useMemo(
    () => (productsRaw ?? []) as ProductOption[],
    [productsRaw]
  );

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "low_stock" | "out_of_stock" | "expiring"
  >("all");
  const [saving, setSaving] = useState(false);

  // Add / Update Stock modal state
  const [stockModalOpen, setStockModalOpen] = useState(false);
  const [formRegionId, setFormRegionId] = useState<string>(regionId ?? "");
  const [formProductId, setFormProductId] = useState<string>("");
  const [formQty, setFormQty] = useState<string>("50");
  const [formThreshold, setFormThreshold] = useState<string>("15");
  const [formBatch, setFormBatch] = useState<string>("");
  const [formExpiry, setFormExpiry] = useState<string>("");
  const [formNote, setFormNote] = useState<string>("");

  // Transfer modal state (Super Admin only)
  const [transferOpen, setTransferOpen] = useState(false);
  const [trFrom, setTrFrom] = useState("");
  const [trTo, setTrTo] = useState("");
  const [trProduct, setTrProduct] = useState("");
  const [trQty, setTrQty] = useState("10");
  const [trNote, setTrNote] = useState("");

  const kpis = useMemo(() => {
    let totalUnits = 0;
    let lowCount = 0;
    let outCount = 0;
    let expiringCount = 0;
    for (const r of items) {
      totalUnits += r.stockQty;
      if (r.stockStatus === "low_stock") lowCount += 1;
      if (r.stockStatus === "out_of_stock") outCount += 1;
      if (r.expiryStatus === "expiring_soon" || r.expiryStatus === "expired") {
        expiringCount += 1;
      }
    }
    return {
      skus: items.length,
      totalUnits,
      lowCount,
      outCount,
      expiringCount,
    };
  }, [items]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((r) => {
      if (statusFilter === "low_stock" && r.stockStatus !== "low_stock") {
        return false;
      }
      if (statusFilter === "out_of_stock" && r.stockStatus !== "out_of_stock") {
        return false;
      }
      if (
        statusFilter === "expiring" &&
        r.expiryStatus !== "expiring_soon" &&
        r.expiryStatus !== "expired"
      ) {
        return false;
      }
      if (!q) return true;
      return (
        r.productName.toLowerCase().includes(q) ||
        r.productSku.toLowerCase().includes(q) ||
        r.regionName.toLowerCase().includes(q) ||
        (r.batchNumber ?? "").toLowerCase().includes(q)
      );
    });
  }, [items, query, statusFilter]);

  const openAdd = () => {
    setFormRegionId(regionId ?? (regions?.[0]?._id ?? ""));
    setFormProductId("");
    setFormQty("50");
    setFormThreshold("15");
    setFormBatch("");
    setFormExpiry("");
    setFormNote("");
    setStockModalOpen(true);
  };

  const openEdit = (row: ConvexInventoryItem) => {
    setFormRegionId(row.regionId);
    setFormProductId(row.productId);
    setFormQty(String(row.stockQty));
    setFormThreshold(String(row.lowStockThreshold));
    setFormBatch(row.batchNumber ?? "");
    setFormExpiry(row.expiryDate ?? "");
    setFormNote("");
    setStockModalOpen(true);
  };

  const handleSaveStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formProductId) {
      toast.error("Please select a product.");
      return;
    }
    const targetRegion = isSuperAdmin ? formRegionId : regionId;
    if (!targetRegion) {
      toast.error("Please select a branch.");
      return;
    }
    setSaving(true);
    try {
      await upsertStock({
        sessionToken,
        regionId: targetRegion,
        productId: formProductId,
        stockQty: Number(formQty) || 0,
        lowStockThreshold: Number(formThreshold) || 0,
        batchNumber: formBatch.trim() || undefined,
        expiryDate: formExpiry.trim() || undefined,
        note: formNote.trim() || undefined,
      });
      toast.success("Branch inventory updated");
      setStockModalOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save stock.");
    } finally {
      setSaving(false);
    }
  };

  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trFrom || !trTo || !trProduct) {
      toast.error("Select source branch, destination branch, and product.");
      return;
    }
    setSaving(true);
    try {
      await transferStock({
        sessionToken,
        fromRegionId: trFrom,
        toRegionId: trTo,
        productId: trProduct,
        quantity: Number(trQty) || 0,
        note: trNote.trim() || undefined,
      });
      toast.success("Stock transferred between branches");
      setTransferOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Transfer failed.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header actions */}
      <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h3 className="text-base font-semibold text-foreground">
            {branchLabel ? `${branchLabel} — Inventory & Batches` : "Branch Inventory & Batch Tracking"}
          </h3>
          <p className="text-xs text-muted-foreground">
            Live branch stock levels, low-stock alerts, 90-day FEFO expiry tracking,
            and stock movement log.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {isSuperAdmin && (regions?.length ?? 0) >= 2 && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setTrFrom(regions?.[0]?._id ?? "");
                setTrTo(regions?.[1]?._id ?? "");
                setTrProduct(productOptions[0]?._id ?? "");
                setTrQty("10");
                setTrNote("");
                setTransferOpen(true);
              }}
            >
              <ArrowLeftRight className="size-3.5" />
              Transfer Stock
            </Button>
          )}
          <Button size="sm" onClick={openAdd}>
            <Plus className="size-3.5" />
            Update / Add Stock
          </Button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card className="border border-border p-4 shadow-xs ring-0">
          <p className="text-[11px] font-medium text-muted-foreground">
            Tracked SKUs
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold text-foreground">
            {kpis.skus}
          </p>
        </Card>
        <Card className="border border-border p-4 shadow-xs ring-0">
          <p className="text-[11px] font-medium text-muted-foreground">
            Total Stock Units
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold text-primary">
            {kpis.totalUnits.toLocaleString("en-IN")}
          </p>
        </Card>
        <Card className="border border-border p-4 shadow-xs ring-0">
          <p className="text-[11px] font-medium text-muted-foreground">
            Low / Out of Stock
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold text-amber-600 dark:text-amber-400">
            {kpis.lowCount} / {kpis.outCount}
          </p>
        </Card>
        <Card className="border border-border p-4 shadow-xs ring-0">
          <p className="text-[11px] font-medium text-muted-foreground">
            Expiring ≤ 90 Days
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold text-destructive">
            {kpis.expiringCount}
          </p>
        </Card>
      </div>

      {/* Filter Bar */}
      <Card className="border border-border p-3.5 shadow-xs ring-0">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ["all", `All (${items.length})`],
                ["low_stock", `Low Stock (${kpis.lowCount})`],
                ["out_of_stock", `Out of Stock (${kpis.outCount})`],
                ["expiring", `Expiring (${kpis.expiringCount})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setStatusFilter(key)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  statusFilter === key
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            {isSuperAdmin && (regions?.length ?? 0) > 0 && (
              <select
                aria-label="Filter inventory by branch"
                value={selectedRegion}
                onChange={(e) => setSelectedRegion(e.target.value)}
                className="h-8 rounded-md border border-input bg-background px-2.5 text-xs text-foreground"
              >
                <option value="__all__">All Branches</option>
                {(regions ?? []).map((r) => (
                  <option key={r._id} value={r._id}>
                    {r.name}
                  </option>
                ))}
              </select>
            )}
            <div className="relative w-full sm:w-56">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search SKU, product, batch..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="h-8 pl-8 text-xs"
              />
            </div>
          </div>
        </div>
      </Card>

      {/* Inventory Cards */}
      {filtered.length === 0 ? (
        <Card className="border border-dashed border-border bg-muted/20 p-10 text-center shadow-xs ring-0">
          <Package className="mx-auto size-8 text-muted-foreground" />
          <p className="mt-3 text-sm font-semibold text-foreground">
            {items.length === 0
              ? "No branch stock records yet"
              : "No inventory matches your filters"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Click <strong>Update / Add Stock</strong> to record quantities, low-stock
            thresholds, batch numbers, and expiry dates.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((row) => (
            <Card
              key={row._id}
              className={`border shadow-xs ring-0 ${
                row.stockStatus === "out_of_stock"
                  ? "border-destructive/40"
                  : row.stockStatus === "low_stock"
                    ? "border-amber-500/40"
                    : "border-border"
              }`}
            >
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-mono text-[10px] text-muted-foreground">
                      {row.productSku}
                    </p>
                    <h4 className="truncate text-sm font-semibold text-foreground">
                      {row.productName}
                    </h4>
                  </div>
                  <Badge
                    variant={
                      row.stockStatus === "in_stock"
                        ? "secondary"
                        : row.stockStatus === "low_stock"
                          ? "outline"
                          : "destructive"
                    }
                    className={`shrink-0 text-[10px] ${
                      row.stockStatus === "low_stock"
                        ? "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400"
                        : ""
                    }`}
                  >
                    {row.stockStatus === "in_stock"
                      ? "In Stock"
                      : row.stockStatus === "low_stock"
                        ? "Low Stock"
                        : "Out of Stock"}
                  </Badge>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <Badge variant="outline" className="gap-1 text-[10px]">
                    <MapPin className="size-2.5 text-primary" />
                    {row.regionName}
                  </Badge>
                  {row.batchNumber && (
                    <Badge variant="secondary" className="font-mono text-[10px]">
                      Batch: {row.batchNumber}
                    </Badge>
                  )}
                  {(row.expiryStatus === "expiring_soon" ||
                    row.expiryStatus === "expired") && (
                    <Badge
                      variant="destructive"
                      className="gap-1 text-[10px]"
                    >
                      <AlertTriangle className="size-2.5" />
                      {row.expiryStatus === "expired"
                        ? "Expired"
                        : "Expiring Soon"}
                    </Badge>
                  )}
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 rounded-lg border border-border bg-muted/30 p-2.5 text-xs">
                  <div>
                    <p className="text-[10px] text-muted-foreground">Available Qty</p>
                    <p className="font-mono text-base font-semibold text-foreground">
                      {row.stockQty.toLocaleString("en-IN")}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-muted-foreground">Alert Below</p>
                    <p className="font-mono text-base font-semibold text-muted-foreground">
                      {row.lowStockThreshold}
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between text-[11px] text-muted-foreground">
                  <span className="inline-flex items-center gap-1 font-mono">
                    <CalendarClock className="size-3" />
                    {row.expiryDate ? `Exp: ${row.expiryDate}` : "No expiry set"}
                  </span>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 px-2 text-[11px]"
                    onClick={() => openEdit(row)}
                  >
                    <Pencil className="size-3" />
                    Edit
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Stock Movement Log */}
      <Card className="border border-border shadow-xs ring-0">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm">
            <History className="size-4 text-primary" />
            Recent Stock Movements
          </CardTitle>
        </CardHeader>
        <CardContent>
          {movements.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No stock movements logged yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border text-[11px] text-muted-foreground">
                  <tr>
                    <th className="py-2 pr-3 font-medium">Product</th>
                    <th className="py-2 pr-3 font-medium">Branch</th>
                    <th className="py-2 pr-3 font-medium">Type</th>
                    <th className="py-2 pr-3 text-right font-medium">Change</th>
                    <th className="py-2 pr-3 text-right font-medium">Balance</th>
                    <th className="py-2 font-medium">Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {movements.map((m) => (
                    <tr key={m._id}>
                      <td className="py-2 pr-3 font-medium text-foreground">
                        {m.productName}
                      </td>
                      <td className="py-2 pr-3 text-muted-foreground">
                        {m.regionName}
                      </td>
                      <td className="py-2 pr-3">
                        <Badge variant="outline" className="text-[10px] capitalize">
                          {m.type.replace("_", " ")}
                        </Badge>
                      </td>
                      <td
                        className={`py-2 pr-3 text-right font-mono font-medium ${
                          m.quantityDelta > 0
                            ? "text-emerald-700 dark:text-emerald-400"
                            : m.quantityDelta < 0
                              ? "text-destructive"
                              : "text-muted-foreground"
                        }`}
                      >
                        {m.quantityDelta > 0 ? `+${m.quantityDelta}` : m.quantityDelta}
                      </td>
                      <td className="py-2 pr-3 text-right font-mono text-foreground">
                        {m.balanceAfter}
                      </td>
                      <td className="py-2 text-muted-foreground">
                        {m.note ?? "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Update / Add Stock Modal */}
      <Dialog open={stockModalOpen} onOpenChange={setStockModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Update Branch Stock</DialogTitle>
            <DialogDescription>
              Set available quantity, low-stock alert threshold, batch number, and
              expiry date. Every change is recorded in the movement log.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveStock} className="space-y-3.5 text-xs">
            {isSuperAdmin && (
              <div className="space-y-1.5">
                <Label htmlFor="invRegion">Branch *</Label>
                <select
                  id="invRegion"
                  value={formRegionId}
                  onChange={(e) => setFormRegionId(e.target.value)}
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-xs text-foreground"
                  required
                >
                  <option value="">Select branch...</option>
                  {(regions ?? []).map((r) => (
                    <option key={r._id} value={r._id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="invProduct">
                1. Select Admin Master Product *
              </Label>
              <select
                id="invProduct"
                value={formProductId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setFormProductId(nextId);
                  const existing = items.find(
                    (it) =>
                      it.productId === nextId &&
                      it.regionId === (isSuperAdmin ? formRegionId : regionId)
                  );
                  if (existing) {
                    setFormQty(String(existing.stockQty));
                    setFormThreshold(String(existing.lowStockThreshold));
                    setFormBatch(existing.batchNumber ?? "");
                    setFormExpiry(existing.expiryDate ?? "");
                  } else {
                    setFormQty("50");
                    setFormThreshold("15");
                    setFormBatch("");
                    setFormExpiry("");
                  }
                }}
                disabled={productOptions.length === 0}
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-xs text-foreground disabled:cursor-not-allowed disabled:opacity-70"
                required
              >
                <option value="">
                  {productOptions.length === 0
                    ? "No Admin master products added yet"
                    : "Choose a product from Admin catalogue..."}
                </option>
                {productOptions.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name} ({p.sku})
                  </option>
                ))}
              </select>
              {productOptions.length === 0 && (
                <p className="text-[11px] text-amber-700 dark:text-amber-400">
                  Ask your Super Admin to add master products in{" "}
                  <strong>Admin → Products</strong> first.
                </p>
              )}
            </div>

            {formProductId ? (
              <div className="space-y-3.5 rounded-lg border border-border bg-muted/25 p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-primary">
                  2. Branch Stock, Batch &amp; Expiry Details
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="invQty">Stock Qty *</Label>
                    <Input
                      id="invQty"
                      type="number"
                      min={0}
                      className="font-mono"
                      value={formQty}
                      onChange={(e) => setFormQty(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="invThresh">Low-Stock Alert Below</Label>
                    <Input
                      id="invThresh"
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
                    <Label htmlFor="invBatch">Batch No. (FEFO)</Label>
                    <Input
                      id="invBatch"
                      placeholder="e.g., B-2026-04A"
                      className="font-mono"
                      value={formBatch}
                      onChange={(e) => setFormBatch(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="invExpiry">Expiry Date</Label>
                    <Input
                      id="invExpiry"
                      type="date"
                      value={formExpiry}
                      onChange={(e) => setFormExpiry(e.target.value)}
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="invNote">Reason / Note</Label>
                  <Input
                    id="invNote"
                    placeholder="e.g., Received shipment, physical audit..."
                    value={formNote}
                    onChange={(e) => setFormNote(e.target.value)}
                  />
                </div>
              </div>
            ) : (
              productOptions.length > 0 && (
                <p className="rounded-lg border border-dashed border-border bg-muted/20 px-3 py-4 text-center text-[11px] text-muted-foreground">
                  Select an Admin master product above to enter stock quantity,
                  batch number, and expiry date.
                </p>
              )
            )}
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setStockModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving || !formProductId}>
                {saving ? "Saving..." : "Save Stock"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Inter-Branch Transfer Modal (Super Admin only) */}
      <Dialog open={transferOpen} onOpenChange={setTransferOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Transfer Stock Between Branches</DialogTitle>
            <DialogDescription>
              Atomically deducts stock from the source branch and adds it to the
              destination branch.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleTransfer} className="space-y-3.5 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="trFrom">From Branch *</Label>
                <select
                  id="trFrom"
                  value={trFrom}
                  onChange={(e) => setTrFrom(e.target.value)}
                  className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs text-foreground"
                  required
                >
                  {(regions ?? []).map((r) => (
                    <option key={r._id} value={r._id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="trTo">To Branch *</Label>
                <select
                  id="trTo"
                  value={trTo}
                  onChange={(e) => setTrTo(e.target.value)}
                  className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs text-foreground"
                  required
                >
                  {(regions ?? []).map((r) => (
                    <option key={r._id} value={r._id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="trProd">Product *</Label>
              <select
                id="trProd"
                value={trProduct}
                onChange={(e) => setTrProduct(e.target.value)}
                className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs text-foreground"
                required
              >
                {productOptions.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name} ({p.sku})
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="trQty">Quantity to Transfer *</Label>
              <Input
                id="trQty"
                type="number"
                min={1}
                className="font-mono"
                value={trQty}
                onChange={(e) => setTrQty(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="trNote">Note</Label>
              <Input
                id="trNote"
                placeholder="e.g., Rebalancing Kolhapur urgent demand"
                value={trNote}
                onChange={(e) => setTrNote(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setTransferOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                <ArrowLeftRight className="size-3.5" />
                {saving ? "Transferring..." : "Transfer Stock"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

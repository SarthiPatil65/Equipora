"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import {
  Download,
  Lock,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  ProductStatusBadge,
  VisibilityBadge,
} from "@/components/shared/status-badge";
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
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  convexApi,
  type ConvexCatalogue,
  type ConvexCategory,
  type ConvexProduct,
} from "@/lib/convex-api";

function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function formatConvexError(err: unknown): string {
  const raw = err instanceof Error ? err.message : "";
  const match = raw.match(
    /ConvexError:\s*(.+?)(?:\s+at handler|\s+Called by client|$)/
  );
  if (match?.[1]) return match[1].trim();
  return raw || "Operation failed. Please try again.";
}

interface BranchTabProps {
  sessionToken: string;
  regionId?: string;
  branchName: string;
  isSuperAdmin: boolean;
}

export function BranchProductsTab({
  sessionToken,
  regionId,
  branchName,
  isSuperAdmin,
}: BranchTabProps) {
  const products = useQuery(
    convexApi.products.listAllProducts,
    sessionToken ? { sessionToken, regionId } : "skip"
  );
  const categories = useQuery(
    convexApi.categories.listAllCategories,
    sessionToken ? { sessionToken, regionId } : "skip"
  );

  const createProduct = useMutation(convexApi.products.createProduct);
  const updateProduct = useMutation(convexApi.products.updateProduct);
  const deleteProduct = useMutation(convexApi.products.deleteProduct);
  const setStockStatus = useMutation(convexApi.products.setProductStockStatus);

  const [query, setQuery] = useState("");
  const [scopeFilter, setScopeFilter] = useState<"all" | "branch" | "global">(
    "all"
  );
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ConvexProduct | null>(null);
  const [saving, setSaving] = useState(false);

  const [sku, setSku] = useState("");
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("/images/sterile-storage-hero.jpg");
  const [moq, setMoq] = useState("10 units");
  const [leadTime, setLeadTime] = useState("5–7 business days");
  const [status, setStatus] = useState<"published" | "draft">("published");

  const list = products ?? [];
  const catList = categories ?? [];
  const categoryNameById = useMemo(
    () => new Map(catList.map((c) => [c._id, c.name])),
    [catList]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return list.filter((p) => {
      if (scopeFilter === "branch" && !p.regionId) return false;
      if (scopeFilter === "global" && p.regionId) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.shortDescription.toLowerCase().includes(q)
      );
    });
  }, [list, query, scopeFilter]);

  const canManage = (p: ConvexProduct) =>
    isSuperAdmin || (Boolean(p.regionId) && p.regionId === regionId);

  const openCreate = () => {
    setEditing(null);
    setSku("");
    setName("");
    setCategoryId(catList[0]?._id ?? "");
    setShortDescription("");
    setDescription("");
    setImageUrl("/images/sterile-storage-hero.jpg");
    setMoq("10 units");
    setLeadTime("5–7 business days");
    setStatus("published");
    setDialogOpen(true);
  };

  const openEdit = (p: ConvexProduct) => {
    setEditing(p);
    setSku(p.sku);
    setName(p.name);
    setCategoryId(p.categoryId);
    setShortDescription(p.shortDescription);
    setDescription(p.description);
    setImageUrl(p.images[0] || "/images/sterile-storage-hero.jpg");
    setMoq(p.moq);
    setLeadTime(p.leadTime);
    setStatus(p.status);
    setDialogOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionToken || !name.trim() || !sku.trim() || !categoryId) {
      toast.error("Name, SKU, and category are required.");
      return;
    }
    setSaving(true);
    try {
      const slug = editing?.slug || `${slugify(name)}-${slugify(sku)}`;
      if (editing) {
        await updateProduct({
          sessionToken,
          productId: editing._id,
          sku: sku.trim(),
          name: name.trim(),
          slug,
          categoryId,
          shortDescription: shortDescription.trim() || name.trim(),
          description: description.trim() || shortDescription.trim() || name.trim(),
          images: [imageUrl.trim() || "/images/sterile-storage-hero.jpg"],
          specifications: editing.specifications,
          complianceBadges: editing.complianceBadges,
          moq: moq.trim() || "1 unit",
          leadTime: leadTime.trim() || "5–7 business days",
          status,
          featured: editing.featured,
        });
        toast.success(`Updated "${name.trim()}" (${branchName})`);
      } else {
        await createProduct({
          sessionToken,
          sku: sku.trim(),
          name: name.trim(),
          slug,
          categoryId,
          shortDescription: shortDescription.trim() || name.trim(),
          description: description.trim() || shortDescription.trim() || name.trim(),
          images: [imageUrl.trim() || "/images/sterile-storage-hero.jpg"],
          specifications: [],
          complianceBadges: [],
          moq: moq.trim() || "1 unit",
          leadTime: leadTime.trim() || "5–7 business days",
          status,
          featured: false,
          regionId,
        });
        toast.success(
          `Added "${name.trim()}" strictly for ${branchName} branch`
        );
      }
      setDialogOpen(false);
    } catch (err) {
      toast.error(formatConvexError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (p: ConvexProduct) => {
    if (!confirm(`Delete "${p.name}" from ${branchName}?`)) return;
    try {
      await deleteProduct({ sessionToken, productId: p._id });
      toast.success(`Deleted "${p.name}"`);
    } catch (err) {
      toast.error(formatConvexError(err));
    }
  };

  return (
    <div className="space-y-4">
      <Card className="border border-border bg-muted/20 p-3.5 shadow-xs ring-0">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Lock className="size-3.5 text-primary" />
            <span>
              Items you add belong strictly to{" "}
              <strong className="text-foreground">{branchName}</strong>. Edits or
              deletions never affect other districts. Global items are read-only.
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter scope"
              value={scopeFilter}
              onChange={(e) =>
                setScopeFilter(e.target.value as "all" | "branch" | "global")
              }
              className="h-8 rounded-md border border-input bg-background px-2.5 text-xs text-foreground"
            >
              <option value="all">All ({list.length})</option>
              <option value="branch">
                {branchName} ({list.filter((p) => Boolean(p.regionId)).length})
              </option>
              <option value="global">
                Global ({list.filter((p) => !p.regionId).length})
              </option>
            </select>
            <div className="relative w-48">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search product / SKU..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="h-8 pl-8 text-xs"
              />
            </div>
            <Button
              size="sm"
              className="h-8 text-xs"
              onClick={openCreate}
              disabled={catList.length === 0}
            >
              <Plus className="size-3.5" />
              Add {branchName} Product
            </Button>
          </div>
        </div>
      </Card>

      {products === undefined ? (
        <p className="text-xs text-muted-foreground">Loading products...</p>
      ) : filtered.length === 0 ? (
        <Card className="border border-dashed border-border p-8 text-center shadow-xs ring-0">
          <p className="text-sm font-medium text-foreground">No products found</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {catList.length === 0
              ? "Add a category first before creating products for this branch."
              : `Click "Add ${branchName} Product" to create a branch-scoped product.`}
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((prod) => {
            const editable = canManage(prod);
            return (
              <Card
                key={prod._id}
                className={`overflow-hidden border shadow-xs ring-0 transition-opacity ${
                  prod.outOfStock
                    ? "border-amber-500/40 opacity-80"
                    : "border-border"
                }`}
              >
                <div className="relative h-36 w-full bg-muted">
                  <Image
                    src={prod.images[0] || "/images/sterile-storage-hero.jpg"}
                    alt={prod.name}
                    fill
                    sizes="300px"
                    className={`object-cover ${prod.outOfStock ? "grayscale" : ""}`}
                  />
                  <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1.5">
                    <ProductStatusBadge status={prod.status} />
                    <Badge
                      variant={prod.regionId ? "default" : "secondary"}
                      className="text-[10px]"
                    >
                      {prod.regionId ? `${branchName} Only` : "Global"}
                    </Badge>
                  </div>
                </div>
                <CardContent className="flex flex-col justify-between p-4">
                  <div>
                    <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                      <span className="font-semibold uppercase text-primary">
                        {categoryNameById.get(prod.categoryId) ?? "General"}
                      </span>
                      <span className="font-mono">{prod.sku}</span>
                    </div>
                    <h3 className="mt-1.5 line-clamp-1 text-sm font-semibold text-foreground">
                      {prod.name}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                      {prod.shortDescription}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                    {editable ? (
                      <>
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={!prod.outOfStock}
                            onCheckedChange={async () => {
                              try {
                                await setStockStatus({
                                  sessionToken,
                                  productId: prod._id,
                                  outOfStock: !prod.outOfStock,
                                });
                                toast.success(
                                  prod.outOfStock
                                    ? `"${prod.name}" marked In Stock`
                                    : `"${prod.name}" marked Out of Stock`
                                );
                              } catch (err) {
                                toast.error(formatConvexError(err));
                              }
                            }}
                            aria-label={`Toggle stock for ${prod.name}`}
                          />
                          <span className="text-[11px] font-medium text-muted-foreground">
                            {prod.outOfStock ? "OOS" : "In Stock"}
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            className="size-7"
                            onClick={() => openEdit(prod)}
                            aria-label={`Edit ${prod.name}`}
                          >
                            <Pencil className="size-3.5" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="size-7 text-destructive hover:text-destructive"
                            onClick={() => handleDelete(prod)}
                            aria-label={`Delete ${prod.name}`}
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </div>
                      </>
                    ) : (
                      <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                        <Lock className="size-3" />
                        Global · Read-only
                      </span>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editing ? `Edit ${branchName} Product` : `Add ${branchName} Product`}
            </DialogTitle>
            <DialogDescription>
              Isolated strictly to <strong>{branchName}</strong>. Satara, Sangli,
              and other branches will not be affected.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="bp-name">Product Name</Label>
                <Input
                  id="bp-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="bp-sku">SKU</Label>
                <Input
                  id="bp-sku"
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  placeholder="KOL-GLV-01"
                  required
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="bp-cat">Category</Label>
                <select
                  id="bp-cat"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm"
                  required
                >
                  {catList.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name} {c.regionId ? `(${branchName})` : "(Global)"}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="bp-status">Status</Label>
                <select
                  id="bp-status"
                  value={status}
                  onChange={(e) =>
                    setStatus(e.target.value as "published" | "draft")
                  }
                  className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm"
                >
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                </select>
              </div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="bp-short">Short Description</Label>
              <Input
                id="bp-short"
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="bp-desc">Full Description</Label>
              <Textarea
                id="bp-desc"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="bp-moq">MOQ</Label>
                <Input
                  id="bp-moq"
                  value={moq}
                  onChange={(e) => setMoq(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="bp-lead">Lead Time</Label>
                <Input
                  id="bp-lead"
                  value={leadTime}
                  onChange={(e) => setLeadTime(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="bp-img">Image URL</Label>
              <Input
                id="bp-img"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : editing ? "Save Changes" : "Create Product"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function BranchCategoriesTab({
  sessionToken,
  regionId,
  branchName,
  isSuperAdmin,
}: BranchTabProps) {
  const categories = useQuery(
    convexApi.categories.listAllCategories,
    sessionToken ? { sessionToken, regionId } : "skip"
  );
  const products = useQuery(
    convexApi.products.listAllProducts,
    sessionToken ? { sessionToken, regionId } : "skip"
  );

  const createCategory = useMutation(convexApi.categories.createCategory);
  const updateCategory = useMutation(convexApi.categories.updateCategory);
  const toggleVisibility = useMutation(
    convexApi.categories.toggleCategoryVisibility
  );
  const deleteCategory = useMutation(convexApi.categories.deleteCategory);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ConvexCategory | null>(null);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [image, setImage] = useState("/images/sterile-storage-hero.jpg");
  const [displayOrder, setDisplayOrder] = useState("10");
  const [visible, setVisible] = useState(true);

  const list = categories ?? [];
  const prodList = products ?? [];

  const canManage = (c: ConvexCategory) =>
    isSuperAdmin || (Boolean(c.regionId) && c.regionId === regionId);

  const openCreate = () => {
    setEditing(null);
    setName("");
    setDescription("");
    setImage("/images/sterile-storage-hero.jpg");
    setDisplayOrder(String(list.length + 1));
    setVisible(true);
    setDialogOpen(true);
  };

  const openEdit = (c: ConvexCategory) => {
    setEditing(c);
    setName(c.name);
    setDescription(c.description);
    setImage(c.image);
    setDisplayOrder(String(c.displayOrder));
    setVisible(c.visible);
    setDialogOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      const slug = editing?.slug || slugify(name);
      if (editing) {
        await updateCategory({
          sessionToken,
          categoryId: editing._id,
          name: name.trim(),
          slug,
          description: description.trim() || name.trim(),
          image: image.trim() || "/images/sterile-storage-hero.jpg",
          visible,
          displayOrder: Number(displayOrder) || 1,
        });
        toast.success(`Updated category "${name.trim()}"`);
      } else {
        await createCategory({
          sessionToken,
          name: name.trim(),
          slug,
          description: description.trim() || name.trim(),
          image: image.trim() || "/images/sterile-storage-hero.jpg",
          icon: "ShieldCheck",
          visible,
          displayOrder: Number(displayOrder) || 1,
          regionId,
        });
        toast.success(
          `Added category "${name.trim()}" strictly for ${branchName}`
        );
      }
      setDialogOpen(false);
    } catch (err) {
      toast.error(formatConvexError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (c: ConvexCategory) => {
    if (!confirm(`Delete category "${c.name}" from ${branchName}?`)) return;
    try {
      await deleteCategory({ sessionToken, categoryId: c._id });
      toast.success(`Deleted "${c.name}"`);
    } catch (err) {
      toast.error(formatConvexError(err));
    }
  };

  return (
    <div className="space-y-4">
      <Card className="border border-border bg-muted/20 p-3.5 shadow-xs ring-0">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Lock className="size-3.5 text-primary" />
          <span>
            Categories are <strong className="text-foreground">read-only</strong>{" "}
            for branches. Only the Super Admin can add, edit, hide, or delete
            categories.
          </span>
        </div>
      </Card>

      {categories === undefined ? (
        <p className="text-xs text-muted-foreground">Loading categories...</p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((cat) => {
            const editable = canManage(cat);
            return (
              <Card key={cat._id} className="border border-border shadow-xs ring-0">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h3 className="text-sm font-semibold text-foreground">
                          {cat.name}
                        </h3>
                        <Badge
                          variant={cat.regionId ? "default" : "secondary"}
                          className="text-[10px]"
                        >
                          {cat.regionId ? `${branchName} Only` : "Global"}
                        </Badge>
                      </div>
                      <p className="font-mono text-[11px] text-muted-foreground">
                        /{cat.slug}
                      </p>
                    </div>
                    <VisibilityBadge visible={cat.visible} />
                  </div>
                  <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">
                    {cat.description}
                  </p>
                  <div className="mt-3 flex items-center justify-between border-t border-border pt-2.5">
                    <span className="text-[11px] text-muted-foreground">
                      {prodList.filter((p) => p.categoryId === cat._id).length}{" "}
                      products
                    </span>
                    {editable ? (
                      <div className="flex items-center gap-1">
                        <Switch
                          checked={cat.visible}
                          onCheckedChange={async () => {
                            try {
                              await toggleVisibility({
                                sessionToken,
                                categoryId: cat._id,
                              });
                            } catch (err) {
                              toast.error(formatConvexError(err));
                            }
                          }}
                          aria-label={`Toggle visibility for ${cat.name}`}
                        />
                        <Button
                          size="icon"
                          variant="ghost"
                          className="size-7"
                          onClick={() => openEdit(cat)}
                        >
                          <Pencil className="size-3.5" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="size-7 text-destructive hover:text-destructive"
                          onClick={() => handleDelete(cat)}
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    ) : (
                      <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
                        <Lock className="size-3" />
                        Read-only
                      </span>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editing ? `Edit ${branchName} Category` : `Add ${branchName} Category`}
            </DialogTitle>
            <DialogDescription>
              Scoped strictly to <strong>{branchName}</strong>.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="bc-name">Name</Label>
              <Input
                id="bc-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="bc-desc">Description</Label>
              <Textarea
                id="bc-desc"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="bc-order">Display Order</Label>
                <Input
                  id="bc-order"
                  type="number"
                  value={displayOrder}
                  onChange={(e) => setDisplayOrder(e.target.value)}
                />
              </div>
              <div className="flex items-end gap-2 pb-2">
                <Switch
                  checked={visible}
                  onCheckedChange={setVisible}
                  id="bc-vis"
                />
                <Label htmlFor="bc-vis">Visible</Label>
              </div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="bc-img">Image URL</Label>
              <Input
                id="bc-img"
                value={image}
                onChange={(e) => setImage(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : editing ? "Save Changes" : "Create Category"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function BranchCataloguesTab({
  sessionToken,
  regionId,
  branchName,
  isSuperAdmin,
}: BranchTabProps) {
  const catalogues = useQuery(
    convexApi.catalogues.listManageableCatalogues,
    sessionToken ? { sessionToken, regionId } : "skip"
  );
  const createCatalogue = useMutation(convexApi.catalogues.createCatalogue);
  const updateCatalogue = useMutation(convexApi.catalogues.updateCatalogue);
  const deleteCatalogue = useMutation(convexApi.catalogues.deleteCatalogue);
  const incrementDownload = useMutation(
    convexApi.catalogues.incrementCatalogueDownload
  );

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ConvexCatalogue | null>(null);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [categoryLabel, setCategoryLabel] = useState("General");
  const [version, setVersion] = useState("1.0");
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [pageCount, setPageCount] = useState("12");
  const [fileSize, setFileSize] = useState("2.4 MB");
  const [fileName, setFileName] = useState("catalogue.pdf");
  const [downloadUrl, setDownloadUrl] = useState("");

  const list = catalogues ?? [];

  const canManage = (_c: ConvexCatalogue) => isSuperAdmin;

  const openCreate = () => {
    setEditing(null);
    setTitle("");
    setDescription("");
    setCategoryLabel("General");
    setVersion("1.0");
    setYear(String(new Date().getFullYear()));
    setPageCount("12");
    setFileSize("2.4 MB");
    setFileName("catalogue.pdf");
    setDownloadUrl("");
    setDialogOpen(true);
  };

  const openEdit = (c: ConvexCatalogue) => {
    setEditing(c);
    setTitle(c.title);
    setDescription(c.description);
    setCategoryLabel(c.categoryLabel);
    setVersion(c.version);
    setYear(String(c.year));
    setPageCount(String(c.pageCount));
    setFileSize(c.fileSize);
    setFileName(c.fileName);
    setDownloadUrl(c.downloadUrl);
    setDialogOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || (!editing && !downloadUrl.trim())) {
      toast.error("Title and PDF download URL are required.");
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await updateCatalogue({
          sessionToken,
          catalogueId: editing._id,
          title: title.trim(),
          description: description.trim() || title.trim(),
          categoryLabel: categoryLabel.trim() || "General",
          version: version.trim() || "1.0",
          year: Number(year) || new Date().getFullYear(),
          pageCount: Number(pageCount) || 1,
          fileSize: fileSize.trim() || "1 MB",
          fileName: fileName.trim() || "catalogue.pdf",
          downloadUrl: downloadUrl.trim() || undefined,
        });
        toast.success(`Updated catalogue "${title.trim()}"`);
      } else {
        await createCatalogue({
          sessionToken,
          title: title.trim(),
          description: description.trim() || title.trim(),
          categoryLabel: categoryLabel.trim() || "General",
          version: version.trim() || "1.0",
          year: Number(year) || new Date().getFullYear(),
          pageCount: Number(pageCount) || 1,
          fileSize: fileSize.trim() || "1 MB",
          fileName: fileName.trim() || "catalogue.pdf",
          downloadUrl: downloadUrl.trim(),
          regionId,
        });
        toast.success(
          `Added catalogue "${title.trim()}" strictly for ${branchName}`
        );
      }
      setDialogOpen(false);
    } catch (err) {
      toast.error(formatConvexError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (c: ConvexCatalogue) => {
    if (!confirm(`Delete catalogue "${c.title}" from ${branchName}?`)) return;
    try {
      await deleteCatalogue({ sessionToken, catalogueId: c._id });
      toast.success(`Deleted "${c.title}"`);
    } catch (err) {
      toast.error(formatConvexError(err));
    }
  };

  return (
    <div className="space-y-4">
      <Card className="border border-border bg-muted/20 p-3.5 shadow-xs ring-0">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Lock className="size-3.5 text-primary" />
            <span>
              {isSuperAdmin ? (
                <>
                  Catalogues uploaded here are scoped strictly to{" "}
                  <strong className="text-foreground">{branchName}</strong>.
                  Global PDF catalogues stay read-only.
                </>
              ) : (
                <>
                  Catalogues are managed exclusively by{" "}
                  <strong className="text-foreground">Super Admin</strong>. View
                  and download PDF catalogues here.
                </>
              )}
            </span>
          </div>
          {isSuperAdmin && (
            <Button size="sm" className="h-8 text-xs" onClick={openCreate}>
              <Plus className="size-3.5" />
              Add {branchName} Catalogue
            </Button>
          )}
        </div>
      </Card>

      {catalogues === undefined ? (
        <p className="text-xs text-muted-foreground">Loading catalogues...</p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((cat) => {
            const editable = canManage(cat);
            return (
              <Card key={cat._id} className="border border-border shadow-xs ring-0">
                <CardContent className="flex h-full flex-col justify-between p-5">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap gap-1.5">
                        <Badge variant="secondary" className="text-[10px]">
                          {cat.categoryLabel}
                        </Badge>
                        <Badge
                          variant={cat.regionId ? "default" : "outline"}
                          className="text-[10px]"
                        >
                          {cat.regionId ? `${branchName} Only` : "Global"}
                        </Badge>
                      </div>
                      <span className="font-mono text-[11px] text-muted-foreground">
                        v{cat.version}
                      </span>
                    </div>
                    <h3 className="mt-3 text-sm font-semibold text-foreground">
                      {cat.title}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                      {cat.description}
                    </p>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-[11px] text-muted-foreground">
                    <span>
                      {cat.pageCount}p · {cat.fileSize}
                    </span>
                    <div className="flex items-center gap-1">
                      <a
                        href={`/api/catalogues/${encodeURIComponent(cat._id)}/pdf?inline=1${regionId ? `&region=${encodeURIComponent(regionId)}` : ""}`}
                        target="_blank"
                        rel="noreferrer"
                        onClick={() =>
                          incrementDownload({ catalogueId: cat._id })
                        }
                      >
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 text-[11px]"
                        >
                          <Download className="size-3" />
                          PDF
                        </Button>
                      </a>
                      {editable && (
                        <>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="size-7"
                            onClick={() => openEdit(cat)}
                          >
                            <Pencil className="size-3.5" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="size-7 text-destructive hover:text-destructive"
                            onClick={() => handleDelete(cat)}
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editing
                ? `Edit ${branchName} Catalogue`
                : `Add ${branchName} Catalogue`}
            </DialogTitle>
            <DialogDescription>
              Isolated strictly to <strong>{branchName}</strong>.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="bcat-title">Title</Label>
              <Input
                id="bcat-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="bcat-desc">Description</Label>
              <Textarea
                id="bcat-desc"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="bcat-label">Category Label</Label>
                <Input
                  id="bcat-label"
                  value={categoryLabel}
                  onChange={(e) => setCategoryLabel(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="bcat-ver">Version</Label>
                <Input
                  id="bcat-ver"
                  value={version}
                  onChange={(e) => setVersion(e.target.value)}
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                <Label htmlFor="bcat-yr">Year</Label>
                <Input
                  id="bcat-yr"
                  type="number"
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="bcat-pg">Pages</Label>
                <Input
                  id="bcat-pg"
                  type="number"
                  value={pageCount}
                  onChange={(e) => setPageCount(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="bcat-sz">Size</Label>
                <Input
                  id="bcat-sz"
                  value={fileSize}
                  onChange={(e) => setFileSize(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="bcat-url">PDF Download URL</Label>
              <Input
                id="bcat-url"
                value={downloadUrl}
                onChange={(e) => setDownloadUrl(e.target.value)}
                placeholder="https://..."
                required={!editing}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : editing ? "Save Changes" : "Add Catalogue"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

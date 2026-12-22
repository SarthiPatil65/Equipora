"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDeleteDialog } from "@/components/shared/confirm-delete-dialog";
import { VisibilityBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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
import { convexApi, type ConvexCategory, type ConvexProduct } from "@/lib/convex-api";
import { getStoredSessionToken } from "@/lib/device";
import { AVAILABLE_PRODUCT_IMAGES } from "@/lib/seed-data";
import type { Category } from "@/lib/types";
import {
  categoryFormSchema,
  type CategoryFormValues,
} from "@/lib/validators";

function formatConvexError(err: unknown, fallback: string): string {
  const raw = err instanceof Error ? err.message : "";
  const match = raw.match(/ConvexError:\s*(.+?)(?:\s+at handler|\s+Called by client|$)/);
  return match?.[1]?.trim() || raw || fallback;
}

export default function AdminCategoriesPage() {
  const sessionToken = getStoredSessionToken() ?? "";
  const convexCategoriesRaw = useQuery(
    convexApi.categories.listAllCategories,
    sessionToken ? { sessionToken } : "skip"
  );
  const convexProductsRaw = useQuery(
    convexApi.products.listAllProducts,
    sessionToken ? { sessionToken } : "skip"
  );

  const createCategory = useMutation(convexApi.categories.createCategory);
  const updateCategory = useMutation(convexApi.categories.updateCategory);
  const deleteCategory = useMutation(convexApi.categories.deleteCategory);
  const toggleCategoryVisibility = useMutation(
    convexApi.categories.toggleCategoryVisibility
  );

  const isLoading =
    Boolean(sessionToken) &&
    (convexCategoriesRaw === undefined || convexProductsRaw === undefined);

  const categories = useMemo<Category[]>(
    () =>
      ((convexCategoriesRaw ?? []) as ConvexCategory[]).map((c) => ({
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
    [convexCategoriesRaw]
  );

  const products = useMemo(
    () =>
      ((convexProductsRaw ?? []) as ConvexProduct[]).map((p) => ({
        id: p._id,
        categoryId: p.categoryId,
      })),
    [convexProductsRaw]
  );

  const [query, setQuery] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: {
      name: "",
      slug: "",
      description: "",
      image: "/images/sterile-storage-hero.jpg",
      displayOrder: categories.length + 1,
      visible: true,
    },
  });

  const openCreate = () => {
    setEditing(null);
    reset({
      name: "",
      slug: "",
      description: "",
      image: "/images/sterile-storage-hero.jpg",
      displayOrder: categories.length + 1,
      visible: true,
    });
    setModalOpen(true);
  };

  const openEdit = (cat: Category) => {
    setEditing(cat);
    reset({
      name: cat.name,
      slug: cat.slug,
      description: cat.description,
      image: cat.image,
      displayOrder: cat.displayOrder,
      visible: cat.visible,
    });
    setModalOpen(true);
  };

  const onSubmit = async (values: CategoryFormValues) => {
    if (!sessionToken) {
      toast.error("Please sign in again to save changes.");
      return;
    }
    try {
      if (editing) {
        await updateCategory({
          sessionToken,
          categoryId: editing.id,
          name: values.name,
          slug: values.slug,
          description: values.description,
          image: values.image,
          displayOrder: values.displayOrder,
          visible: values.visible,
        });
        toast.success(`Updated category "${values.name}"`);
      } else {
        await createCategory({
          sessionToken,
          name: values.name,
          slug: values.slug,
          description: values.description,
          image: values.image,
          icon: "ShieldCheck",
          displayOrder: values.displayOrder,
          visible: values.visible,
        });
        toast.success(`Added category "${values.name}"`);
      }
      setModalOpen(false);
    } catch (err) {
      toast.error(formatConvexError(err, "Could not save category."));
    }
  };

  const filtered = [...categories]
    .filter((c) => {
      const q = query.trim().toLowerCase();
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) || c.slug.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => a.displayOrder - b.displayOrder);

  const confirmDelete = async () => {
    if (!deleteTarget || !sessionToken) return;
    try {
      await deleteCategory({ sessionToken, categoryId: deleteTarget.id });
      toast.success(`Deleted "${deleteTarget.name}"`);
      setDeleteTarget(null);
    } catch (err) {
      toast.error(formatConvexError(err, "Could not delete category."));
    }
  };

  const visibleVal = useWatch({ control, name: "visible" });

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-foreground">
            Categories Management
          </h2>
          <p className="text-sm text-muted-foreground">
            Organize product divisions and control visibility on the public website.
          </p>
        </div>
        <Button className="h-9" onClick={openCreate}>
          <Plus className="size-4" />
          Add Category
        </Button>
      </div>

      <Card className="border border-border p-4 shadow-xs ring-0">
        <div className="relative max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search categories..."
            className="h-9 pl-9 text-sm"
          />
        </div>
      </Card>

      {/* Category Blocks Grid */}
      {isLoading ? (
        <Card className="border border-border p-14 text-center shadow-xs ring-0">
          <p className="text-sm text-muted-foreground">
            Loading categories from Convex...
          </p>
        </Card>
      ) : filtered.length === 0 ? (
        <Card className="border border-dashed border-border p-14 text-center shadow-xs ring-0">
          <p className="text-sm font-medium text-foreground">
            {categories.length === 0
              ? "No categories in the database yet."
              : "No matching categories found."}
          </p>
          {categories.length === 0 && (
            <p className="mt-1 text-xs text-muted-foreground">
              Click &ldquo;Add Category&rdquo; to create your first division.
            </p>
          )}
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((cat) => {
            const count = products.filter((p) => p.categoryId === cat.id).length;
            return (
              <article
                key={cat.id}
                className="card-calm group flex flex-col overflow-hidden"
              >
                <Link
                  href={`/admin/products?category=${encodeURIComponent(cat.id)}`}
                  className="flex flex-1 flex-col"
                >
                  <div className="relative aspect-[16/10] overflow-hidden bg-muted/50">
                    <Image
                      src={cat.image}
                      alt={cat.name}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                    <div className="absolute left-3 top-3">
                      <VisibilityBadge visible={cat.visible} />
                    </div>
                    <Badge
                      variant="outline"
                      className="absolute right-3 top-3 border-border/70 bg-card/90 font-mono text-[10px] backdrop-blur-xs"
                    >
                      Order #{cat.displayOrder}
                    </Badge>
                  </div>

                  <div className="flex flex-1 flex-col p-4 pb-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] text-muted-foreground">
                        /{cat.slug}
                      </span>
                      <span className="rounded-md bg-secondary px-2 py-0.5 font-mono text-[11px] font-medium text-primary">
                        {count} SKU{count === 1 ? "" : "s"}
                      </span>
                    </div>

                    <h3 className="mt-2 text-base font-semibold text-foreground transition-colors group-hover:text-primary">
                      {cat.name}
                    </h3>
                    <p className="mt-1 line-clamp-2 flex-1 text-xs leading-relaxed text-muted-foreground">
                      {cat.description}
                    </p>
                  </div>
                </Link>

                <div className="p-4 pt-0">
                  <div className="mt-4 flex items-center justify-between border-t border-border/70 pt-3">
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={cat.visible}
                        onCheckedChange={async () => {
                          if (!sessionToken) return;
                          try {
                            const res = await toggleCategoryVisibility({
                              sessionToken,
                              categoryId: cat.id,
                            });
                            toast.success(
                              `${cat.name} is now ${res.visible ? "visible" : "hidden"}`
                            );
                          } catch (err) {
                            toast.error(
                              formatConvexError(err, "Could not update visibility.")
                            );
                          }
                        }}
                        aria-label={`Toggle visibility for ${cat.name}`}
                      />
                      <span className="text-[11px] text-muted-foreground">
                        {cat.visible ? "Visible" : "Hidden"}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => openEdit(cat)}
                        title="Edit category"
                      >
                        <Pencil className="size-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => setDeleteTarget(cat)}
                        title="Delete category"
                        className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Add / Edit Modal */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Category" : "Add Category"}</DialogTitle>
            <DialogDescription>
              Configure division metadata and public navigation visibility.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="catName">Name *</Label>
                <Input id="catName" placeholder="CSSD Products" {...register("name")} />
                {errors.name && (
                  <p className="text-xs text-destructive">{errors.name.message}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="catSlug">Slug *</Label>
                <Input
                  id="catSlug"
                  placeholder="cssd-products"
                  className="font-mono text-xs"
                  {...register("slug")}
                />
                {errors.slug && (
                  <p className="text-xs text-destructive">{errors.slug.message}</p>
                )}
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="catDesc">Description *</Label>
              <Textarea id="catDesc" rows={3} {...register("description")} />
              {errors.description && (
                <p className="text-xs text-destructive">
                  {errors.description.message}
                </p>
              )}
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="catImage">Cover Image</Label>
                <select
                  id="catImage"
                  {...register("image")}
                  className="h-8 w-full rounded-lg border border-border bg-input px-2.5 text-xs text-foreground outline-none focus:border-ring"
                >
                  {AVAILABLE_PRODUCT_IMAGES.map((img) => (
                    <option key={img.path} value={img.path}>
                      {img.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="catOrder">Display Order</Label>
                <Input
                  id="catOrder"
                  type="number"
                  min={1}
                  {...register("displayOrder", { valueAsNumber: true })}
                />
              </div>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-3 py-2.5">
              <span className="text-xs font-medium text-foreground">
                Visible on public site
              </span>
              <Switch
                checked={visibleVal}
                onCheckedChange={(checked) => setValue("visible", checked)}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit">
                {editing ? "Save Changes" : "Create Category"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDeleteDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Delete category?"
        description={`Removing "${deleteTarget?.name ?? ""}" will detach it from category filters. Ensure products are reassigned first.`}
        confirmLabel="Delete Category"
        onConfirm={confirmDelete}
      />
    </div>
  );
}

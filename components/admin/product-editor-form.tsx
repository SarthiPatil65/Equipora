"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  CheckCircle2,
  Link2,
  Plus,
  Save,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { convexApi, type ConvexCategory } from "@/lib/convex-api";
import { getStoredSessionToken } from "@/lib/device";
import { AVAILABLE_PRODUCT_IMAGES } from "@/lib/seed-data";
import type { Product } from "@/lib/types";
import {
  productFormSchema,
  type ProductFormValues,
} from "@/lib/validators";

function formatConvexError(err: unknown, fallback: string): string {
  const raw = err instanceof Error ? err.message : "";
  const match = raw.match(/ConvexError:\s*(.+?)(?:\s+at handler|\s+Called by client|$)/);
  return match?.[1]?.trim() || raw || fallback;
}

interface ProductEditorFormProps {
  existingProduct?: Product;
}

export function ProductEditorForm({ existingProduct }: ProductEditorFormProps) {
  const router = useRouter();
  const sessionToken = getStoredSessionToken() ?? "";
  const convexCategoriesRaw = useQuery(
    convexApi.categories.listAllCategories,
    sessionToken ? { sessionToken } : "skip"
  );
  const createProduct = useMutation(convexApi.products.createProduct);
  const updateProduct = useMutation(convexApi.products.updateProduct);

  const categories = useMemo(
    () =>
      ((convexCategoriesRaw ?? []) as ConvexCategory[]).map((c) => ({
        id: c._id,
        name: c.name,
        slug: c.slug,
      })),
    [convexCategoriesRaw]
  );

  const {
    register,
    control,
    handleSubmit,
    setValue,
    trigger,
    formState: { errors, isSubmitting },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: existingProduct
      ? {
          name: existingProduct.name,
          slug: existingProduct.slug,
          sku: existingProduct.sku,
          categoryId: existingProduct.categoryId,
          shortDescription: existingProduct.shortDescription,
          description: existingProduct.description,
          moq: existingProduct.moq,
          leadTime: existingProduct.leadTime,
          status: existingProduct.status,
          featured: existingProduct.featured,
          complianceBadges: existingProduct.complianceBadges.join(", "),
          images: existingProduct.images,
          specifications: existingProduct.specifications,
        }
      : {
          name: "",
          slug: "",
          sku: "",
          categoryId: categories[0]?.id ?? "",
          shortDescription: "",
          description: "",
          moq: "25 cartons",
          leadTime: "5–7 business days",
          status: "draft",
          featured: false,
          complianceBadges: "ISO 13485, CE Marked",
          images: ["/images/sterile-storage-hero.jpg"],
          specifications: [{ label: "Material", value: "" }],
        },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "specifications",
  });

  const selectedImages = useWatch({ control, name: "images" });
  const selectedCategoryId = useWatch({ control, name: "categoryId" });
  const statusVal = useWatch({ control, name: "status" });
  const featuredVal = useWatch({ control, name: "featured" });

  // Once Convex categories load for a new product, default to the first category
  useEffect(() => {
    if (!existingProduct && !selectedCategoryId && categories.length > 0) {
      setValue("categoryId", categories[0].id);
    }
  }, [existingProduct, selectedCategoryId, categories, setValue]);

  const CUSTOM_GALLERY_KEY = "equipora_custom_gallery_v1";
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [imageUrlInput, setImageUrlInput] = useState("");
  const builtInPaths = new Set(AVAILABLE_PRODUCT_IMAGES.map((img) => img.path));
  const [customImages, setCustomImages] = useState<Array<{ path: string; label: string }>>(() => {
    const existing = existingProduct?.images ?? [];
    return existing
      .filter((p) => !builtInPaths.has(p))
      .map((path, i) => ({ path, label: `Custom photo ${i + 1}` }));
  });

  // Restore saved custom gallery photos after mount so they survive page refresh
  useEffect(() => {
    queueMicrotask(() => {
      try {
        const raw = window.localStorage.getItem(CUSTOM_GALLERY_KEY);
        if (!raw) return;
        const saved = JSON.parse(raw) as Array<{ path: string; label: string }>;
        if (!Array.isArray(saved) || saved.length === 0) return;
        setCustomImages((prev) => {
          const seen = new Set(prev.map((img) => img.path));
          const merged = [...prev];
          for (const item of saved) {
            if (item?.path && !seen.has(item.path)) {
              merged.push({ path: item.path, label: item.label || "Custom photo" });
              seen.add(item.path);
            }
          }
          return merged;
        });
      } catch {
        // Ignore storage read errors
      }
    });
  }, []);

  const persistCustomImages = (next: Array<{ path: string; label: string }>) => {
    try {
      window.localStorage.setItem(CUSTOM_GALLERY_KEY, JSON.stringify(next));
    } catch {
      toast.error(
        "Browser storage is full — please remove older large photos or use a smaller image."
      );
    }
  };

  const allGalleryImages = [...AVAILABLE_PRODUCT_IMAGES, ...customImages];

  const handleUploadFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    files.forEach((file) => {
      if (!file.type.startsWith("image/")) {
        toast.error(`"${file.name}" is not a valid image file.`);
        return;
      }
      if (file.size > 2 * 1024 * 1024) {
        toast.error(`"${file.name}" is over 2 MB. Please choose a smaller image.`);
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        const result = typeof reader.result === "string" ? reader.result : null;
        if (!result) return;
        setCustomImages((prev) => {
          if (prev.some((img) => img.path === result)) return prev;
          const next = [...prev, { path: result, label: file.name }];
          persistCustomImages(next);
          return next;
        });
        const current = selectedImages ?? [];
        if (!current.includes(result)) {
          setValue("images", [...current, result], { shouldValidate: true });
        }
        toast.success(`Added "${file.name}" to gallery`);
      };
      reader.readAsDataURL(file);
    });

    e.target.value = "";
  };

  const handleAddImageUrl = () => {
    const trimmed = imageUrlInput.trim();
    if (!trimmed) return;
    if (
      !trimmed.startsWith("https://") &&
      !trimmed.startsWith("http://") &&
      !trimmed.startsWith("/")
    ) {
      toast.error("Please enter a valid http(s):// or /images/... URL.");
      return;
    }
    if (!allGalleryImages.some((img) => img.path === trimmed)) {
      setCustomImages((prev) => {
        const next = [...prev, { path: trimmed, label: "Added image URL" }];
        persistCustomImages(next);
        return next;
      });
    }
    const current = selectedImages ?? [];
    if (!current.includes(trimmed)) {
      setValue("images", [...current, trimmed], { shouldValidate: true });
    }
    setImageUrlInput("");
    toast.success("Photo added to gallery");
  };

  const handleRemoveCustomImage = (path: string) => {
    const current = selectedImages ?? [];
    if (current.includes(path) && current.length === 1) {
      toast.error("Select another image before removing the last selected photo.");
      return;
    }
    setCustomImages((prev) => {
      const next = prev.filter((img) => img.path !== path);
      persistCustomImages(next);
      return next;
    });
    if (current.includes(path)) {
      setValue(
        "images",
        current.filter((p) => p !== path),
        { shouldValidate: true }
      );
    }
  };

  const toggleImage = (path: string) => {
    const current = selectedImages ?? [];
    if (current.includes(path)) {
      if (current.length === 1) return;
      setValue(
        "images",
        current.filter((p) => p !== path),
        { shouldValidate: true }
      );
    } else {
      setValue("images", [...current, path], { shouldValidate: true });
    }
  };

  const handleValidate = async () => {
    const valid = await trigger();
    if (valid) {
      toast.success("All required fields are valid.");
    } else {
      toast.error("Please review highlighted validation errors.");
    }
  };

  const onSubmit = async (values: ProductFormValues) => {
    if (!sessionToken) {
      toast.error("Please sign in again to save changes.");
      return;
    }
    const badges = (values.complianceBadges ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      if (existingProduct) {
        await updateProduct({
          sessionToken,
          productId: existingProduct.id,
          name: values.name,
          slug: values.slug,
          sku: values.sku.toUpperCase(),
          categoryId: values.categoryId,
          shortDescription: values.shortDescription,
          description: values.description,
          images: values.images,
          specifications: values.specifications,
          complianceBadges: badges,
          moq: values.moq,
          leadTime: values.leadTime,
          status: values.status,
          featured: values.featured,
        });
        toast.success(`Updated ${values.sku.toUpperCase()}`);
      } else {
        await createProduct({
          sessionToken,
          name: values.name,
          slug: values.slug,
          sku: values.sku.toUpperCase(),
          categoryId: values.categoryId,
          shortDescription: values.shortDescription,
          description: values.description,
          images: values.images,
          specifications: values.specifications,
          complianceBadges: badges,
          moq: values.moq,
          leadTime: values.leadTime,
          status: values.status,
          featured: values.featured,
        });
        toast.success(`Created ${values.sku.toUpperCase()}`);
      }
      router.push("/admin/products");
    } catch (err) {
      toast.error(formatConvexError(err, "Could not save product."));
    }
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="mx-auto max-w-6xl space-y-6"
      noValidate
    >
      {/* Top action bar matching Framework.pdf p.10 */}
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Link
            href="/admin/products"
            className="mb-1 inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-primary"
          >
            <ArrowLeft className="size-3.5" />
            Back to Products
          </Link>
          <h2 className="text-xl font-semibold tracking-tight text-foreground">
            {existingProduct ? `Edit: ${existingProduct.sku}` : "Add New Product"}
          </h2>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={handleValidate}>
            <CheckCircle2 className="size-4" />
            Validate fields
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            <Save className="size-4" />
            {existingProduct ? "Save Changes" : "Create Product"}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left main column */}
        <div className="space-y-6 lg:col-span-8">
          <Card className="border border-border shadow-xs ring-0">
            <CardHeader>
              <CardTitle className="text-base">Basic Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="name">Product Name *</Label>
                <Input
                  id="name"
                  placeholder="Sterile 3-Part Luer-Lock Syringe (10 mL)"
                  {...register("name")}
                />
                {errors.name && (
                  <p className="text-xs text-destructive">{errors.name.message}</p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="slug">URL Slug *</Label>
                  <Input
                    id="slug"
                    placeholder="sterile-luer-lock-syringe-10ml"
                    className="font-mono text-xs"
                    {...register("slug")}
                  />
                  {errors.slug && (
                    <p className="text-xs text-destructive">
                      {errors.slug.message}
                    </p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="sku">SKU Code *</Label>
                  <Input
                    id="sku"
                    placeholder="EQ-SYR-10LL"
                    className="font-mono text-xs uppercase"
                    {...register("sku")}
                  />
                  {errors.sku && (
                    <p className="text-xs text-destructive">
                      {errors.sku.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="shortDescription">Short Summary *</Label>
                <Input
                  id="shortDescription"
                  placeholder="Concise 1-line summary shown on product cards"
                  {...register("shortDescription")}
                />
                {errors.shortDescription && (
                  <p className="text-xs text-destructive">
                    {errors.shortDescription.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="description">Full Clinical Description *</Label>
                <Textarea
                  id="description"
                  rows={4}
                  placeholder="Describe clinical usage, manufacturing standards, sterilization validation, and packaging..."
                  {...register("description")}
                />
                {errors.description && (
                  <p className="text-xs text-destructive">
                    {errors.description.message}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Image manager */}
          <Card className="border border-border shadow-xs ring-0">
            <CardHeader className="flex flex-col gap-3 space-y-0 sm:flex-row sm:items-center sm:justify-between">
              <CardTitle className="text-base">Product Image Gallery</CardTitle>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleUploadFiles}
                  className="hidden"
                  aria-label="Upload product photo"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="size-3.5" />
                  Upload Photo
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-xs text-muted-foreground">
                Select one or more photos or upload your own (first selected image
                is used as the primary thumbnail).
              </p>

              {/* Add image by URL */}
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Link2 className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    type="text"
                    value={imageUrlInput}
                    onChange={(e) => setImageUrlInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddImageUrl();
                      }
                    }}
                    placeholder="Or paste an image URL (https://... or /images/...)"
                    className="h-9 pl-8 text-xs"
                  />
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="h-9 px-3 text-xs"
                  onClick={handleAddImageUrl}
                >
                  <Plus className="size-3.5" />
                  Add
                </Button>
              </div>

              <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
                {allGalleryImages.map((img) => {
                  const selectedIdx = selectedImages.indexOf(img.path);
                  const active = selectedIdx !== -1;
                  const isCustom = !builtInPaths.has(img.path);
                  return (
                    <div
                      key={img.path}
                      className={`group relative aspect-[4/3] overflow-hidden rounded-lg border transition-all ${
                        active
                          ? "border-primary ring-2 ring-primary/30"
                          : "border-border opacity-75 hover:opacity-100"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleImage(img.path)}
                        className="relative block size-full"
                        aria-label={`Select ${img.label}`}
                      >
                        <Image
                          src={img.path}
                          alt={img.label}
                          fill
                          unoptimized={isCustom}
                          sizes="120px"
                          className="object-cover"
                        />
                        {active && (
                          <span className="absolute right-1.5 top-1.5 rounded bg-primary px-1.5 py-0.5 font-mono text-[10px] font-semibold text-primary-foreground">
                            {selectedIdx === 0 ? "Primary" : `#${selectedIdx + 1}`}
                          </span>
                        )}
                      </button>
                      {isCustom && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRemoveCustomImage(img.path);
                          }}
                          aria-label={`Remove ${img.label}`}
                          className="absolute left-1.5 top-1.5 flex size-5 items-center justify-center rounded-full bg-black/70 text-white opacity-0 transition-opacity hover:bg-destructive group-hover:opacity-100"
                        >
                          <X className="size-3" />
                        </button>
                      )}
                    </div>
                  );
                })}
                {/* Quick upload tile */}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex aspect-[4/3] flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border bg-muted/30 text-muted-foreground transition-colors hover:border-primary/50 hover:bg-muted/60 hover:text-primary"
                >
                  <Plus className="size-4" />
                  <span className="text-[11px] font-medium">Add Photo</span>
                </button>
              </div>
              {errors.images && (
                <p className="text-xs text-destructive">
                  {errors.images.message}
                </p>
              )}
            </CardContent>
          </Card>

          {/* Technical specifications */}
          <Card className="border border-border shadow-xs ring-0">
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <CardTitle className="text-base">Technical Specifications</CardTitle>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => append({ label: "", value: "" })}
              >
                <Plus className="size-3.5" />
                Add Row
              </Button>
            </CardHeader>
            <CardContent className="space-y-3">
              {fields.map((field, index) => (
                <div
                  key={field.id}
                  className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1.4fr_auto]"
                >
                  <Input
                    placeholder="Parameter (e.g., Material)"
                    {...register(`specifications.${index}.label`)}
                  />
                  <Input
                    placeholder="Specification value"
                    className="font-mono text-xs"
                    {...register(`specifications.${index}.value`)}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={fields.length <= 1}
                    onClick={() => remove(index)}
                    className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              ))}
              {errors.specifications && (
                <p className="text-xs text-destructive">
                  Ensure every specification row has both a label and value.
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right sticky column */}
        <div className="space-y-6 lg:col-span-4">
          <Card className="border border-border shadow-xs ring-0">
            <CardHeader>
              <CardTitle className="text-base">Publishing &amp; Visibility</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 p-3">
                <div>
                  <p className="text-xs font-medium text-foreground">
                    Publish on public site
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {statusVal === "published" ? "Visible to buyers" : "Saved as draft"}
                  </p>
                </div>
                <Switch
                  checked={statusVal === "published"}
                  onCheckedChange={(checked) =>
                    setValue("status", checked ? "published" : "draft")
                  }
                />
              </div>

              <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 p-3">
                <div>
                  <p className="text-xs font-medium text-foreground">
                    Featured on homepage
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Show in top clinical showcase
                  </p>
                </div>
                <Switch
                  checked={featuredVal}
                  onCheckedChange={(checked) => setValue("featured", checked)}
                />
              </div>
            </CardContent>
          </Card>

          <Card className="border border-border shadow-xs ring-0">
            <CardHeader>
              <CardTitle className="text-base">Organization &amp; Supply</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="categoryId">Category *</Label>
                <select
                  id="categoryId"
                  {...register("categoryId")}
                  className="h-8 w-full rounded-lg border border-border bg-input px-2.5 text-sm text-foreground outline-none focus:border-ring"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
                {errors.categoryId && (
                  <p className="text-xs text-destructive">
                    {errors.categoryId.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="moq">Minimum Order Quantity *</Label>
                <Input id="moq" placeholder="50 cartons" {...register("moq")} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="leadTime">Standard Lead Time *</Label>
                <Input
                  id="leadTime"
                  placeholder="5–7 business days"
                  {...register("leadTime")}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="complianceBadges">
                  Compliance Badges (comma-separated)
                </Label>
                <Input
                  id="complianceBadges"
                  placeholder="ISO 13485, CE Marked, Latex-Free"
                  {...register("complianceBadges")}
                />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </form>
  );
}

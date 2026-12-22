"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Download,
  Eye,
  FileText,
  FileUp,
  Pencil,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { ConfirmDeleteDialog } from "@/components/shared/confirm-delete-dialog";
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
import { Textarea } from "@/components/ui/textarea";
import {
  convexApi,
  type ConvexCatalogue,
  type ConvexCategory,
} from "@/lib/convex-api";
import { getStoredSessionToken } from "@/lib/device";
import type { Catalogue } from "@/lib/types";
import {
  catalogueFormSchema,
  type CatalogueFormValues,
} from "@/lib/validators";

function formatConvexError(err: unknown, fallback: string): string {
  const raw = err instanceof Error ? err.message : "";
  const match = raw.match(/ConvexError:\s*(.+?)(?:\s+at handler|\s+Called by client|$)/);
  return match?.[1]?.trim() || raw || fallback;
}

export default function AdminCataloguesPage() {
  const sessionToken = getStoredSessionToken() ?? "";
  const convexCataloguesRaw = useQuery(
    convexApi.catalogues.listManageableCatalogues,
    sessionToken ? { sessionToken } : "skip"
  );
  const convexCategoriesRaw = useQuery(
    convexApi.categories.listAllCategories,
    sessionToken ? { sessionToken } : "skip"
  );

  const createCatalogue = useMutation(convexApi.catalogues.createCatalogue);
  const updateCatalogue = useMutation(convexApi.catalogues.updateCatalogue);
  const deleteCatalogue = useMutation(convexApi.catalogues.deleteCatalogue);
  const incrementCatalogueDownload = useMutation(
    convexApi.catalogues.incrementCatalogueDownload
  );

  const isLoading =
    Boolean(sessionToken) &&
    (convexCataloguesRaw === undefined || convexCategoriesRaw === undefined);

  const categories = useMemo(
    () =>
      ((convexCategoriesRaw ?? []) as ConvexCategory[]).map((c) => ({
        id: c._id,
        name: c.name,
      })),
    [convexCategoriesRaw]
  );

  const catalogues = useMemo<Catalogue[]>(
    () =>
      ((convexCataloguesRaw ?? []) as ConvexCatalogue[]).map((d) => ({
        id: d._id,
        title: d.title,
        description: d.description,
        categoryId: d.categoryId ?? "all",
        categoryLabel: d.categoryLabel,
        version: d.version,
        year: d.year,
        pageCount: d.pageCount,
        fileSize: d.fileSize,
        fileName: d.fileName,
        downloadUrl: d.downloadUrl,
        downloads: d.downloads,
        uploadedAt: new Date(d.uploadedAt).toISOString(),
      })),
    [convexCataloguesRaw]
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Catalogue | null>(null);
  const [previewDoc, setPreviewDoc] = useState<Catalogue | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Catalogue | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CatalogueFormValues>({
    resolver: zodResolver(catalogueFormSchema),
    defaultValues: {
      title: "",
      description: "",
      categoryId: "all",
      version: "v1.0",
      year: 2027,
      pageCount: 24,
      fileSize: "4.2 MB",
      fileName: "",
    },
  });

  const openUpload = () => {
    setEditing(null);
    reset({
      title: "",
      description: "",
      categoryId: "all",
      version: "v1.0",
      year: 2027,
      pageCount: 24,
      fileSize: "4.2 MB",
      fileName: "Equipora-Catalogue-2027.pdf",
    });
    setModalOpen(true);
  };

  const openEdit = (doc: Catalogue) => {
    setEditing(doc);
    reset({
      title: doc.title,
      description: doc.description,
      categoryId: doc.categoryId,
      version: doc.version,
      year: doc.year,
      pageCount: doc.pageCount,
      fileSize: doc.fileSize,
      fileName: doc.fileName,
    });
    setModalOpen(true);
  };

  const onSubmit = async (values: CatalogueFormValues) => {
    if (!sessionToken) {
      toast.error("Please sign in again to save changes.");
      return;
    }
    const label =
      values.categoryId === "all"
        ? "All Divisions"
        : categories.find((c) => c.id === values.categoryId)?.name ?? "General";

    try {
      if (editing) {
        await updateCatalogue({
          sessionToken,
          catalogueId: editing.id,
          title: values.title,
          description: values.description,
          categoryLabel: label,
          version: values.version,
          year: values.year,
          pageCount: values.pageCount,
          fileSize: values.fileSize,
          fileName: values.fileName,
        });
        toast.success(`Updated "${values.title}"`);
      } else {
        await createCatalogue({
          sessionToken,
          title: values.title,
          description: values.description,
          categoryId: values.categoryId === "all" ? undefined : values.categoryId,
          categoryLabel: label,
          version: values.version,
          year: values.year,
          pageCount: values.pageCount,
          fileSize: values.fileSize,
          fileName: values.fileName,
          downloadUrl: `/catalogues/${values.fileName}`,
        });
        toast.success(`Uploaded "${values.title}"`);
      }
      setModalOpen(false);
    } catch (err) {
      toast.error(formatConvexError(err, "Could not save catalogue."));
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget || !sessionToken) return;
    try {
      await deleteCatalogue({ sessionToken, catalogueId: deleteTarget.id });
      toast.success(`Deleted "${deleteTarget.title}"`);
      setDeleteTarget(null);
    } catch (err) {
      toast.error(formatConvexError(err, "Could not delete catalogue."));
    }
  };

  const triggerPdfDownload = async (doc: Catalogue) => {
    try {
      await incrementCatalogueDownload({ catalogueId: doc.id });
    } catch {
      // Continue generating PDF even if counter increment fails
    }
    const pdfUrl = `/api/catalogues/${encodeURIComponent(doc.id)}/pdf`;
    const link = document.createElement("a");
    link.href = pdfUrl;
    link.download = doc.fileName || "Equipora-Catalogue.pdf";
    document.body.appendChild(link);
    link.click();
    link.remove();
    toast.success(`Generated live PDF: ${doc.fileName}`);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-foreground">
            Catalogues Management
          </h2>
          <p className="text-sm text-muted-foreground">
            Upload, edit titles, preview, and manage downloadable PDF specification books.
          </p>
        </div>
        <Button className="h-9" onClick={openUpload}>
          <FileUp className="size-4" />
          Upload PDF
        </Button>
      </div>

      {/* Catalogue Blocks Grid */}
      {isLoading ? (
        <Card className="border border-border p-14 text-center shadow-xs ring-0">
          <p className="text-sm text-muted-foreground">
            Loading catalogues from Convex...
          </p>
        </Card>
      ) : catalogues.length === 0 ? (
        <Card className="border border-dashed border-border p-14 text-center shadow-xs ring-0">
          <p className="text-sm font-medium text-foreground">
            No catalogues in the database yet.
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Click &ldquo;Upload PDF&rdquo; to register your first catalogue in Convex.
          </p>
        </Card>
      ) : (
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {catalogues.map((doc) => (
          <article
            key={doc.id}
            className="card-calm flex flex-col overflow-hidden"
          >
            {/* Styled document header */}
            <div className="border-b border-border/70 bg-secondary/65 p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
                  <FileText className="size-5" />
                </span>
                <Badge variant="outline" className="bg-card font-mono text-[11px]">
                  {doc.version} · {doc.year}
                </Badge>
              </div>
              <p className="mt-5 text-[11px] font-semibold uppercase tracking-wider text-primary">
                {doc.categoryLabel}
              </p>
              <h3 className="mt-1 line-clamp-2 text-base font-semibold leading-snug text-foreground">
                {doc.title}
              </h3>
            </div>

            <div className="flex flex-1 flex-col p-5">
              <p className="font-mono text-[11px] text-muted-foreground">
                {doc.fileName}
              </p>
              <p className="mt-2 line-clamp-2 flex-1 text-xs leading-relaxed text-muted-foreground">
                {doc.description}
              </p>

              <dl className="mt-4 grid grid-cols-3 gap-2 rounded-lg bg-muted/40 p-3 text-xs">
                <div>
                  <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">
                    Pages
                  </dt>
                  <dd className="mt-0.5 font-mono font-medium text-foreground">
                    {doc.pageCount}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">
                    Size
                  </dt>
                  <dd className="mt-0.5 font-mono font-medium text-foreground">
                    {doc.fileSize}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">
                    Downloads
                  </dt>
                  <dd className="mt-0.5 font-mono font-medium text-foreground">
                    {doc.downloads.toLocaleString()}
                  </dd>
                </div>
              </dl>

              <div className="mt-4 flex items-center justify-between border-t border-border/70 pt-3">
                <div className="flex items-center gap-1.5">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPreviewDoc(doc)}
                  >
                    <Eye className="size-3.5" />
                    Preview
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => void triggerPdfDownload(doc)}
                  >
                    <Download className="size-3.5" />
                  </Button>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    title="Edit title & metadata"
                    onClick={() => openEdit(doc)}
                  >
                    <Pencil className="size-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    title="Delete"
                    onClick={() => setDeleteTarget(doc)}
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

      {/* Upload / Edit Modal */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit Catalogue Metadata" : "Upload PDF Catalogue"}
            </DialogTitle>
            <DialogDescription>
              Metadata maps directly to Convex File Storage when connected.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {!editing && (
              <div className="rounded-lg border border-dashed border-primary/40 bg-secondary/40 p-5 text-center">
                <FileUp className="mx-auto size-6 text-primary" />
                <p className="mt-2 text-xs font-medium text-foreground">
                  PDF file attachment slot (ready for Convex storage upload)
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  Enter document filename and details below to register immediately.
                </p>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="docTitle">Catalogue Title *</Label>
              <Input
                id="docTitle"
                placeholder="Equipora 2027 Master Procurement Catalogue"
                {...register("title")}
              />
              {errors.title && (
                <p className="text-xs text-destructive">{errors.title.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="docDesc">Description *</Label>
              <Textarea id="docDesc" rows={2} {...register("description")} />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="docCat">Division</Label>
                <select
                  id="docCat"
                  {...register("categoryId")}
                  className="h-8 w-full rounded-lg border border-border bg-input px-2.5 text-xs text-foreground outline-none focus:border-ring"
                >
                  <option value="all">All Divisions</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="docFileName">PDF Filename *</Label>
                <Input
                  id="docFileName"
                  className="font-mono text-xs"
                  {...register("fileName")}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="docVersion">Version</Label>
                <Input id="docVersion" {...register("version")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="docYear">Year</Label>
                <Input
                  id="docYear"
                  type="number"
                  {...register("year", { valueAsNumber: true })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="docPages">Pages</Label>
                <Input
                  id="docPages"
                  type="number"
                  {...register("pageCount", { valueAsNumber: true })}
                />
              </div>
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
                {editing ? "Save Changes" : "Add Catalogue"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Preview dialog */}
      <Dialog open={!!previewDoc} onOpenChange={(o) => !o && setPreviewDoc(null)}>
        <DialogContent className="sm:max-w-md">
          {previewDoc && (
            <>
              <DialogHeader>
                <DialogTitle>{previewDoc.title}</DialogTitle>
                <DialogDescription>
                  {previewDoc.fileName} · {previewDoc.fileSize} · {previewDoc.pageCount}{" "}
                  pages
                </DialogDescription>
              </DialogHeader>
              <div className="rounded-lg border border-border bg-secondary/40 p-5 text-sm text-foreground">
                {previewDoc.description}
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setPreviewDoc(null)}>
                  Close
                </Button>
                <a
                  href={`/api/catalogues/${encodeURIComponent(previewDoc.id)}/pdf?inline=1`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Button variant="secondary">
                    <Eye className="size-4" />
                    Open Live PDF
                  </Button>
                </a>
                <Button onClick={() => void triggerPdfDownload(previewDoc)}>
                  <Download className="size-4" />
                  Download
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDeleteDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Delete catalogue?"
        description={`"${deleteTarget?.title ?? ""}" will be removed from both the public downloads page and admin console.`}
        confirmLabel="Delete PDF"
        onConfirm={confirmDelete}
      />
    </div>
  );
}

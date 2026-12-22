"use client";

import { useState } from "react";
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
import { useEquipora } from "@/lib/store";
import type { Catalogue } from "@/lib/types";
import {
  catalogueFormSchema,
  type CatalogueFormValues,
} from "@/lib/validators";

export default function AdminCataloguesPage() {
  const {
    catalogues,
    categories,
    addCatalogue,
    updateCatalogue,
    deleteCatalogue,
    incrementCatalogueDownload,
  } = useEquipora();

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

  const onSubmit = (values: CatalogueFormValues) => {
    const label =
      values.categoryId === "all"
        ? "All Divisions"
        : categories.find((c) => c.id === values.categoryId)?.name ?? "General";

    if (editing) {
      updateCatalogue(editing.id, {
        ...values,
        categoryLabel: label,
      });
      toast.success(`Updated "${values.title}"`);
    } else {
      addCatalogue({
        ...values,
        categoryLabel: label,
        downloadUrl: `/catalogues/${values.fileName}`,
      });
      toast.success(`Uploaded "${values.title}"`);
    }
    setModalOpen(false);
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    deleteCatalogue(deleteTarget.id);
    toast.success(`Deleted "${deleteTarget.title}"`);
    setDeleteTarget(null);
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
                    onClick={() => {
                      incrementCatalogueDownload(doc.id);
                      toast.success(`Downloading ${doc.fileName}`);
                    }}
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
                <Button
                  onClick={() => {
                    incrementCatalogueDownload(previewDoc.id);
                    toast.success(`Downloading ${previewDoc.fileName}`);
                  }}
                >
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

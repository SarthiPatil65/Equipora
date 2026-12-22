"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Download, Eye, FileText, Search, ShieldCheck } from "lucide-react";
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
import { Input } from "@/components/ui/input";
import { useEquipora } from "@/lib/store";
import type { Catalogue } from "@/lib/types";

export default function CataloguesPage() {
  const { catalogues, incrementCatalogueDownload } = useEquipora();
  const [query, setQuery] = useState("");
  const [selectedLabel, setSelectedLabel] = useState("All");
  const [previewDoc, setPreviewDoc] = useState<Catalogue | null>(null);

  const labels = useMemo(
    () => ["All", ...Array.from(new Set(catalogues.map((c) => c.categoryLabel)))],
    [catalogues]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return catalogues.filter((c) => {
      if (selectedLabel !== "All" && c.categoryLabel !== selectedLabel) {
        return false;
      }
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.categoryLabel.toLowerCase().includes(q)
      );
    });
  }, [catalogues, query, selectedLabel]);

  const handleDownload = (doc: Catalogue) => {
    incrementCatalogueDownload(doc.id);
    toast.success(`Downloading ${doc.fileName}`, {
      description: `${doc.fileSize} · ${doc.pageCount} pages`,
    });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <nav aria-label="Breadcrumb" className="mb-3 flex items-center gap-2 text-xs text-muted-foreground">
        <Link href="/" className="hover:text-primary">
          Home
        </Link>
        <span>/</span>
        <span className="font-medium text-foreground">Catalogues</span>
      </nav>

      <div className="border-b border-border pb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          PDF Product Catalogues
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
          Download up-to-date technical specification books, packaging tables, and
          regulatory dossiers for hospital procurement committees.
        </p>
      </div>

      {/* Filters */}
      <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {labels.map((label) => (
            <button
              key={label}
              type="button"
              onClick={() => setSelectedLabel(label)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                selectedLabel === label
                  ? "bg-primary text-primary-foreground"
                  : "border border-border bg-card text-foreground hover:bg-muted"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search catalogues..."
            className="h-9 bg-card pl-9 text-sm"
          />
        </div>
      </div>

      {/* Catalogue cards */}
      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((doc) => (
          <article
            key={doc.id}
            className="flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-xs transition-all hover:border-primary/40 hover:shadow-md"
          >
            {/* Styled document cover thumbnail */}
            <div className="relative flex flex-col justify-between border-b border-border bg-secondary/70 p-6">
              <div className="flex items-center justify-between">
                <span className="inline-flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
                  <FileText className="size-5" />
                </span>
                <Badge variant="outline" className="bg-card font-mono text-[11px]">
                  PDF · {doc.year}
                </Badge>
              </div>
              <div className="mt-8">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-primary">
                  {doc.categoryLabel}
                </p>
                <p className="mt-1 line-clamp-2 text-base font-semibold leading-snug text-foreground">
                  {doc.title}
                </p>
              </div>
            </div>

            <div className="flex flex-1 flex-col p-5">
              <p className="line-clamp-3 flex-1 text-xs leading-relaxed text-muted-foreground">
                {doc.description}
              </p>

              <dl className="mt-4 grid grid-cols-3 gap-2 border-y border-border/70 py-3 text-xs">
                <div>
                  <dt className="text-muted-foreground">Pages</dt>
                  <dd className="mt-0.5 font-mono font-medium text-foreground">
                    {doc.pageCount}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Size</dt>
                  <dd className="mt-0.5 font-mono font-medium text-foreground">
                    {doc.fileSize}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Downloads</dt>
                  <dd className="mt-0.5 font-mono font-medium text-foreground">
                    {doc.downloads.toLocaleString()}
                  </dd>
                </div>
              </dl>

              <div className="mt-4 flex gap-2">
                <Button
                  variant="outline"
                  className="h-9 flex-1"
                  onClick={() => setPreviewDoc(doc)}
                >
                  <Eye className="size-4" />
                  Preview
                </Button>
                <Button
                  className="h-9 flex-1"
                  onClick={() => handleDownload(doc)}
                >
                  <Download className="size-4" />
                  Download
                </Button>
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* Preview dialog */}
      <Dialog open={!!previewDoc} onOpenChange={(o) => !o && setPreviewDoc(null)}>
        <DialogContent className="sm:max-w-lg">
          {previewDoc && (
            <>
              <DialogHeader>
                <DialogTitle>{previewDoc.title}</DialogTitle>
                <DialogDescription>
                  {previewDoc.categoryLabel} · Version {previewDoc.version} ·{" "}
                  {previewDoc.pageCount} pages
                </DialogDescription>
              </DialogHeader>
              <div className="rounded-lg border border-border bg-secondary/50 p-6 text-center">
                <div className="mx-auto flex size-14 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
                  <FileText className="size-7" />
                </div>
                <p className="mt-4 font-mono text-xs text-muted-foreground">
                  {previewDoc.fileName} ({previewDoc.fileSize})
                </p>
                <p className="mt-2 text-sm text-foreground">
                  {previewDoc.description}
                </p>
                <div className="mt-4 inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1 text-xs text-muted-foreground">
                  <ShieldCheck className="size-3.5 text-primary" />
                  Verified specification edition · {previewDoc.year}
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setPreviewDoc(null)}>
                  Close
                </Button>
                <Button onClick={() => handleDownload(previewDoc)}>
                  <Download className="size-4" />
                  Download PDF
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import {
  CheckCircle2,
  Clock,
  FileDown,
  Inbox,
  LogIn,
  MapPin,
  MessageSquareText,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { ConfirmDeleteDialog } from "@/components/shared/confirm-delete-dialog";
import { EnquiryStatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { convexApi } from "@/lib/convex-api";
import { useEquipora } from "@/lib/store";
import type { EnquiryStatus } from "@/lib/types";

const STATUS_STEPS: { key: EnquiryStatus; label: string }[] = [
  { key: "new", label: "New" },
  { key: "contacted", label: "Contacted" },
  { key: "closed", label: "Completed" },
];

function statusIndex(status: EnquiryStatus): number {
  if (status === "new") return 0;
  if (status === "contacted") return 1;
  return 2;
}

export default function MyEnquiriesPage() {
  const { currentBuyer, hydrated } = useEquipora();
  const buyerEmail = currentBuyer?.email?.trim().toLowerCase() ?? "";

  const rows = useQuery(
    convexApi.enquiries.listBuyerEnquiries,
    buyerEmail ? { email: buyerEmail } : "skip"
  );
  const deleteBuyerEnquiry = useMutation(
    convexApi.enquiries.deleteBuyerEnquiry
  );

  const [filter, setFilter] = useState<"all" | EnquiryStatus>("all");
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string;
    referenceCode: string;
  } | null>(null);

  const confirmDelete = async () => {
    if (!deleteTarget || !buyerEmail) return;
    try {
      await deleteBuyerEnquiry({
        enquiryId: deleteTarget.id,
        email: buyerEmail,
      });
      toast.success(`Deleted enquiry ${deleteTarget.referenceCode}`);
      setDeleteTarget(null);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not delete enquiry."
      );
    }
  };

  const enquiries = useMemo(() => rows ?? [], [rows]);

  const counts = useMemo(
    () => ({
      all: enquiries.length,
      new: enquiries.filter((e) => e.status === "new").length,
      contacted: enquiries.filter((e) => e.status === "contacted").length,
      closed: enquiries.filter((e) => e.status === "closed").length,
    }),
    [enquiries]
  );

  const filtered = useMemo(() => {
    if (filter === "all") return enquiries;
    return enquiries.filter((e) => e.status === filter);
  }, [enquiries, filter]);

  if (hydrated && !currentBuyer) {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-20 text-center">
        <div className="flex size-14 items-center justify-center rounded-full bg-secondary text-primary">
          <LogIn className="size-7" />
        </div>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight text-foreground">
          Track Your Procurement Enquiries
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Sign in with your hospital or buyer account to track every quote request
          live from <strong>New → Contacted → Completed</strong> and download quote PDFs.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/login">
            <Button>Sign In</Button>
          </Link>
          <Link href="/signup">
            <Button variant="outline">Create Buyer Account</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      {/* Breadcrumb & Header */}
      <div>
        <nav
          aria-label="Breadcrumb"
          className="mb-3 flex items-center gap-2 text-xs text-muted-foreground"
        >
          <Link href="/" className="hover:text-primary">
            Home
          </Link>
          <span>/</span>
          <span className="font-medium text-foreground">My Enquiries</span>
        </nav>
        <div className="flex flex-col items-start justify-between gap-4 border-b border-border pb-6 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              My Enquiries
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Live order-status tracking for{" "}
              <span className="font-medium text-foreground">
                {currentBuyer?.organisation ?? "your organisation"}
              </span>
              .
            </p>
          </div>
          <Link href="/contact">
            <Button className="h-9">
              <Plus className="size-4" />
              New Enquiry
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Card className="border border-border p-4 shadow-xs ring-0">
          <p className="text-[11px] font-medium text-muted-foreground">Total Sent</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-foreground">
            {counts.all}
          </p>
        </Card>
        <Card className="border border-border p-4 shadow-xs ring-0">
          <p className="text-[11px] font-medium text-muted-foreground">New</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-blue-600 dark:text-blue-400">
            {counts.new}
          </p>
        </Card>
        <Card className="border border-border p-4 shadow-xs ring-0">
          <p className="text-[11px] font-medium text-muted-foreground">Contacted</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-amber-600 dark:text-amber-400">
            {counts.contacted}
          </p>
        </Card>
        <Card className="border border-border p-4 shadow-xs ring-0">
          <p className="text-[11px] font-medium text-muted-foreground">Completed</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-primary">
            {counts.closed}
          </p>
        </Card>
      </div>

      {/* Filter pills */}
      <div className="flex flex-wrap gap-1.5">
        {(
          [
            ["all", `All (${counts.all})`],
            ["new", `New (${counts.new})`],
            ["contacted", `Contacted (${counts.contacted})`],
            ["closed", `Completed (${counts.closed})`],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              filter === key
                ? "bg-primary text-primary-foreground"
                : "bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Enquiries list */}
      {filtered.length === 0 ? (
        <Card className="border border-dashed border-border bg-muted/20 p-12 text-center shadow-xs ring-0">
          <Inbox className="mx-auto size-9 text-muted-foreground" />
          <h2 className="mt-3 text-sm font-semibold text-foreground">
            {enquiries.length === 0
              ? "No enquiries submitted yet"
              : "No enquiries match this status"}
          </h2>
          <p className="mx-auto mt-1 max-w-md text-xs text-muted-foreground">
            Submit a quote request from any product page or the Contact form to
            track live status updates right here.
          </p>
          <Link href="/contact" className="mt-5 inline-block">
            <Button size="sm">Submit Procurement Enquiry</Button>
          </Link>
        </Card>
      ) : (
        <div className="space-y-4">
          {filtered.map((enq) => {
            const stepIdx = statusIndex(enq.status);
            return (
              <Card
                key={enq._id}
                className="border border-border shadow-xs ring-0 transition-colors hover:border-primary/35"
              >
                <CardContent className="p-5 sm:p-6">
                  {/* Top row */}
                  <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-semibold text-foreground">
                        {enq.referenceCode}
                      </span>
                      <EnquiryStatusBadge status={enq.status} />
                      <Badge variant="secondary" className="gap-1 text-[11px]">
                        <MapPin className="size-3 text-primary" />
                        {enq.regionName ?? "General Desk"}
                      </Badge>
                    </div>
                    <span className="inline-flex items-center gap-1 font-mono text-xs text-muted-foreground">
                      <Clock className="size-3" />
                      {new Date(enq.createdAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                  </div>

                  {/* Product & message */}
                  <div className="mt-3">
                    {enq.productName && (
                      <p className="text-sm font-medium text-foreground">
                        {enq.productName}
                      </p>
                    )}
                    <p className="mt-1 flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
                      <MessageSquareText className="mt-0.5 size-3.5 shrink-0 text-primary/70" />
                      <span>{enq.message}</span>
                    </p>
                  </div>

                  {/* 3-Step Order Status Tracker */}
                  <div className="mt-5 grid grid-cols-3 gap-2 rounded-xl border border-border bg-muted/25 p-3 sm:p-4">
                    {STATUS_STEPS.map((step, idx) => {
                      const reached = idx <= stepIdx;
                      const current = idx === stepIdx;
                      return (
                        <div key={step.key} className="flex flex-col items-center gap-1.5 text-center">
                          <div className="relative flex w-full items-center justify-center">
                            {idx > 0 && (
                              <div
                                className={`absolute right-1/2 top-1/2 h-0.5 w-full -translate-y-1/2 ${
                                  idx <= stepIdx ? "bg-primary" : "bg-border"
                                }`}
                              />
                            )}
                            <span
                              className={`relative z-10 flex size-7 items-center justify-center rounded-full border text-xs font-semibold transition-colors ${
                                reached
                                  ? "border-primary bg-primary text-primary-foreground"
                                  : "border-border bg-card text-muted-foreground"
                              } ${current ? "ring-4 ring-primary/15" : ""}`}
                            >
                              {reached ? (
                                <CheckCircle2 className="size-3.5" />
                              ) : (
                                idx + 1
                              )}
                            </span>
                          </div>
                          <span
                            className={`text-[11px] font-medium ${
                              reached ? "text-foreground" : "text-muted-foreground"
                            }`}
                          >
                            {step.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Footer: Quote PDF action */}
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs">
                    <span className="text-muted-foreground">
                      {enq.status === "new" &&
                        "Received — awaiting review by your branch manager."}
                      {enq.status === "contacted" &&
                        "Your branch manager is actively handling this enquiry."}
                      {enq.status === "closed" &&
                        "Completed — thank you for choosing Equipora."}
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      {enq.quotePdfUrl ? (
                        <a
                          href={enq.quotePdfUrl}
                          target="_blank"
                          rel="noreferrer"
                        >
                          <Button size="sm" variant="outline" className="h-8 text-xs">
                            <FileDown className="size-3.5 text-primary" />
                            Download Quote PDF
                          </Button>
                        </a>
                      ) : (
                        <span className="text-[11px] text-muted-foreground">
                          Quote PDF pending
                        </span>
                      )}
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          setDeleteTarget({
                            id: enq._id,
                            referenceCode: enq.referenceCode,
                          })
                        }
                        className="h-8 px-2 text-xs text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        aria-label={`Delete enquiry ${enq.referenceCode}`}
                      >
                        <Trash2 className="size-3.5" />
                        Delete
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <ConfirmDeleteDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Delete enquiry?"
        description={`This will permanently remove enquiry ${deleteTarget?.referenceCode ?? ""} from your history and your branch manager's queue.`}
        confirmLabel="Delete Enquiry"
        onConfirm={confirmDelete}
      />
    </div>
  );
}

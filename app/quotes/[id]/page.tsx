"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense } from "react";
import { useQuery } from "convex/react";
import {
  ArrowLeft,
  Building2,
  CalendarDays,
  Check,
  Copy,
  FileText,
  Mail,
  MapPin,
  Phone,
  Printer,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { BrandLogo } from "@/components/shared/brand-logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { convexApi } from "@/lib/convex-api";

function formatINR(value: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value);
}

function QuoteViewInner() {
  const params = useParams<{ id: string }>();
  const quoteId = params?.id ?? "";
  const quote = useQuery(
    convexApi.quotes.getPublicQuote,
    quoteId ? { quoteId } : "skip"
  );
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      toast.success("Quote link copied to clipboard");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Could not copy link");
    }
  };

  if (quote === undefined) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center text-sm text-muted-foreground">
        Loading formal quotation...
      </div>
    );
  }

  if (quote === null) {
    return (
      <div className="mx-auto flex max-w-lg flex-col items-center px-4 py-20 text-center">
        <FileText className="size-10 text-muted-foreground" />
        <h1 className="mt-4 text-xl font-semibold text-foreground">
          Quotation Not Found
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This quote link may be invalid or removed.
        </p>
        <Link href="/" className="mt-6">
          <Button variant="outline">Back to Home</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/30 py-8 print:bg-white print:py-0">
      {/* Action bar (hidden when printing / saving as PDF) */}
      <div className="mx-auto mb-5 flex max-w-3xl flex-wrap items-center justify-between gap-3 px-4 print:hidden">
        <Link
          href="/my-enquiries"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-primary"
        >
          <ArrowLeft className="size-3.5" />
          Back to My Enquiries
        </Link>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleCopy}>
            {copied ? (
              <Check className="size-3.5 text-primary" />
            ) : (
              <Copy className="size-3.5" />
            )}
            {copied ? "Copied" : "Copy Share Link"}
          </Button>
          <Button size="sm" onClick={() => window.print()}>
            <Printer className="size-3.5" />
            Download / Print PDF
          </Button>
        </div>
      </div>

      {/* Formal A4 Quotation Document */}
      <Card className="mx-auto max-w-3xl border border-border bg-white p-8 text-slate-900 shadow-sm ring-0 print:max-w-none print:border-0 print:p-6 print:shadow-none sm:p-10">
        {/* Header */}
        <div className="flex flex-col items-start justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-center">
          <div>
            <BrandLogo href="/" subtitle="HEALTHCARE SUPPLY PROPOSAL" />
            <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
              <MapPin className="size-3.5 text-teal-700" />
              Issued by: <strong className="text-slate-800">{quote.branchName ?? "Equipora HQ"}</strong>
            </p>
          </div>
          <div className="text-left sm:text-right">
            <Badge className="bg-teal-700 font-mono text-[11px] text-white">
              FORMAL QUOTATION
            </Badge>
            <p className="mt-2 font-mono text-lg font-semibold text-slate-900">
              {quote.quoteNumber}
            </p>
            <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500 sm:justify-end">
              <CalendarDays className="size-3.5" />
              Issued:{" "}
              {new Date(quote.createdAt).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
            </p>
            <p className="text-xs font-medium text-amber-700">
              Valid until: {quote.validUntil}
            </p>
          </div>
        </div>

        {/* Buyer Details */}
        <div className="mt-6 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Prepared For
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-slate-900">
            <Building2 className="size-4 text-teal-700" />
            {quote.organisation}
          </p>
          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-slate-600">
            <span>Attn: {quote.buyerName}</span>
            <span className="inline-flex items-center gap-1">
              <Mail className="size-3" />
              {quote.buyerEmail}
            </span>
            <span className="inline-flex items-center gap-1 font-mono">
              <Phone className="size-3" />
              {quote.buyerPhone}
            </span>
          </div>
        </div>

        {/* Itemized Table */}
        <div className="mt-6 overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-y border-slate-300 bg-slate-100 text-[11px] uppercase tracking-wider text-slate-600">
                <th className="px-3 py-2.5 font-semibold">Item Description</th>
                <th className="px-3 py-2.5 font-semibold">MOQ</th>
                <th className="px-3 py-2.5 text-right font-semibold">Unit Price</th>
                <th className="px-3 py-2.5 text-right font-semibold">Qty</th>
                <th className="px-3 py-2.5 text-right font-semibold">Amount</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-slate-200">
                <td className="px-3 py-4 font-medium text-slate-900">
                  {quote.productName}
                </td>
                <td className="px-3 py-4 font-mono text-slate-600">{quote.moq}</td>
                <td className="px-3 py-4 text-right font-mono text-slate-800">
                  {formatINR(quote.unitPrice)}
                </td>
                <td className="px-3 py-4 text-right font-mono text-slate-800">
                  {quote.quantity}
                </td>
                <td className="px-3 py-4 text-right font-mono font-medium text-slate-900">
                  {formatINR(quote.subtotal)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Calculation Summary */}
        <div className="mt-6 flex justify-end">
          <div className="w-full max-w-xs space-y-2 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span className="font-mono">{formatINR(quote.subtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Discount ({quote.discountPercent}%)</span>
              <span className="font-mono text-emerald-700">
                - {formatINR(quote.discountAmount)}
              </span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-2 text-slate-700">
              <span>Taxable Value</span>
              <span className="font-mono">{formatINR(quote.taxableAmount)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>GST ({quote.gstPercent}%)</span>
              <span className="font-mono">{formatINR(quote.gstAmount)}</span>
            </div>
            <div className="flex justify-between border-t-2 border-slate-900 pt-2.5 text-sm font-bold text-slate-900">
              <span>Grand Total</span>
              <span className="font-mono text-teal-700">
                {formatINR(quote.grandTotal)}
              </span>
            </div>
          </div>
        </div>

        {/* Terms / Notes */}
        {quote.notes && (
          <div className="mt-8 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Terms &amp; Notes
            </p>
            <p className="mt-1 whitespace-pre-wrap leading-relaxed text-slate-700">
              {quote.notes}
            </p>
          </div>
        )}

        <div className="mt-8 flex flex-col justify-between gap-2 border-t border-slate-200 pt-4 text-[11px] text-slate-500 sm:flex-row">
          <span>Equipora Medical Equipment Supplier Platform · ISO 13485 Certified</span>
          <span>Computer-generated formal quotation — valid until {quote.validUntil}</span>
        </div>
      </Card>
    </div>
  );
}

export default function QuoteViewPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background" />}>
      <QuoteViewInner />
    </Suspense>
  );
}

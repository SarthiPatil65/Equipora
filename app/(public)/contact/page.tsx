"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  CheckCircle2,
  Clock,
  Mail,
  MapPin,
  Phone,
  Send,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { convexApi } from "@/lib/convex-api";
import { useEquipora } from "@/lib/store";
import {
  enquiryFormSchema,
  type EnquiryFormValues,
} from "@/lib/validators";

function ContactFormInner() {
  const searchParams = useSearchParams();
  const { currentBuyer, submitEnquiry } = useEquipora();
  const categoriesRaw = useQuery(convexApi.categories.listPublicCategories, {});
  const categories = (categoriesRaw ?? []).map((c) => ({
    id: c._id,
    slug: c.slug,
    name: c.name,
  }));
  const activeRegions = useQuery(convexApi.auth.listPublicActiveRegions, {});
  const submitPublicEnquiry = useMutation(
    convexApi.enquiries.submitPublicEnquiry
  );
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [routedBranch, setRoutedBranch] = useState<string | null>(null);

  const preselectedProduct = searchParams.get("product") ?? "";
  const preselectedCategory = searchParams.get("category") ?? "";
  const rawVolume = searchParams.get("volume") ?? "";
  const preselectedVolume =
    rawVolume ||
    preselectedProduct.match(/Qty:\s*([^)]+)/i)?.[1]?.trim() ||
    "";

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<EnquiryFormValues>({
    resolver: zodResolver(enquiryFormSchema),
    defaultValues: {
      fullName: currentBuyer?.fullName ?? "",
      role: currentBuyer?.role ?? "",
      organisation: currentBuyer?.organisation ?? "",
      email: currentBuyer?.email ?? "",
      phone: currentBuyer?.phone ?? "",
      categorySlug: preselectedCategory,
      productName: preselectedProduct,
      estimatedVolume: preselectedVolume,
      regionName: currentBuyer?.regionName ?? "",
      pincode: "",
      message: preselectedProduct
        ? `We would like to request institutional pricing, MOQ details, and ISO compliance certificates for ${preselectedProduct}.`
        : "",
    },
  });

  const onSubmit = async (values: EnquiryFormValues) => {
    const selectedBranch = (activeRegions ?? []).find(
      (r) => r.name.toLowerCase() === (values.regionName ?? "").trim().toLowerCase()
    );

    const effectiveRegionName =
      values.regionName?.trim() || currentBuyer?.regionName?.trim() || undefined;

    let referenceCode = "";
    let matchedBranchName: string | null = null;

    try {
      const res = await submitPublicEnquiry({
        fullName: values.fullName,
        role: values.role || undefined,
        organisation: values.organisation,
        email: values.email,
        phone: values.phone,
        categorySlug: values.categorySlug || undefined,
        productName: values.productName || undefined,
        estimatedVolume: values.estimatedVolume || undefined,
        regionId: selectedBranch?._id,
        regionName: effectiveRegionName,
        pincode: values.pincode?.trim() || undefined,
        message: values.message,
      });
      referenceCode = res.referenceCode;
      matchedBranchName = res.routedRegionName;
    } catch {
      // Fallback to local store record if Convex backend is unreachable
      const created = submitEnquiry({
        fullName: values.fullName,
        role: values.role || undefined,
        organisation: values.organisation,
        email: values.email,
        phone: values.phone,
        categorySlug: values.categorySlug || undefined,
        productName: values.productName || undefined,
        estimatedVolume: values.estimatedVolume || undefined,
        message: values.message,
      });
      referenceCode = created.referenceCode;
    }

    setSubmittedRef(referenceCode);
    setRoutedBranch(matchedBranchName);
    toast.success("Procurement enquiry submitted", {
      description: matchedBranchName
        ? `Ref: ${referenceCode} · Routed to ${matchedBranchName} manager`
        : `Reference ID: ${referenceCode}`,
    });
    reset();
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <nav aria-label="Breadcrumb" className="mb-3 flex items-center gap-2 text-xs text-muted-foreground">
        <Link href="/" className="hover:text-primary">
          Home
        </Link>
        <span>/</span>
        <span className="font-medium text-foreground">Contact &amp; Enquiry</span>
      </nav>

      <div className="border-b border-border pb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Submit a Procurement Enquiry
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
          Connect directly with Equipora&apos;s institutional sales desk for bulk
          pricing, annual rate contracts, sample boxes, or regulatory dossiers.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left info column */}
        <div className="space-y-4 lg:col-span-4">
          <Card className="border border-border shadow-xs ring-0">
            <CardHeader>
              <CardTitle className="text-base">Procurement Desk</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-secondary text-primary">
                  <Mail className="size-4" />
                </span>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Email</p>
                  <p className="font-medium text-foreground">
                    procurement@equipora.health
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-secondary text-primary">
                  <Phone className="size-4" />
                </span>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Phone</p>
                  <p className="font-mono text-sm font-medium text-foreground">
                    +1 (312) 555-0180
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-secondary text-primary">
                  <MapPin className="size-4" />
                </span>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    Headquarters
                  </p>
                  <p className="text-foreground">
                    420 MedTech Parkway, Suite 300
                    <br />
                    Chicago, IL 60611
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-secondary text-primary">
                  <Clock className="size-4" />
                </span>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    Business Hours
                  </p>
                  <p className="text-foreground">Mon–Fri, 8:00 AM – 6:00 PM CST</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="rounded-xl border border-primary/20 bg-secondary/60 p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              Response SLA
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-foreground">
              All verified hospital, pharmacy, and distributor enquiries receive a
              formal response with lead times within <strong>1 business day</strong>.
            </p>
          </div>
        </div>

        {/* Right form column */}
        <div className="lg:col-span-8">
          <Card className="border border-border shadow-xs ring-0">
            <CardContent className="p-6 sm:p-8">
              {submittedRef ? (
                <div className="flex flex-col items-center py-10 text-center">
                  <div className="flex size-14 items-center justify-center rounded-full bg-secondary text-primary">
                    <CheckCircle2 className="size-8" />
                  </div>
                  <h2 className="mt-4 text-xl font-semibold text-foreground">
                    Enquiry Received
                  </h2>
                  <p className="mt-2 max-w-md text-sm text-muted-foreground">
                    {routedBranch ? (
                      <>
                        Your procurement request was automatically routed to the{" "}
                        <strong className="text-foreground">{routedBranch}</strong>{" "}
                        branch manager for faster response.
                      </>
                    ) : (
                      <>
                        Your procurement request has been logged in our system. Our
                        account specialist will follow up shortly.
                      </>
                    )}
                  </p>
                  <div className="mt-4 rounded-md border border-border bg-muted px-4 py-2 font-mono text-sm font-medium text-foreground">
                    Ref: {submittedRef}
                  </div>
                  <div className="mt-6 flex flex-wrap gap-3">
                    <Button
                      onClick={() => {
                        setSubmittedRef(null);
                        setRoutedBranch(null);
                      }}
                    >
                      Submit Another Enquiry
                    </Button>
                    <Link href="/products">
                      <Button variant="outline">Browse Products</Button>
                    </Link>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="fullName">Full Name *</Label>
                      <Input
                        id="fullName"
                        placeholder="Dr. Ananya Rao"
                        {...register("fullName")}
                      />
                      {errors.fullName && (
                        <p className="text-xs text-destructive">
                          {errors.fullName.message}
                        </p>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="role">Role / Title</Label>
                      <Input
                        id="role"
                        placeholder="Head of Procurement"
                        {...register("role")}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="organisation">Hospital / Organisation *</Label>
                      <Input
                        id="organisation"
                        placeholder="Meridian MedCenter"
                        {...register("organisation")}
                      />
                      {errors.organisation && (
                        <p className="text-xs text-destructive">
                          {errors.organisation.message}
                        </p>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="email">Work Email *</Label>
                      <Input
                        id="email"
                        type="email"
                        placeholder="procurement@hospital.org"
                        {...register("email")}
                      />
                      {errors.email && (
                        <p className="text-xs text-destructive">
                          {errors.email.message}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="phone">Phone Number *</Label>
                      <Input
                        id="phone"
                        placeholder="+1 (312) 555-0194"
                        {...register("phone")}
                      />
                      {errors.phone && (
                        <p className="text-xs text-destructive">
                          {errors.phone.message}
                        </p>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="categorySlug">Product Category</Label>
                      <select
                        id="categorySlug"
                        {...register("categorySlug")}
                        className="h-8 w-full rounded-lg border border-border bg-input px-2.5 text-sm text-foreground outline-none focus:border-ring focus:ring-2 focus:ring-ring/30"
                      >
                        <option value="">Select category (optional)</option>
                        {categories.map((cat) => (
                          <option key={cat.id} value={cat.slug}>
                            {cat.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="regionName">District / Branch</Label>
                      {activeRegions && activeRegions.length > 0 ? (
                        <select
                          id="regionName"
                          {...register("regionName")}
                          className="h-8 w-full rounded-lg border border-border bg-input px-2.5 text-sm text-foreground outline-none focus:border-ring focus:ring-2 focus:ring-ring/30"
                        >
                          <option value="">Auto-detect or select branch...</option>
                          {activeRegions.map((r) => (
                            <option key={r._id} value={r.name}>
                              {r.name}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <Input
                          id="regionName"
                          placeholder="e.g., Kolhapur, Satara, Sangli"
                          {...register("regionName")}
                        />
                      )}
                      <p className="text-[11px] text-muted-foreground">
                        Routes your lead directly to the local branch manager.
                      </p>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="pincode">Pincode (optional)</Label>
                      <Input
                        id="pincode"
                        placeholder="e.g., 416001"
                        className="font-mono"
                        {...register("pincode")}
                      />
                      {errors.pincode && (
                        <p className="text-xs text-destructive">
                          {errors.pincode.message}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="productName">Product Reference</Label>
                      <Input
                        id="productName"
                        placeholder="e.g., 10 mL Luer-Lock Syringe"
                        {...register("productName")}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="estimatedVolume">Estimated Volume</Label>
                      <Input
                        id="estimatedVolume"
                        placeholder="e.g., 100 cartons / quarter"
                        {...register("estimatedVolume")}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="message">Requirement Details *</Label>
                    <Textarea
                      id="message"
                      rows={5}
                      placeholder="Share quantities, preferred delivery timeline, required ISO/CE certificates, or tender deadline..."
                      {...register("message")}
                    />
                    {errors.message && (
                      <p className="text-xs text-destructive">
                        {errors.message.message}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col-reverse items-start justify-between gap-3 border-t border-border pt-5 sm:flex-row sm:items-center">
                    <p className="text-xs text-muted-foreground">
                      No payment details are collected online.
                    </p>
                    <Button
                      type="submit"
                      size="lg"
                      disabled={isSubmitting}
                      className="h-10 w-full px-6 sm:w-auto"
                    >
                      <Send className="size-4" />
                      {isSubmitting ? "Submitting..." : "Submit Enquiry"}
                    </Button>
                  </div>
                </form>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default function ContactPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-12" />}>
      <ContactFormInner />
    </Suspense>
  );
}

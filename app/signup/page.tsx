"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";
import { BrandLogo } from "@/components/shared/brand-logo";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { convexApi } from "@/lib/convex-api";
import { useEquipora } from "@/lib/store";
import { buyerSignupSchema, type BuyerSignupValues } from "@/lib/validators";

export default function BuyerSignupPage() {
  const router = useRouter();
  const { signupBuyer } = useEquipora();
  const activeRegions = useQuery(convexApi.auth.listPublicActiveRegions, {});
  const submitBuyerVerification = useMutation(
    convexApi.buyers.submitBuyerVerification
  );
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [createdEmail, setCreatedEmail] = useState<string | null>(null);
  const [createdRegion, setCreatedRegion] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<BuyerSignupValues>({
    resolver: zodResolver(buyerSignupSchema),
    defaultValues: {
      fullName: "",
      organisation: "",
      orgType: "hospital",
      licenseNumber: "",
      regionName: "",
      role: "",
      email: "",
      phone: "",
      password: "",
      confirmPassword: "",
    },
  });

  const onSubmit = async (values: BuyerSignupValues) => {
    setAuthError(null);
    const res = await signupBuyer({
      fullName: values.fullName,
      organisation: values.organisation,
      orgType: values.orgType,
      licenseNumber: values.licenseNumber,
      regionName: values.regionName,
      role: values.role,
      email: values.email,
      phone: values.phone,
      password: values.password,
    });
    if (!res.ok) {
      setAuthError(res.error ?? "Could not create account.");
      return;
    }

    // Route the verification request to the selected branch's Regional Manager in Convex
    try {
      await submitBuyerVerification({
        fullName: values.fullName,
        organisation: values.organisation,
        orgType: values.orgType,
        licenseNumber: values.licenseNumber,
        regionName: values.regionName,
        role: values.role,
        email: values.email,
        phone: values.phone,
      });
    } catch {
      // If email already exists in Convex verification queue, keep local signup UX smooth
    }

    setCreatedEmail(values.email);
    setCreatedRegion(values.regionName);
    toast.success(
      `Verification request sent to ${values.regionName} branch manager`
    );
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <BrandLogo href="/" />
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
          >
            <ArrowLeft className="size-4" />
            Back to home
          </Link>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <Card className="w-full max-w-lg border border-border shadow-md ring-0">
          {createdEmail ? (
            <CardContent className="flex flex-col items-center p-8 text-center">
              <div className="flex size-14 items-center justify-center rounded-full bg-secondary text-primary">
                <CheckCircle2 className="size-8" />
              </div>
              <h1 className="mt-4 text-xl font-semibold text-foreground">
                Access Request Submitted
              </h1>
              <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
                Your account for{" "}
                <span className="font-mono text-foreground">{createdEmail}</span>{" "}
                has been routed to the{" "}
                <strong className="text-foreground">
                  {createdRegion || "selected"}
                </strong>{" "}
                branch manager. They will review your GSTIN / Drug License and
                approve your institutional buyer access.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Button onClick={() => router.push("/products")}>
                  Check Access Status
                </Button>
                <Link href="/catalogues">
                  <Button variant="outline">Browse Catalogues</Button>
                </Link>
              </div>
            </CardContent>
          ) : (
            <>
              <CardHeader className="space-y-2 pb-2">
                <div className="flex size-10 items-center justify-center rounded-lg bg-secondary text-primary">
                  <UserPlus className="size-5" />
                </div>
                <CardTitle className="text-xl font-semibold tracking-tight">
                  Request Buyer Account
                </CardTitle>
                <CardDescription>
                  Register your hospital, clinic, or procurement team to gain
                  access to our full product catalogue.
                </CardDescription>
              </CardHeader>

              <CardContent className="pt-4">
                {authError && (
                  <div
                    role="alert"
                    className="mb-4 flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-xs text-destructive"
                  >
                    <AlertCircle className="size-4 shrink-0" />
                    <span>{authError}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="fullName">Full Name *</Label>
                      <Input
                        id="fullName"
                        placeholder="Dr. Sarah Chen"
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
                        placeholder="Procurement Officer"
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
                      <Label htmlFor="regionName">Branch / Region *</Label>
                      {activeRegions && activeRegions.length > 0 ? (
                        <select
                          id="regionName"
                          {...register("regionName")}
                          className="h-8 w-full rounded-lg border border-border bg-input px-2.5 text-sm text-foreground outline-none focus:border-ring"
                        >
                          <option value="">Select your branch...</option>
                          {activeRegions.map((r) => (
                            <option key={r._id} value={r.name}>
                              {r.name}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <Input
                          id="regionName"
                          placeholder="e.g., Kolhapur, Satara, Pune"
                          {...register("regionName")}
                        />
                      )}
                      {errors.regionName && (
                        <p className="text-xs text-destructive">
                          {errors.regionName.message}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="orgType">Organisation Type *</Label>
                      <select
                        id="orgType"
                        {...register("orgType")}
                        className="h-8 w-full rounded-lg border border-border bg-input px-2.5 text-sm text-foreground outline-none focus:border-ring"
                      >
                        <option value="hospital">Hospital</option>
                        <option value="clinic">Clinic</option>
                        <option value="pharmacy">Pharmacy / Medical Store</option>
                        <option value="diagnostic_lab">Diagnostic Lab</option>
                        <option value="distributor">Distributor</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="licenseNumber">GSTIN / License No. *</Label>
                      <Input
                        id="licenseNumber"
                        placeholder="27ABCDE1234F1Z5 or 20B/21B"
                        className="font-mono text-xs uppercase"
                        {...register("licenseNumber")}
                      />
                      {errors.licenseNumber && (
                        <p className="text-xs text-destructive">
                          {errors.licenseNumber.message}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="signupEmail">Work Email *</Label>
                      <Input
                        id="signupEmail"
                        type="email"
                        autoComplete="email"
                        placeholder="name@hospital.org"
                        {...register("email")}
                      />
                      {errors.email && (
                        <p className="text-xs text-destructive">
                          {errors.email.message}
                        </p>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="phone">Phone (optional)</Label>
                      <Input
                        id="phone"
                        placeholder="+1 (312) 555-0199"
                        {...register("phone")}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="signupPassword">Password *</Label>
                      <div className="relative">
                        <Input
                          id="signupPassword"
                          type={showPassword ? "text" : "password"}
                          autoComplete="new-password"
                          placeholder="Min. 6 characters"
                          className="pr-9"
                          {...register("password")}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          aria-label={showPassword ? "Hide password" : "Show password"}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        >
                          {showPassword ? (
                            <EyeOff className="size-4" />
                          ) : (
                            <Eye className="size-4" />
                          )}
                        </button>
                      </div>
                      {errors.password && (
                        <p className="text-xs text-destructive">
                          {errors.password.message}
                        </p>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="confirmPassword">Confirm Password *</Label>
                      <Input
                        id="confirmPassword"
                        type={showPassword ? "text" : "password"}
                        autoComplete="new-password"
                        placeholder="Re-enter password"
                        {...register("confirmPassword")}
                      />
                      {errors.confirmPassword && (
                        <p className="text-xs text-destructive">
                          {errors.confirmPassword.message}
                        </p>
                      )}
                    </div>
                  </div>

                  <Button
                    type="submit"
                    size="lg"
                    disabled={isSubmitting}
                    className="h-10 w-full font-medium"
                  >
                    {isSubmitting ? "Creating account..." : "Create Account & Request Access"}
                  </Button>
                </form>

                <p className="mt-5 text-center text-xs text-muted-foreground">
                  Already have an approved account?{" "}
                  <Link href="/login" className="font-medium text-primary hover:underline">
                    Sign in
                  </Link>
                </p>
              </CardContent>
            </>
          )}
        </Card>
      </main>
    </div>
  );
}

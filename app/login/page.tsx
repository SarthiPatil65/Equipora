"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  LockKeyhole,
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
import { authClient } from "@/lib/auth-client";
import { useEquipora } from "@/lib/store";
import { buyerLoginSchema, type BuyerLoginValues } from "@/lib/validators";

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { currentBuyer, hydrated, loginBuyer } = useEquipora();
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const nextUrl = searchParams.get("next") || "/products";

  useEffect(() => {
    if (hydrated && currentBuyer?.hasAccess) {
      router.replace(nextUrl);
    }
  }, [hydrated, currentBuyer, nextUrl, router]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<BuyerLoginValues>({
    resolver: zodResolver(buyerLoginSchema),
    defaultValues: { email: "", password: "", regionName: "" },
  });

  const onSubmit = async (values: BuyerLoginValues) => {
    setAuthError(null);
    const email = values.email.trim().toLowerCase();

    // Authenticate with Better Auth (server-side session + hashed password)
    const { data, error } = await authClient.signIn.email({
      email,
      password: values.password,
    });

    if (error) {
      // Fallback: if this buyer exists in legacy localStorage store, let them sign in
      const legacy = await loginBuyer(email, values.password);
      if (!legacy.ok) {
        setAuthError(error.message || legacy.error || "Invalid email or password.");
        return;
      }
      if (legacy.user?.hasAccess) {
        const regionSuffix = values.regionName
          ? `?region=${encodeURIComponent(values.regionName)}`
          : legacy.user.regionName
            ? `?region=${encodeURIComponent(legacy.user.regionName)}`
            : "";
        toast.success(`Welcome back, ${legacy.user.fullName}`);
        router.replace(nextUrl === "/products" ? `/products${regionSuffix}` : nextUrl);
      } else {
        toast.info("Signed in — account access pending admin approval");
        router.replace("/products");
      }
      return;
    }

    // Keep local UI context synced if buyer exists in store
    await loginBuyer(email, values.password).catch(() => {});

    const regionSuffix = values.regionName
      ? `?region=${encodeURIComponent(values.regionName)}`
      : "";
    toast.success(`Welcome back, ${data?.user?.name || email}`);
    router.replace(nextUrl === "/products" ? `/products${regionSuffix}` : nextUrl);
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
        <Card className="w-full max-w-md border border-border shadow-md ring-0">
          <CardHeader className="space-y-2 pb-2">
            <div className="flex size-10 items-center justify-center rounded-lg bg-secondary text-primary">
              <LockKeyhole className="size-5" />
            </div>
            <CardTitle className="text-xl font-semibold tracking-tight">
              Sign in to view all products
            </CardTitle>
            <CardDescription>
              Access our complete medical equipment catalogue, technical spec
              sheets, and institutional procurement options.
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
              <div className="space-y-1.5">
                <Label htmlFor="loginEmail">Work Email</Label>
                <Input
                  id="loginEmail"
                  type="email"
                  autoComplete="email"
                  placeholder="buyer@hospital.org"
                  {...register("email")}
                />
                {errors.email && (
                  <p className="text-xs text-destructive">{errors.email.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="loginPassword">Password</Label>
                <div className="relative">
                  <Input
                    id="loginPassword"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Enter your password"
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
                <Label htmlFor="loginRegionName">Region / City (optional)</Label>
                <Input
                  id="loginRegionName"
                  placeholder="Enter your region or city"
                  {...register("regionName")}
                />
              </div>

              <Button
                type="submit"
                size="lg"
                disabled={isSubmitting}
                className="h-10 w-full font-medium"
              >
                {isSubmitting ? "Signing in..." : "Sign In"}
              </Button>
            </form>

            <p className="mt-5 text-center text-xs text-muted-foreground">
              Need access for your hospital or organisation?{" "}
              <Link href="/signup" className="font-medium text-primary hover:underline">
                Create an account
              </Link>
            </p>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

export default function BuyerLoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background" />}>
      <LoginFormInner />
    </Suspense>
  );
}

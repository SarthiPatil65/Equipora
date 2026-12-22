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
  KeyRound,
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
import { setStoredSessionToken } from "@/lib/device";
import {
  accessLoginSchema,
  requestAccessSchema,
  type AccessLoginValues,
  type RequestAccessValues,
} from "@/lib/validators-auth";

function formatAuthError(err: unknown): string {
  const raw = err instanceof Error ? err.message : "";
  const match = raw.match(/ConvexError:\s*(.+?)(?:\s+at handler|\s+Called by client|$)/);
  if (match?.[1]) return match[1].trim();
  return raw || "Invalid credentials or account awaiting Super Admin approval.";
}

export default function AdminAndManagerAccessPage() {
  const router = useRouter();
  const [tab, setTab] = useState<"signin" | "request">("signin");
  const [showKey, setShowKey] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedMsg, setSubmittedMsg] = useState<string | null>(null);

  const publicRegions = useQuery(convexApi.auth.listPublicActiveRegions, {});
  const loginWithAccessKey = useMutation(convexApi.auth.loginWithAccessKey);
  const requestManagerAccess = useMutation(convexApi.auth.requestManagerAccess);

  const loginForm = useForm<AccessLoginValues>({
    resolver: zodResolver(accessLoginSchema),
    defaultValues: { username: "", accessKey: "", regionId: "" },
  });

  const requestForm = useForm<RequestAccessValues>({
    resolver: zodResolver(requestAccessSchema),
    defaultValues: {
      fullName: "",
      username: "",
      regionId: "",
      mobileNumber: "",
      accessKey: "",
      confirmAccessKey: "",
    },
  });

  const onLogin = async (values: AccessLoginValues) => {
    setErrorMsg(null);
    try {
      const res = await loginWithAccessKey({
        username: values.username,
        accessKey: values.accessKey,
        regionId: values.regionId || undefined,
      });
      if (res.status === "error") {
        setErrorMsg(res.message);
        return;
      }
      setStoredSessionToken(res.sessionToken);
      toast.success(`Welcome back, ${res.user.fullName}`);

      if (res.selectedRegionId) {
        router.replace(`/regional?region=${encodeURIComponent(res.selectedRegionId)}`);
      } else if (res.user.role === "super_admin") {
        router.replace("/admin");
      } else {
        router.replace("/regional");
      }
    } catch (err) {
      setErrorMsg(formatAuthError(err));
    }
  };

  const onRequest = async (values: RequestAccessValues) => {
    setErrorMsg(null);
    setSubmittedMsg(null);
    try {
      const res = await requestManagerAccess({
        fullName: values.fullName,
        username: values.username,
        regionId: values.regionId,
        mobileNumber: values.mobileNumber || undefined,
        accessKey: values.accessKey,
      });
      setSubmittedMsg(res.message);
      toast.success("Access request submitted for Admin approval");
      requestForm.reset();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not submit access request."
      );
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <BrandLogo href="/" subtitle="ADMIN & REGIONAL ACCESS" />
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
          >
            <ArrowLeft className="size-4" />
            Back to public site
          </Link>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <Card className="w-full max-w-md border border-border shadow-md ring-0">
          {/* Tab switcher */}
          <div className="grid grid-cols-2 border-b border-border bg-muted/40 p-1">
            <button
              type="button"
              onClick={() => {
                setTab("signin");
                setErrorMsg(null);
                setSubmittedMsg(null);
              }}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-all ${
                tab === "signin"
                  ? "bg-card text-primary shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <KeyRound className="size-3.5" />
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setTab("request");
                setErrorMsg(null);
                setSubmittedMsg(null);
              }}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-all ${
                tab === "request"
                  ? "bg-card text-primary shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <UserPlus className="size-3.5" />
              Request Access
            </button>
          </div>

          <CardHeader className="space-y-1.5 pb-2">
            <CardTitle className="text-xl font-semibold tracking-tight">
              {tab === "signin"
                ? "Sign in with Access Key"
                : "Request District Manager Access"}
            </CardTitle>
            <CardDescription>
              {tab === "signin"
                ? "Enter your username and secret access key. Managers route straight to their assigned district."
                : "Choose your username and your own secret key. Once approved by the Admin, you can sign in immediately."}
            </CardDescription>
          </CardHeader>

          <CardContent className="pt-3">
            {errorMsg && (
              <div
                role="alert"
                className="mb-4 flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-xs text-destructive"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {submittedMsg ? (
              <div className="flex flex-col items-center py-6 text-center">
                <div className="flex size-12 items-center justify-center rounded-full bg-secondary text-primary">
                  <CheckCircle2 className="size-6" />
                </div>
                <p className="mt-3 text-sm font-medium text-foreground">
                  Request Pending Approval
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                  {submittedMsg}
                </p>
                <Button
                  className="mt-5"
                  variant="outline"
                  onClick={() => {
                    setSubmittedMsg(null);
                    setTab("signin");
                  }}
                >
                  Back to Sign In
                </Button>
              </div>
            ) : tab === "signin" ? (
              <form
                onSubmit={loginForm.handleSubmit(onLogin)}
                className="space-y-4"
                noValidate
              >
                <div className="space-y-1.5">
                  <Label htmlFor="loginUsername">Username</Label>
                  <Input
                    id="loginUsername"
                    placeholder="MGR-KOL-001"
                    className="font-mono uppercase"
                    autoComplete="username"
                    {...loginForm.register("username")}
                  />
                  {loginForm.formState.errors.username && (
                    <p className="text-xs text-destructive">
                      {loginForm.formState.errors.username.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="loginKey">Secret Access Key</Label>
                  <div className="relative">
                    <Input
                      id="loginKey"
                      type={showKey ? "text" : "password"}
                      placeholder="Enter your secret key"
                      className="pr-9 font-mono"
                      autoComplete="current-password"
                      {...loginForm.register("accessKey")}
                    />
                    <button
                      type="button"
                      onClick={() => setShowKey((v) => !v)}
                      aria-label={showKey ? "Hide key" : "Show key"}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showKey ? (
                        <EyeOff className="size-4" />
                      ) : (
                        <Eye className="size-4" />
                      )}
                    </button>
                  </div>
                  {loginForm.formState.errors.accessKey && (
                    <p className="text-xs text-destructive">
                      {loginForm.formState.errors.accessKey.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="loginRegion">Region / Branch</Label>
                  <select
                    id="loginRegion"
                    {...loginForm.register("regionId")}
                    className="h-9 w-full rounded-lg border border-border bg-input px-2.5 text-sm text-foreground outline-none focus:border-ring"
                  >
                    <option value="">All Regions (Super Admin)</option>
                    {(publicRegions ?? []).map((r) => (
                      <option key={r._id} value={r._id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </div>

                <Button
                  type="submit"
                  size="lg"
                  disabled={loginForm.formState.isSubmitting}
                  className="h-10 w-full font-medium"
                >
                  {loginForm.formState.isSubmitting ? "Signing in..." : "Sign In"}
                </Button>
              </form>
            ) : (
              <form
                onSubmit={requestForm.handleSubmit(onRequest)}
                className="space-y-3.5"
                noValidate
              >
                <div className="space-y-1.5">
                  <Label htmlFor="reqName">Full Name *</Label>
                  <Input
                    id="reqName"
                    placeholder="Amit Patil"
                    {...requestForm.register("fullName")}
                  />
                  {requestForm.formState.errors.fullName && (
                    <p className="text-xs text-destructive">
                      {requestForm.formState.errors.fullName.message}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="reqUsername">Desired Username *</Label>
                    <Input
                      id="reqUsername"
                      placeholder="MGR-KOL-001"
                      className="font-mono uppercase"
                      {...requestForm.register("username")}
                    />
                    {requestForm.formState.errors.username && (
                      <p className="text-xs text-destructive">
                        {requestForm.formState.errors.username.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="reqDistrict">District / Region *</Label>
                    <select
                      id="reqDistrict"
                      disabled={publicRegions === undefined || publicRegions.length === 0}
                      {...requestForm.register("regionId")}
                      className="h-8 w-full rounded-lg border border-border bg-input px-2.5 text-sm text-foreground outline-none focus:border-ring disabled:cursor-not-allowed disabled:opacity-70"
                    >
                      <option value="">
                        {publicRegions === undefined
                          ? "Loading regions..."
                          : publicRegions.length === 0
                            ? "No regions registered yet"
                            : "Select district..."}
                      </option>
                      {(publicRegions ?? []).map((r) => (
                        <option key={r._id} value={r._id}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                    {publicRegions !== undefined && publicRegions.length === 0 && (
                      <p className="text-[11px] leading-snug text-amber-700 dark:text-amber-400">
                        No branches have been added yet. Ask your Super Admin to
                        create a branch under <strong>Admin → Regions</strong> first.
                      </p>
                    )}
                    {requestForm.formState.errors.regionId && (
                      <p className="text-xs text-destructive">
                        {requestForm.formState.errors.regionId.message}
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="reqMobile">Mobile Number (contact only, optional)</Label>
                  <Input
                    id="reqMobile"
                    placeholder="+919876543210"
                    className="font-mono"
                    {...requestForm.register("mobileNumber")}
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="reqKey">Secret Access Key *</Label>
                    <Input
                      id="reqKey"
                      type={showKey ? "text" : "password"}
                      placeholder="Min. 8 chars"
                      className="font-mono"
                      {...requestForm.register("accessKey")}
                    />
                    {requestForm.formState.errors.accessKey && (
                      <p className="text-xs text-destructive">
                        {requestForm.formState.errors.accessKey.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="reqKeyConfirm">Confirm Key *</Label>
                    <Input
                      id="reqKeyConfirm"
                      type={showKey ? "text" : "password"}
                      placeholder="Re-enter key"
                      className="font-mono"
                      {...requestForm.register("confirmAccessKey")}
                    />
                    {requestForm.formState.errors.confirmAccessKey && (
                      <p className="text-xs text-destructive">
                        {requestForm.formState.errors.confirmAccessKey.message}
                      </p>
                    )}
                  </div>
                </div>

                <Button
                  type="submit"
                  size="lg"
                  disabled={requestForm.formState.isSubmitting}
                  className="h-10 w-full font-medium"
                >
                  {requestForm.formState.isSubmitting
                    ? "Submitting..."
                    : "Submit Access Request"}
                </Button>
              </form>
            )}

            <p className="mt-5 rounded-md border border-border/70 bg-muted/40 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
              Zero SMS, zero secret sharing. Keys are stored only as salted
              SHA-256 hashes with 5-attempt lockout protection.
            </p>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

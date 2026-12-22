"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import {
  Camera,
  Clock,
  LogIn,
  Save,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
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
import type { OrgType } from "@/lib/types";

export default function BuyerProfilePage() {
  const { currentBuyer, hydrated, updateBuyerProfile } = useEquipora();
  const activeRegions = useQuery(convexApi.auth.listPublicActiveRegions, {});
  const buyerStatus = useQuery(
    convexApi.buyers.getBuyerStatusByEmail,
    currentBuyer?.email ? { email: currentBuyer.email } : "skip"
  );
  const isVerified = buyerStatus
    ? buyerStatus.hasAccess || buyerStatus.verificationStatus === "verified"
    : Boolean(currentBuyer?.hasAccess);
  const updateConvexProfile = useMutation(
    convexApi.buyers.updateBuyerProfileByEmail
  );

  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState("");
  const [phone, setPhone] = useState("");
  const [organisation, setOrganisation] = useState("");
  const [orgType, setOrgType] = useState<OrgType>("hospital");
  const [licenseNumber, setLicenseNumber] = useState("");
  const [regionName, setRegionName] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(undefined);
  const [saving, setSaving] = useState(false);

  // Hydrate form from currentBuyer once loaded
  useEffect(() => {
    if (!currentBuyer) return;
    queueMicrotask(() => {
      setFullName(currentBuyer.fullName);
      setRole(currentBuyer.role ?? "");
      setPhone(currentBuyer.phone ?? "");
      setOrganisation(currentBuyer.organisation);
      setOrgType(currentBuyer.orgType ?? "hospital");
      setLicenseNumber(currentBuyer.licenseNumber ?? "");
      setRegionName(currentBuyer.regionName ?? "");
      setAvatarUrl(currentBuyer.avatarUrl);
    });
  }, [currentBuyer]);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please select a valid image file (PNG, JPG, WebP).");
      return;
    }
    if (file.size > 1.5 * 1024 * 1024) {
      toast.error("Profile photo must be smaller than 1.5 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setAvatarUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentBuyer) return;
    if (fullName.trim().length < 2 || organisation.trim().length < 2) {
      toast.error("Full name and organisation name are required.");
      return;
    }
    setSaving(true);
    const patch = {
      fullName: fullName.trim(),
      role: role.trim() || undefined,
      phone: phone.trim() || undefined,
      organisation: organisation.trim(),
      orgType,
      licenseNumber: licenseNumber.trim().toUpperCase(),
      regionName: regionName.trim(),
      avatarUrl,
    };

    updateBuyerProfile(patch);

    try {
      await updateConvexProfile({
        email: currentBuyer.email,
        fullName: patch.fullName,
        organisation: patch.organisation,
        orgType: patch.orgType,
        licenseNumber: patch.licenseNumber,
        regionName: patch.regionName,
        role: patch.role,
        phone: patch.phone,
        avatarUrl: patch.avatarUrl,
      });
    } catch {
      // Keep local update active even if Convex buyer record isn't present yet
    }

    toast.success("Profile settings saved");
    setSaving(false);
  };

  if (hydrated && !currentBuyer) {
    return (
      <div className="mx-auto flex max-w-lg flex-col items-center px-4 py-20 text-center">
        <div className="flex size-14 items-center justify-center rounded-full bg-secondary text-primary">
          <LogIn className="size-7" />
        </div>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight text-foreground">
          Sign in to manage your profile
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Update your profile photo, contact details, GSTIN / License No., and
          preferred branch.
        </p>
        <div className="mt-6 flex gap-3">
          <Link href="/login?next=/profile">
            <Button>Sign In</Button>
          </Link>
          <Link href="/signup">
            <Button variant="outline">Create Account</Button>
          </Link>
        </div>
      </div>
    );
  }

  const initials = (currentBuyer?.fullName ?? "U")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div>
        <nav
          aria-label="Breadcrumb"
          className="mb-3 flex items-center gap-2 text-xs text-muted-foreground"
        >
          <Link href="/" className="hover:text-primary">
            Home
          </Link>
          <span>/</span>
          <span className="font-medium text-foreground">Profile Settings</span>
        </nav>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-5">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Profile Settings
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Manage your account photo, organisation info, and default branch.
            </p>
          </div>
          {currentBuyer && (
            <Badge
              variant={isVerified ? "secondary" : "outline"}
              className="gap-1.5 px-3 py-1 text-xs"
            >
              {isVerified ? (
                <>
                  <ShieldCheck className="size-3.5 text-primary" />
                  Verified Buyer
                </>
              ) : (
                <>
                  <Clock className="size-3.5 text-amber-600" />
                  Verification Pending
                </>
              )}
            </Badge>
          )}
        </div>
      </div>

      <Card className="border border-border shadow-xs ring-0">
        <CardHeader>
          <CardTitle className="text-base">Account &amp; Organisation</CardTitle>
          <CardDescription>
            These details are auto-filled whenever you submit a procurement enquiry.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Profile Photo */}
            <div className="flex flex-col items-start gap-4 rounded-xl border border-border bg-muted/30 p-4 sm:flex-row sm:items-center">
              <div className="relative flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-secondary font-semibold text-primary">
                {avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={avatarUrl}
                    alt={fullName || "Profile photo"}
                    className="size-full object-cover"
                  />
                ) : (
                  <span>{initials || "U"}</span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-foreground">Profile Photo</p>
                <p className="text-xs text-muted-foreground">
                  PNG, JPG, or WebP up to 1.5 MB.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-muted">
                  <Camera className="size-3.5 text-primary" />
                  {avatarUrl ? "Change Photo" : "Upload Photo"}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoChange}
                    className="sr-only"
                  />
                </label>
                {avatarUrl && (
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => setAvatarUrl(undefined)}
                    aria-label="Remove profile photo"
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="size-4" />
                  </Button>
                )}
              </div>
            </div>

            {/* Email (read-only) */}
            <div className="space-y-1.5">
              <Label htmlFor="profEmail">Work Email (read-only)</Label>
              <Input
                id="profEmail"
                value={currentBuyer?.email ?? ""}
                disabled
                className="bg-muted/50 font-mono text-xs"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="profName">Full Name *</Label>
                <Input
                  id="profName"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="profRole">Role / Title</Label>
                <Input
                  id="profRole"
                  placeholder="Procurement Officer"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="profOrg">Hospital / Organisation *</Label>
                <Input
                  id="profOrg"
                  value={organisation}
                  onChange={(e) => setOrganisation(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="profPhone">Phone Number</Label>
                <Input
                  id="profPhone"
                  placeholder="+91 98765 43210"
                  className="font-mono"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="profOrgType">Organisation Type</Label>
                <select
                  id="profOrgType"
                  value={orgType}
                  onChange={(e) => setOrgType(e.target.value as OrgType)}
                  className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm text-foreground"
                >
                  <option value="hospital">Hospital</option>
                  <option value="clinic">Clinic</option>
                  <option value="pharmacy">Pharmacy</option>
                  <option value="diagnostic_lab">Diagnostic Lab</option>
                  <option value="distributor">Distributor</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="profLicense">GSTIN / License No.</Label>
                <Input
                  id="profLicense"
                  className="font-mono text-xs uppercase"
                  value={licenseNumber}
                  onChange={(e) => setLicenseNumber(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="profRegion">Branch / Region</Label>
                {activeRegions && activeRegions.length > 0 ? (
                  <select
                    id="profRegion"
                    value={regionName}
                    onChange={(e) => setRegionName(e.target.value)}
                    className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm text-foreground"
                  >
                    <option value="">Select branch...</option>
                    {activeRegions.map((r) => (
                      <option key={r._id} value={r.name}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <Input
                    id="profRegion"
                    value={regionName}
                    onChange={(e) => setRegionName(e.target.value)}
                  />
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-border pt-5">
              <Link href="/">
                <Button type="button" variant="outline">
                  Cancel
                </Button>
              </Link>
              <Button type="submit" disabled={saving}>
                <Save className="size-4" />
                {saving ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

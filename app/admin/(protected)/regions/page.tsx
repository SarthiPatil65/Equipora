"use client";

import { useState, useSyncExternalStore } from "react";
import { useMutation, useQuery } from "convex/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Globe2, Plus, ShieldCheck, Trash2 } from "lucide-react";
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
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { convexApi } from "@/lib/convex-api";
import { getStoredSessionToken } from "@/lib/device";
import {
  createRegionSchema,
  type CreateRegionValues,
} from "@/lib/validators-auth";

const emptySubscribe = () => () => {};

export default function AdminRegionsPage() {
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const sessionToken = useSyncExternalStore(
    emptySubscribe,
    () => getStoredSessionToken() ?? "",
    () => ""
  );

  const sessionData = useQuery(
    convexApi.auth.getCurrentSession,
    sessionToken ? { sessionToken } : "skip"
  );
  const isSuperAdmin = sessionData?.user?.role === "super_admin";

  const overview = useQuery(
    convexApi.dashboard.getSuperAdminOverview,
    sessionToken && isSuperAdmin ? { sessionToken } : "skip"
  );
  const createRegion = useMutation(convexApi.regions.createRegion);
  const setRegionActive = useMutation(convexApi.regions.setRegionActive);
  const deleteRegion = useMutation(convexApi.regions.deleteRegion);

  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{
    regionId: string;
    name: string;
  } | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateRegionValues>({
    resolver: zodResolver(createRegionSchema),
    defaultValues: { name: "", code: "", description: "" },
  });

  const onCreate = async (values: CreateRegionValues) => {
    try {
      await createRegion({
        sessionToken,
        name: values.name,
        code: values.code.toUpperCase(),
        description: values.description || undefined,
      });
      toast.success(`Region "${values.name}" created`);
      reset();
      setModalOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create region");
    }
  };

  const handleToggle = async (regionId: string, nextActive: boolean, name: string) => {
    try {
      await setRegionActive({ sessionToken, regionId, isActive: nextActive });
      toast.success(`${name} ${nextActive ? "activated" : "deactivated"}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Action failed");
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-foreground">
            Region Management
          </h2>
          <p className="text-sm text-muted-foreground">
            Manage geographical branches, monitor regional pipeline stats, and control access.
          </p>
        </div>
        <Button className="h-9" onClick={() => setModalOpen(true)}>
          <Plus className="size-4" />
          Add Region
        </Button>
      </div>

      {!mounted ? (
        <Card className="border border-border p-10 text-center text-sm text-muted-foreground shadow-xs ring-0">
          Loading regional overview from Convex...
        </Card>
      ) : !sessionToken ? (
        <Card className="border border-dashed border-border p-10 text-center text-sm text-muted-foreground shadow-xs ring-0">
          Sign in as Super Admin at{" "}
          <span className="font-mono text-foreground">/admin/login</span> to load
          live Convex regional records.
        </Card>
      ) : !overview ? (
        <Card className="border border-border p-10 text-center text-sm text-muted-foreground shadow-xs ring-0">
          Loading regional overview from Convex...
        </Card>
      ) : overview.regionBreakdown.length === 0 ? (
        <Card className="border border-dashed border-border p-12 text-center shadow-xs ring-0">
          <Globe2 className="mx-auto size-8 text-muted-foreground" />
          <p className="mt-3 text-sm font-medium text-foreground">
            No branches registered yet
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Click <strong>+ Add Region</strong> to register your first branch.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {overview.regionBreakdown.map((region) => (
            <article key={region.regionId} className="card-calm flex flex-col p-5">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-secondary text-primary">
                    <Globe2 className="size-5" />
                  </span>
                  <div>
                    <h3 className="text-base font-semibold text-foreground">
                      {region.name}
                    </h3>
                    <p className="font-mono text-[11px] text-muted-foreground">
                      {region.code}
                    </p>
                  </div>
                </div>
                <Badge variant={region.isActive ? "success" : "muted"}>
                  {region.isActive ? "Active" : "Inactive"}
                </Badge>
              </div>

              <dl className="mt-5 grid grid-cols-3 gap-2 rounded-lg bg-muted/40 p-3 text-center text-xs">
                <div>
                  <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">
                    Managers
                  </dt>
                  <dd className="mt-0.5 font-mono text-base font-semibold text-foreground">
                    {region.managers}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">
                    Customers
                  </dt>
                  <dd className="mt-0.5 font-mono text-base font-semibold text-foreground">
                    {region.customers}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">
                    Enquiries
                  </dt>
                  <dd className="mt-0.5 font-mono text-base font-semibold text-foreground">
                    {region.totalEnquiries}
                  </dd>
                </div>
              </dl>

              <div className="mt-3 flex items-center justify-between text-[11px] text-muted-foreground">
                <span>New: {region.newEnquiries}</span>
                <span>Contacted: {region.contactedEnquiries}</span>
                <span>Closed: {region.closedEnquiries}</span>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-border/70 pt-3">
                <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <ShieldCheck className="size-3.5 text-primary" />
                  Region isolated
                </span>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={region.isActive}
                    onCheckedChange={(checked) =>
                      handleToggle(region.regionId, checked, region.name)
                    }
                    aria-label={`Toggle active status for ${region.name}`}
                  />
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    title="Delete region"
                    onClick={() =>
                      setDeleteTarget({
                        regionId: region.regionId,
                        name: region.name,
                      })
                    }
                    className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create New Region</DialogTitle>
            <DialogDescription>
              Add a new geographical branch without changing application code.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit(onCreate)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="regName">Region Name *</Label>
              <Input id="regName" placeholder="Central Region" {...register("name")} />
              {errors.name && (
                <p className="text-xs text-destructive">{errors.name.message}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="regCode">Region Code *</Label>
              <Input
                id="regCode"
                placeholder="CENTRAL"
                className="font-mono uppercase"
                {...register("code")}
              />
              {errors.code && (
                <p className="text-xs text-destructive">{errors.code.message}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="regDesc">Description</Label>
              <Textarea id="regDesc" rows={2} {...register("description")} />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Creating..." : "Create Region"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDeleteDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Delete region?"
        description={`Remove "${deleteTarget?.name ?? ""}"? Only empty regions with no managers, customers, or enquiries can be deleted.`}
        confirmLabel="Delete Region"
        onConfirm={async () => {
          if (!deleteTarget) return;
          try {
            await deleteRegion({
              sessionToken,
              regionId: deleteTarget.regionId,
            });
            toast.success(`Deleted "${deleteTarget.name}"`);
            setDeleteTarget(null);
          } catch (err) {
            toast.error(err instanceof Error ? err.message : "Delete failed");
          }
        }}
      />
    </div>
  );
}

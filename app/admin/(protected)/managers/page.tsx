"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { Check, Clock, RefreshCw, ShieldCheck, Trash2, UserCog } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { convexApi } from "@/lib/convex-api";
import { getStoredSessionToken } from "@/lib/device";

export default function AdminManagersPage() {
  const sessionToken = getStoredSessionToken() ?? "";
  const sessionData = useQuery(
    convexApi.auth.getCurrentSession,
    sessionToken ? { sessionToken } : "skip"
  );
  const isSuperAdmin = sessionData?.user?.role === "super_admin";

  const [tab, setTab] = useState<"pending" | "all">("pending");
  const [regionOverride, setRegionOverride] = useState<Record<string, string>>({});

  const regions = useQuery(
    convexApi.regions.listRegions,
    sessionToken ? { sessionToken, includeInactive: false } : "skip"
  );
  const managers = useQuery(
    convexApi.users.listManagers,
    sessionToken && isSuperAdmin ? { sessionToken } : "skip"
  );

  const approveAccess = useMutation(convexApi.users.approveManagerAccess);
  const rejectAccess = useMutation(convexApi.users.rejectManagerAccess);
  const setManagerActive = useMutation(convexApi.users.setManagerActive);
  const revokeSessions = useMutation(convexApi.users.revokeManagerSessions);

  const regionNameById = new Map(
    (regions ?? []).map((r) => [r._id, r.name])
  );

  const pendingList = (managers ?? []).filter(
    (m) => m.accessStatus === "pending"
  );
  const displayed =
    tab === "pending"
      ? pendingList
      : (managers ?? []).filter((m) => m.accessStatus !== "pending");

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-foreground">
            Regional Managers &amp; Access Requests
          </h2>
          <p className="text-sm text-muted-foreground">
            Approve incoming manager requests across all active regions and manage accounts.
          </p>
        </div>

        <div className="flex gap-1.5 rounded-lg border border-border bg-card p-1">
          <button
            type="button"
            onClick={() => setTab("pending")}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
              tab === "pending"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Pending ({pendingList.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("all")}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
              tab === "all"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Approved ({(managers ?? []).length - pendingList.length})
          </button>
        </div>
      </div>

      {!sessionToken ? (
        <Card className="border border-dashed border-border p-10 text-center text-sm text-muted-foreground shadow-xs ring-0">
          Sign in as Super Admin at{" "}
          <span className="font-mono text-foreground">/admin/login</span> to review
          manager access requests.
        </Card>
      ) : !managers ? (
        <Card className="border border-border p-10 text-center text-sm text-muted-foreground shadow-xs ring-0">
          Loading managers from Convex...
        </Card>
      ) : displayed.length === 0 ? (
        <Card className="border border-dashed border-border p-12 text-center text-sm text-muted-foreground shadow-xs ring-0">
          {tab === "pending"
            ? "No pending manager access requests right now."
            : "No approved managers yet."}
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {displayed.map((mgr) => {
            const isPending = mgr.accessStatus === "pending";
            return (
              <article key={mgr._id} className="card-calm flex flex-col p-5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span className="flex size-10 items-center justify-center rounded-xl bg-secondary text-primary">
                      <UserCog className="size-5" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold text-foreground">
                        {mgr.fullName}
                      </h3>
                      <p className="font-mono text-[11px] text-primary">
                        {mgr.username}
                      </p>
                    </div>
                  </div>
                  {isPending ? (
                    <Badge variant="warning">
                      <Clock className="size-3" />
                      Pending
                    </Badge>
                  ) : (
                    <Badge variant={mgr.role === "super_admin" ? "default" : "success"}>
                      <ShieldCheck className="size-3" />
                      {mgr.role === "super_admin" ? "Admin" : "Approved"}
                    </Badge>
                  )}
                </div>

                <div className="mt-4 space-y-2 rounded-lg bg-muted/40 p-3 text-xs">
                  {mgr.mobileNumber && (
                    <p className="flex justify-between">
                      <span className="text-muted-foreground">Contact</span>
                      <span className="font-mono text-foreground">
                        {mgr.mobileNumber}
                      </span>
                    </p>
                  )}
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground">District</span>
                    {isPending ? (
                      <select
                        value={regionOverride[mgr._id] ?? mgr.regionId ?? ""}
                        onChange={(e) =>
                          setRegionOverride((prev) => ({
                            ...prev,
                            [mgr._id]: e.target.value,
                          }))
                        }
                        aria-label="Assign district"
                        className="h-7 rounded-md border border-border bg-card px-2 text-xs text-foreground outline-none"
                      >
                        {(regions ?? [])
                          .filter((r) => r.code !== "UNASSIGNED")
                          .map((r) => (
                            <option key={r._id} value={r._id}>
                              {r.name}
                            </option>
                          ))}
                      </select>
                    ) : (
                      <span className="font-medium text-foreground">
                        {mgr.regionId
                          ? regionNameById.get(mgr.regionId) ?? "Assigned"
                          : "All Districts"}
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-border/70 pt-3">
                  {isPending ? (
                    <>
                      <Button
                        size="sm"
                        className="flex-1"
                        onClick={async () => {
                          try {
                            await approveAccess({
                              sessionToken,
                              managerId: mgr._id,
                              regionId: regionOverride[mgr._id] ?? mgr.regionId,
                            });
                            toast.success(`Approved ${mgr.username}`);
                          } catch (err) {
                            toast.error(
                              err instanceof Error ? err.message : "Failed"
                            );
                          }
                        }}
                      >
                        <Check className="size-3.5" />
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-destructive hover:bg-destructive/10"
                        onClick={async () => {
                          try {
                            await rejectAccess({
                              sessionToken,
                              managerId: mgr._id,
                            });
                            toast.success(`Rejected ${mgr.username}`);
                          } catch (err) {
                            toast.error(
                              err instanceof Error ? err.message : "Failed"
                            );
                          }
                        }}
                      >
                        <Trash2 className="size-3.5" />
                        Reject
                      </Button>
                    </>
                  ) : (
                    <>
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={mgr.isActive}
                          onCheckedChange={async (checked) => {
                            try {
                              await setManagerActive({
                                sessionToken,
                                managerId: mgr._id,
                                isActive: checked,
                              });
                              toast.success(
                                `${mgr.username} ${checked ? "activated" : "disabled"}`
                              );
                            } catch (err) {
                              toast.error(
                                err instanceof Error ? err.message : "Failed"
                              );
                            }
                          }}
                        />
                        <span className="text-[11px] text-muted-foreground">
                          {mgr.isActive ? "Active" : "Disabled"}
                        </span>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={async () => {
                          try {
                            const res = await revokeSessions({
                              sessionToken,
                              managerId: mgr._id,
                            });
                            toast.success(`Revoked ${res.revokedCount} session(s)`);
                          } catch (err) {
                            toast.error(
                              err instanceof Error ? err.message : "Failed"
                            );
                          }
                        }}
                      >
                        <RefreshCw className="size-3.5" />
                        Revoke
                      </Button>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

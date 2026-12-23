"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import {
  AlertTriangle,
  Building2,
  Eye,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";
import { EnquiryStatusBadge } from "@/components/shared/status-badge";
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
import { Textarea } from "@/components/ui/textarea";
import { convexApi, type ConvexEnquiry } from "@/lib/convex-api";
import { getStoredSessionToken } from "@/lib/device";
import type { EnquiryStatus } from "@/lib/types";

export default function AdminEnquiriesPage() {
  const sessionToken = getStoredSessionToken() ?? "";
  const sessionData = useQuery(
    convexApi.auth.getCurrentSession,
    sessionToken ? { sessionToken } : "skip"
  );
  const isSuperAdmin = sessionData?.user?.role === "super_admin";

  const escalatedRows = useQuery(
    convexApi.enquiries.listEscalatedEnquiries,
    sessionToken && isSuperAdmin ? { sessionToken } : "skip"
  );
  const updateStatusMutation = useMutation(convexApi.enquiries.updateEnquiryStatus);

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | EnquiryStatus>("all");
  const [selectedBranch, setSelectedBranch] = useState<string>("__all__");
  const [selected, setSelected] = useState<ConvexEnquiry | null>(null);
  const [notesDraft, setNotesDraft] = useState("");
  const [saving, setSaving] = useState(false);

  const enquiries = useMemo(() => escalatedRows ?? [], [escalatedRows]);

  const branchOptions = useMemo(() => {
    const names = new Set<string>();
    for (const e of enquiries) {
      if (e.regionName) names.add(e.regionName);
    }
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [enquiries]);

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
    const q = query.trim().toLowerCase();
    return enquiries.filter((e) => {
      if (statusFilter !== "all" && e.status !== statusFilter) return false;
      if (selectedBranch !== "__all__" && e.regionName !== selectedBranch) {
        return false;
      }
      if (!q) return true;
      return (
        e.referenceCode.toLowerCase().includes(q) ||
        e.organisation.toLowerCase().includes(q) ||
        (e.managerName ?? "").toLowerCase().includes(q) ||
        (e.regionName ?? "").toLowerCase().includes(q) ||
        (e.escalationReason ?? "").toLowerCase().includes(q) ||
        (e.productName ?? "").toLowerCase().includes(q)
      );
    });
  }, [enquiries, query, statusFilter, selectedBranch]);

  const openDetail = (enq: ConvexEnquiry) => {
    setSelected(enq);
    setNotesDraft(enq.internalNotes ?? "");
  };

  const handleStatusChange = async (enq: ConvexEnquiry, nextStatus: EnquiryStatus) => {
    if (!sessionToken) return;
    setSaving(true);
    try {
      await updateStatusMutation({
        sessionToken,
        enquiryId: enq._id,
        status: nextStatus,
        internalNotes: selected?._id === enq._id ? notesDraft : undefined,
      });
      if (selected?._id === enq._id) {
        setSelected({ ...enq, status: nextStatus, internalNotes: notesDraft });
      }
      toast.success(`${enq.referenceCode} marked as ${nextStatus}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update status.");
    } finally {
      setSaving(false);
    }
  };

  const saveNotes = async () => {
    if (!selected || !sessionToken) return;
    setSaving(true);
    try {
      await updateStatusMutation({
        sessionToken,
        enquiryId: selected._id,
        status: selected.status,
        internalNotes: notesDraft,
      });
      setSelected({ ...selected, internalNotes: notesDraft });
      toast.success("Admin resolution notes saved");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save notes.");
    } finally {
      setSaving(false);
    }
  };

  const tabs: { key: "all" | EnquiryStatus; label: string }[] = [
    { key: "all", label: `All (${counts.all})` },
    { key: "new", label: `New (${counts.new})` },
    { key: "contacted", label: `Contacted (${counts.contacted})` },
    { key: "closed", label: `Completed (${counts.closed})` },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-foreground">
            Emergency Manager Enquiries
          </h2>
          <p className="text-sm text-muted-foreground">
            Only branch Regional Managers can escalate unresolved enquiries here. Buyer
            enquiries remain inside each branch manager&apos;s portal.
          </p>
        </div>
        <Badge variant="secondary" className="gap-1.5 px-3 py-1 text-xs text-primary">
          <ShieldCheck className="size-3.5" />
          Manager-Escalated Only
        </Badge>
      </div>

      {/* Filter bar */}
      <Card className="border border-border p-4 shadow-xs ring-0">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  statusFilter === tab.key
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            {branchOptions.length > 0 && (
              <select
                aria-label="Filter by branch"
                value={selectedBranch}
                onChange={(e) => setSelectedBranch(e.target.value)}
                className="h-9 rounded-md border border-input bg-background px-3 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="__all__">All Branches</option>
                {branchOptions.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            )}
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search ref, branch, manager..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="h-9 pl-8 text-xs"
              />
            </div>
          </div>
        </div>
      </Card>

      {/* Queue list */}
      {filtered.length === 0 ? (
        <Card className="border border-dashed border-border bg-muted/20 p-12 text-center shadow-xs ring-0">
          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-secondary text-primary">
            <AlertTriangle className="size-6" />
          </div>
          <h3 className="mt-4 text-sm font-semibold text-foreground">
            {enquiries.length === 0
              ? "No escalated manager enquiries yet"
              : "No enquiries match your current filters"}
          </h3>
          <p className="mx-auto mt-1 max-w-md text-xs text-muted-foreground">
            When a Regional Manager encounters an unresolved issue they cannot solve
            locally, they can escalate it from their Branch Portal and it will appear
            here for Super Admin resolution.
          </p>
        </Card>
      ) : (
        <Card className="overflow-hidden border border-border shadow-xs ring-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border bg-muted/40 text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Ref</th>
                  <th className="px-4 py-3 font-medium">Branch</th>
                  <th className="px-4 py-3 font-medium">Escalated By</th>
                  <th className="px-4 py-3 font-medium">Organisation</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((enq) => (
                  <tr key={enq._id} className="hover:bg-muted/30">
                    <td className="px-4 py-3 font-mono font-medium text-foreground">
                      {enq.referenceCode}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="secondary" className="gap-1 text-[11px]">
                        <MapPin className="size-3 text-primary" />
                        {enq.regionName ?? "Branch"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-foreground">
                      <span className="inline-flex items-center gap-1.5">
                        <UserCheck className="size-3.5 text-primary" />
                        {enq.managerName ?? enq.fullName}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-medium text-foreground">
                      {enq.organisation}
                    </td>
                    <td className="px-4 py-3">
                      <EnquiryStatusBadge status={enq.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 px-2 text-xs"
                        onClick={() => openDetail(enq)}
                      >
                        <Eye className="size-3.5" />
                        Review
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Detail modal */}
      <Dialog open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent className="sm:max-w-lg">
          {selected && (
            <>
              <DialogHeader>
                <div className="flex items-center justify-between gap-2 pr-6">
                  <DialogTitle className="font-mono text-base">
                    {selected.referenceCode}
                  </DialogTitle>
                  <EnquiryStatusBadge status={selected.status} />
                </div>
                <DialogDescription>
                  Escalated from{" "}
                  <span className="font-medium text-foreground">
                    {selected.regionName ?? "Branch"}
                  </span>{" "}
                  by{" "}
                  <span className="font-medium text-foreground">
                    {selected.managerName ?? selected.fullName}
                  </span>
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-1 gap-2 rounded-lg border border-border bg-muted/30 p-3 sm:grid-cols-2">
                  <div className="flex items-center gap-2 text-foreground">
                    <Building2 className="size-3.5 text-primary" />
                    <span className="font-medium">{selected.organisation}</span>
                  </div>
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Phone className="size-3.5 text-primary" />
                    <span className="font-mono">{selected.phone}</span>
                  </div>
                </div>

                {selected.productName && (
                  <div>
                    <Label className="text-[11px] uppercase text-muted-foreground">
                      Related Product
                    </Label>
                    <p className="mt-0.5 text-sm font-medium text-foreground">
                      {selected.productName}
                    </p>
                  </div>
                )}

                <div>
                  <Label className="text-[11px] uppercase text-muted-foreground">
                    Escalation Reason
                  </Label>
                  <p className="mt-1 whitespace-pre-wrap rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-sm text-foreground">
                    {selected.escalationReason ?? selected.message}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="adminNotes">Super Admin Resolution Notes</Label>
                  <Textarea
                    id="adminNotes"
                    rows={3}
                    placeholder="Record approval, dispatch instructions, or follow-up steps..."
                    value={notesDraft}
                    onChange={(e) => setNotesDraft(e.target.value)}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                  <span className="text-[11px] font-medium text-muted-foreground">
                    Update status:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {(["new", "contacted", "closed"] as EnquiryStatus[]).map(
                      (status) => (
                        <Button
                          key={status}
                          size="sm"
                          disabled={saving || selected.status === status}
                          variant={selected.status === status ? "default" : "outline"}
                          className="h-7 capitalize"
                          onClick={() => handleStatusChange(selected, status)}
                        >
                          {status === "closed" ? "completed" : status}
                        </Button>
                      )
                    )}
                  </div>
                </div>
              </div>

              <DialogFooter>
                <Button variant="outline" onClick={() => setSelected(null)}>
                  Close
                </Button>
                <Button disabled={saving} onClick={saveNotes}>
                  Save Notes
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useMutation, useQuery } from "convex/react";
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  Box,
  ExternalLink,
  FileText,
  FolderTree,
  Globe2,
  LayoutDashboard,
  LogOut,
  Mail,
  MapPin,
  Package,
  Send,
  ShieldCheck,
  UserCheck,
  Users,
  XCircle,
  CheckCircle2,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import { BranchProductPicker } from "@/components/regional/branch-product-picker";
import {
  BranchCataloguesTab,
  BranchCategoriesTab,
} from "@/components/regional/branch-catalog-manager";
import { BrandLogo } from "@/components/shared/brand-logo";
import { InventoryPanel } from "@/components/shared/inventory-panel";
import { EnquiryStatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import { getStoredSessionToken, setStoredSessionToken } from "@/lib/device";

type RegionalTab =
  | "overview"
  | "inventory"
  | "products"
  | "categories"
  | "catalogues"
  | "buyers"
  | "enquiries";

const emptySubscribe = () => () => {};

function RegionalDashboardInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedRegionId = searchParams.get("region") || undefined;
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const sessionToken = useSyncExternalStore(
    emptySubscribe,
    () => getStoredSessionToken() ?? "",
    () => ""
  );

  const session = useQuery(
    convexApi.auth.getCurrentSession,
    sessionToken ? { sessionToken } : "skip"
  );
  const authorizedRegionId =
    session?.user.role === "super_admin"
      ? requestedRegionId
      : session?.user.regionId;

  useEffect(() => {
    if (session === null) {
      setStoredSessionToken(null);
      router.replace("/admin/login");
      return;
    }
    if (
      session?.user.role === "regional_manager" &&
      session.user.regionId &&
      requestedRegionId !== session.user.regionId
    ) {
      router.replace(
        `/regional?region=${encodeURIComponent(session.user.regionId)}`
      );
    }
  }, [session, requestedRegionId, router]);

  const stats = useQuery(
    convexApi.dashboard.getRegionalDashboardStats,
    sessionToken && session
      ? { sessionToken, regionId: authorizedRegionId }
      : "skip"
  );
  const activeRegionId = stats?.region?._id ?? authorizedRegionId;
  const branchInventoryRaw = useQuery(
    convexApi.inventory.listBranchInventory,
    sessionToken && activeRegionId
      ? { sessionToken, regionId: activeRegionId }
      : "skip"
  );
  const categoriesRaw = useQuery(
    convexApi.categories.listAllCategories,
    sessionToken ? { sessionToken } : "skip"
  );
  const cataloguesRaw = useQuery(
    convexApi.catalogues.listManageableCatalogues,
    sessionToken ? { sessionToken } : "skip"
  );
  const branchInventory = useMemo(
    () => branchInventoryRaw ?? [],
    [branchInventoryRaw]
  );
  const categories = useMemo(() => categoriesRaw ?? [], [categoriesRaw]);
  const catalogues = useMemo(() => cataloguesRaw ?? [], [cataloguesRaw]);
  const logout = useMutation(convexApi.auth.logout);
  const escalateEnquiry = useMutation(convexApi.enquiries.escalateEnquiryToAdmin);
  const createEscalation = useMutation(convexApi.enquiries.createManagerEscalation);
  const updateEnquiryStatus = useMutation(convexApi.enquiries.updateEnquiryStatus);
  const createQuote = useMutation(convexApi.quotes.createQuote);
  const buyersList = useQuery(
    convexApi.buyers.listBuyers,
    sessionToken ? { sessionToken } : "skip"
  );
  const setBuyerStatus = useMutation(convexApi.buyers.setBuyerVerificationStatus);

  const [tab, setTab] = useState<RegionalTab>("overview");
  const [buyerStatusFilter, setBuyerStatusFilter] = useState<
    "all" | "pending" | "verified" | "rejected"
  >("all");

  // Escalation modals
  const [escalateTarget, setEscalateTarget] = useState<ConvexEnquiry | null>(null);
  const [escalateReason, setEscalateReason] = useState("");
  const [newEscalationOpen, setNewEscalationOpen] = useState(false);
  const [newOrg, setNewOrg] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newProduct, setNewProduct] = useState("");
  const [newReason, setNewReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Quotation / Proposal Builder state
  const [quoteTarget, setQuoteTarget] = useState<ConvexEnquiry | null>(null);
  const [qProduct, setQProduct] = useState("");
  const [qUnitPrice, setQUnitPrice] = useState("100");
  const [qQty, setQQty] = useState("50");
  const [qMoq, setQMoq] = useState("50 units");
  const [qDiscount, setQDiscount] = useState("5");
  const [qGst, setQGst] = useState("12");
  const [qValidUntil, setQValidUntil] = useState("2027-01-31");
  const [qNotes, setQNotes] = useState(
    "Delivery within 7–10 business days after purchase order confirmation."
  );

  const numPrice = Math.max(0, Number(qUnitPrice) || 0);
  const numQty = Math.max(0, Number(qQty) || 0);
  const numDiscount = Math.min(100, Math.max(0, Number(qDiscount) || 0));
  const numGst = Math.min(100, Math.max(0, Number(qGst) || 0));
  const qSubtotal = numPrice * numQty;
  const qDiscountAmt = (qSubtotal * numDiscount) / 100;
  const qTaxable = qSubtotal - qDiscountAmt;
  const qGstAmt = (qTaxable * numGst) / 100;
  const qGrandTotal = qTaxable + qGstAmt;

  const openQuoteBuilder = (enq: ConvexEnquiry) => {
    setQuoteTarget(enq);
    setQProduct(enq.productName || "Medical Equipment Supply");

    // Extract the buyer's requested quantity from estimatedVolume or productName/message
    const volMatch = enq.estimatedVolume?.match(/\d+/);
    const qtyMatch =
      enq.productName?.match(/Qty:\s*(\d+)/i) ??
      enq.message?.match(/Qty:\s*(\d+)/i);
    const parsedQty = volMatch?.[0] ?? qtyMatch?.[1];
    if (parsedQty) {
      setQQty(parsedQty);
    }
    if (enq.estimatedVolume?.trim()) {
      setQMoq(enq.estimatedVolume.trim());
    } else if (qtyMatch?.[1]) {
      setQMoq(`${qtyMatch[1]}x MOQ`);
    }
  };

  const handleCreateQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quoteTarget || !sessionToken) return;
    if (numPrice <= 0 || numQty <= 0) {
      toast.error("Unit price and quantity must be greater than 0.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await createQuote({
        sessionToken,
        enquiryId: quoteTarget._id,
        productName: qProduct.trim() || quoteTarget.productName || "Medical Supply",
        unitPrice: numPrice,
        quantity: numQty,
        moq: qMoq.trim() || "1 carton",
        discountPercent: numDiscount,
        gstPercent: numGst,
        validUntil: qValidUntil,
        notes: qNotes.trim() || undefined,
      });
      toast.success(`Quote ${res.quoteNumber} created & shared with buyer`, {
        description: `Total: ₹${res.grandTotal.toLocaleString("en-IN")}`,
        action: {
          label: "Open PDF",
          onClick: () => router.push(res.quoteUrl),
        },
      });
      setQuoteTarget(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not create quote.");
    } finally {
      setSubmitting(false);
    }
  };

  const isRegionalManager = session?.user.role === "regional_manager";
  const branchName = stats?.region?.name ?? session?.user.regionName ?? "Branch";

  // Buyers routed strictly to this branch (Convex enforces isolation for managers;
  // also filter by branchName when Super Admin previews a specific branch via ?region=).
  const branchBuyers = useMemo(() => {
    const list = buyersList ?? [];
    const target = branchName.trim().toLowerCase();
    return list.filter(
      (b) => (b.regionName ?? "").trim().toLowerCase() === target
    );
  }, [buyersList, branchName]);

  const pendingBuyersCount = useMemo(
    () =>
      branchBuyers.filter(
        (b) => (b.verificationStatus ?? "pending") === "pending"
      ).length,
    [branchBuyers]
  );

  const filteredBuyers = useMemo(() => {
    if (buyerStatusFilter === "all") return branchBuyers;
    return branchBuyers.filter(
      (b) => (b.verificationStatus ?? "pending") === buyerStatusFilter
    );
  }, [branchBuyers, buyerStatusFilter]);

  const handleBuyerDecision = async (
    buyerId: string,
    organisation: string,
    nextStatus: "verified" | "rejected"
  ) => {
    if (!sessionToken) return;
    setSubmitting(true);
    try {
      await setBuyerStatus({ sessionToken, buyerId, status: nextStatus });
      toast.success(
        nextStatus === "verified"
          ? `Verified buyer "${organisation}" for ${branchName}`
          : `Rejected buyer request from "${organisation}"`
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not update buyer status."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const outOfStockCount = useMemo(
    () => branchInventory.filter((i) => i.stockStatus === "out_of_stock").length,
    [branchInventory]
  );

  // Charts data scoped to this region
  const enquiryStatusData = useMemo(
    () => [
      { name: "New", value: stats?.newEnquiries ?? 0, color: "#2563eb" },
      { name: "Contacted", value: stats?.contactedEnquiries ?? 0, color: "#d97706" },
      { name: "Completed", value: stats?.closedEnquiries ?? 0, color: "#0f766e" },
    ],
    [stats]
  );

  const regionalOverviewBars = useMemo(
    () => [
      { name: "Customers", count: stats?.totalCustomers ?? 0, fill: "#6366f1" },
      { name: "New Enq.", count: stats?.newEnquiries ?? 0, fill: "#2563eb" },
      { name: "Contacted", count: stats?.contactedEnquiries ?? 0, fill: "#d97706" },
      { name: "Completed", count: stats?.closedEnquiries ?? 0, fill: "#0f766e" },
    ],
    [stats]
  );

  const handleLogout = async () => {
    try {
      if (sessionToken) {
        await logout({ sessionToken });
      }
    } finally {
      setStoredSessionToken(null);
      router.replace("/admin/login");
    }
  };

  const handleMarkCompleted = async (enq: ConvexEnquiry) => {
    if (!sessionToken) return;
    setSubmitting(true);
    try {
      await updateEnquiryStatus({
        sessionToken,
        enquiryId: enq._id,
        status: "closed",
      });
      toast.success(`${enq.referenceCode} marked as Completed`);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not mark enquiry completed."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmEscalate = async () => {
    if (!escalateTarget || !escalateReason.trim()) {
      toast.error("Please enter the reason this enquiry cannot be resolved locally.");
      return;
    }
    setSubmitting(true);
    try {
      await escalateEnquiry({
        sessionToken,
        enquiryId: escalateTarget._id,
        reason: escalateReason.trim(),
      });
      toast.success(`Escalated ${escalateTarget.referenceCode} to Super Admin.`);
      setEscalateTarget(null);
      setEscalateReason("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not escalate enquiry.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateEmergencyEnquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOrg.trim() || !newPhone.trim() || !newReason.trim()) {
      toast.error("Organisation, phone, and reason are required.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await createEscalation({
        sessionToken,
        organisation: newOrg.trim(),
        phone: newPhone.trim(),
        productName: newProduct.trim() || undefined,
        reason: newReason.trim(),
      });
      toast.success(`Emergency enquiry ${res.referenceCode} sent to Super Admin.`);
      setNewEscalationOpen(false);
      setNewOrg("");
      setNewPhone("");
      setNewProduct("");
      setNewReason("");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not send emergency enquiry."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!mounted) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-6 text-sm text-muted-foreground">
        Loading Regional Portal...
      </div>
    );
  }

  if (!sessionToken) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-6">
        <Card className="max-w-md border border-border p-8 text-center shadow-sm ring-0">
          <Globe2 className="mx-auto size-10 text-primary" />
          <h1 className="mt-4 text-xl font-semibold text-foreground">
            Regional Manager Portal
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Sign in with your approved username, secret access key, and select
            your assigned branch.
          </p>
          <Link href="/admin/login" className="mt-6 inline-block">
            <Button>Sign In / Request Access</Button>
          </Link>
        </Card>
      </div>
    );
  }

  const navTabs: {
    key: RegionalTab;
    label: string;
    icon: typeof LayoutDashboard;
    count?: number;
  }[] = [
    { key: "overview", label: "Overview", icon: LayoutDashboard },
    { key: "inventory", label: "Inventory", icon: Package },
    { key: "products", label: "Products", icon: Box, count: branchInventory.length },
    {
      key: "categories",
      label: "Categories",
      icon: FolderTree,
      count: categories.length,
    },
    {
      key: "catalogues",
      label: "Catalogues",
      icon: BookOpen,
      count: catalogues.length,
    },
    {
      key: "buyers",
      label: "Buyer Requests",
      icon: UserCheck,
      count: pendingBuyersCount || branchBuyers.length,
    },
    {
      key: "enquiries",
      label: "Buyer Enquiries",
      icon: Mail,
      count: stats?.totalEnquiries ?? 0,
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b border-border bg-card">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:px-6 lg:px-8">
          <div className="min-w-0 shrink">
            <BrandLogo href="/regional" subtitle="REGIONAL CONSOLE" />
          </div>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            {session?.user.role === "super_admin" && (
              <Link href="/admin">
                <Button
                  variant="ghost"
                  size="sm"
                  className="px-2 text-xs sm:px-3"
                  aria-label="Admin Overview"
                >
                  <ArrowLeft className="size-3.5" />
                  <span className="hidden sm:inline">Admin Overview</span>
                </Button>
              </Link>
            )}
            <Badge
              variant="secondary"
              className="max-w-[110px] gap-1 truncate font-mono text-[11px] text-primary sm:max-w-none sm:text-xs"
            >
              <ShieldCheck className="size-3.5 shrink-0" />
              <span className="truncate">{branchName}</span>
            </Badge>
            <Button
              variant="outline"
              size="sm"
              className="px-2 sm:px-3"
              onClick={handleLogout}
              aria-label="Logout"
            >
              <LogOut className="size-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </Button>
          </div>
        </div>
        {/* Sub-navigation tabs */}
        <div className="border-t border-border/70 bg-card/95">
          <div className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 py-2 sm:px-6 lg:px-8">
            {navTabs.map((item) => {
              const Icon = item.icon;
              const active = tab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTab(item.key)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  <Icon className="size-3.5" />
                  {item.label}
                  {item.count !== undefined && (
                    <span
                      className={`ml-0.5 rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                        active
                          ? "bg-primary-foreground/20 text-primary-foreground"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-7 sm:px-6 lg:px-8">
        {/* Page Heading */}
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              {branchName} Dashboard
            </h1>
            <p className="text-sm text-muted-foreground">
              Branch analytics, buyer verification, enquiries, and read-only
              catalogue synced live from Super Admin.
            </p>
          </div>
          {isRegionalManager && (
            <Button
              size="sm"
              className="h-9"
              onClick={() => setNewEscalationOpen(true)}
            >
              <AlertTriangle className="size-4" />
              Send Emergency Enquiry to Admin
            </Button>
          )}
        </div>

        {/* OVERVIEW TAB */}
        {tab === "overview" && (
          <div className="space-y-6">
            {/* KPI Row */}
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
              <Card className="border border-border p-4 shadow-xs ring-0">
                <p className="text-[11px] font-medium text-muted-foreground">
                  Customers
                </p>
                <p className="mt-1 font-mono text-2xl font-semibold text-foreground">
                  {stats?.totalCustomers ?? "—"}
                </p>
              </Card>
              <Card className="border border-border p-4 shadow-xs ring-0">
                <p className="text-[11px] font-medium text-muted-foreground">
                  New Enquiries
                </p>
                <p className="mt-1 font-mono text-2xl font-semibold text-primary">
                  {stats?.newEnquiries ?? "—"}
                </p>
              </Card>
              <Card className="border border-border p-4 shadow-xs ring-0">
                <p className="text-[11px] font-medium text-muted-foreground">
                  Contacted
                </p>
                <p className="mt-1 font-mono text-2xl font-semibold text-foreground">
                  {stats?.contactedEnquiries ?? "—"}
                </p>
              </Card>
              <Card className="border border-border p-4 shadow-xs ring-0">
                <p className="text-[11px] font-medium text-muted-foreground">
                  Completed
                </p>
                <p className="mt-1 font-mono text-2xl font-semibold text-foreground">
                  {stats?.closedEnquiries ?? "—"}
                </p>
              </Card>
              <Card className="border border-border p-4 shadow-xs ring-0">
                <p className="text-[11px] font-medium text-muted-foreground">
                  Products
                </p>
                <p className="mt-1 font-mono text-2xl font-semibold text-foreground">
                  {branchInventory.length}
                </p>
                <p className="text-[10px] text-amber-600 dark:text-amber-400">
                  {outOfStockCount} out of stock
                </p>
              </Card>
            </div>

            {/* Data Visualizations */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <Card className="border border-border shadow-xs ring-0 lg:col-span-8">
                <CardHeader>
                  <CardTitle className="text-base">
                    {branchName} — Regional Activity Breakdown
                  </CardTitle>
                  <CardDescription>
                    Live snapshot of customers and buyer enquiries in your branch
                  </CardDescription>
                </CardHeader>
                <CardContent className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={regionalOverviewBars}>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke="var(--border)"
                      />
                      <XAxis
                        dataKey="name"
                        tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "var(--card)",
                          borderColor: "var(--border)",
                          borderRadius: "8px",
                          fontSize: "12px",
                        }}
                      />
                      <Bar dataKey="count" name="Count" radius={[6, 6, 0, 0]}>
                        {regionalOverviewBars.map((entry) => (
                          <Cell key={entry.name} fill={entry.fill} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card className="border border-border shadow-xs ring-0 lg:col-span-4">
                <CardHeader>
                  <CardTitle className="text-base">Buyer Enquiry Status</CardTitle>
                  <CardDescription>{branchName} pipeline</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col items-center">
                  <div className="h-44 w-full">
                    {(stats?.totalEnquiries ?? 0) === 0 ? (
                      <div className="flex h-full items-center justify-center rounded-lg border border-dashed border-border bg-muted/20 text-xs text-muted-foreground">
                        No enquiries yet
                      </div>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={enquiryStatusData}
                            dataKey="value"
                            nameKey="name"
                            innerRadius={48}
                            outerRadius={72}
                            paddingAngle={3}
                          >
                            {enquiryStatusData.map((entry) => (
                              <Cell key={entry.name} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip
                            contentStyle={{
                              backgroundColor: "var(--card)",
                              borderColor: "var(--border)",
                              borderRadius: "8px",
                              fontSize: "12px",
                            }}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                  <div className="mt-2 grid w-full grid-cols-3 gap-2 border-t border-border pt-3 text-center text-xs">
                    {enquiryStatusData.map((item) => (
                      <div key={item.name}>
                        <div className="inline-flex items-center gap-1.5 text-muted-foreground">
                          <span
                            className="size-2 rounded-full"
                            style={{ backgroundColor: item.color }}
                          />
                          {item.name}
                        </div>
                        <p className="mt-0.5 font-mono text-base font-semibold text-foreground">
                          {item.value}
                        </p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Recent Enquiries & Customers */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <Card className="border border-border shadow-xs ring-0">
                <CardHeader className="flex flex-row items-center justify-between space-y-0">
                  <CardTitle className="text-base">Recent Buyer Enquiries</CardTitle>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 text-xs text-primary"
                    onClick={() => setTab("enquiries")}
                  >
                    View all
                  </Button>
                </CardHeader>
                <CardContent className="space-y-2.5">
                  {!stats?.recentEnquiries.length ? (
                    <p className="text-xs text-muted-foreground">
                      No buyer enquiries assigned to this branch yet.
                    </p>
                  ) : (
                    stats.recentEnquiries.slice(0, 4).map((enq) => (
                      <div
                        key={enq._id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-border/70 bg-background/60 p-3 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-foreground">
                            {enq.organisation}
                          </p>
                          <p className="font-mono text-[11px] text-muted-foreground">
                            {enq.referenceCode} · {enq.fullName}
                          </p>
                        </div>
                        <EnquiryStatusBadge status={enq.status} />
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>

              <Card className="border border-border shadow-xs ring-0">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Users className="size-4 text-primary" />
                    Recent Branch Customers
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2.5">
                  {!stats?.recentCustomers.length ? (
                    <p className="text-xs text-muted-foreground">
                      No customers recorded in this branch yet.
                    </p>
                  ) : (
                    stats.recentCustomers.map((c) => (
                      <div
                        key={c._id}
                        className="flex items-center justify-between rounded-lg border border-border/70 bg-background/60 p-3 text-xs"
                      >
                        <div>
                          <p className="font-medium text-foreground">{c.organisation}</p>
                          <p className="text-muted-foreground">{c.name}</p>
                        </div>
                        <span className="font-mono text-muted-foreground">{c.phone}</span>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {/* PRODUCTS TAB (BRANCH-SCOPED CRUD; GLOBAL READ-ONLY) */}
        {tab === "inventory" && (
          <InventoryPanel
            sessionToken={sessionToken}
            isSuperAdmin={session?.user.role === "super_admin"}
            regionId={activeRegionId}
            branchLabel={branchName}
          />
        )}

        {tab === "products" && (
          <BranchProductPicker
            sessionToken={sessionToken}
            regionId={activeRegionId}
            branchName={branchName}
          />
        )}

        {/* CATEGORIES TAB (BRANCH-SCOPED CRUD; GLOBAL READ-ONLY) */}
        {tab === "categories" && (
          <BranchCategoriesTab
            sessionToken={sessionToken}
            regionId={activeRegionId}
            branchName={branchName}
            isSuperAdmin={session?.user.role === "super_admin"}
          />
        )}

        {/* CATALOGUES TAB (BRANCH-SCOPED CRUD; GLOBAL READ-ONLY) */}
        {tab === "catalogues" && (
          <BranchCataloguesTab
            sessionToken={sessionToken}
            regionId={activeRegionId}
            branchName={branchName}
            isSuperAdmin={session?.user.role === "super_admin"}
          />
        )}

        {/* BUYER REQUESTS TAB (ROUTED STRICTLY TO THIS BRANCH) */}
        {tab === "buyers" && (
          <div className="space-y-4">
            <Card className="border border-border p-4 shadow-xs ring-0">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-foreground">
                    {branchName} — Buyer Access &amp; License Verification
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Buyers who selected <strong>{branchName}</strong> at signup appear
                    here automatically. Verify their GSTIN / Drug License before approving.
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { key: "all", label: `All (${branchBuyers.length})` },
                      { key: "pending", label: `Pending (${pendingBuyersCount})` },
                      {
                        key: "verified",
                        label: `Verified (${branchBuyers.filter((b) => b.verificationStatus === "verified").length})`,
                      },
                      {
                        key: "rejected",
                        label: `Rejected (${branchBuyers.filter((b) => b.verificationStatus === "rejected").length})`,
                      },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setBuyerStatusFilter(item.key)}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                        buyerStatusFilter === item.key
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground"
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            </Card>

            {filteredBuyers.length === 0 ? (
              <Card className="border border-dashed border-border bg-muted/20 p-10 text-center shadow-xs ring-0">
                <UserCheck className="mx-auto size-8 text-muted-foreground" />
                <p className="mt-3 text-sm font-semibold text-foreground">
                  No buyer requests for {branchName}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  When a hospital, clinic, or pharmacy registers and selects{" "}
                  <strong>{branchName}</strong>, their license details will appear here.
                </p>
              </Card>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {filteredBuyers.map((buyer) => {
                  const status = buyer.verificationStatus ?? "pending";
                  return (
                    <Card
                      key={buyer._id}
                      className="border border-border shadow-xs ring-0"
                    >
                      <CardContent className="flex h-full flex-col justify-between p-5">
                        <div className="space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h3 className="truncate text-sm font-semibold text-foreground">
                                {buyer.organisation}
                              </h3>
                              <p className="text-xs text-muted-foreground">
                                {buyer.fullName}
                                {buyer.role ? ` · ${buyer.role}` : ""}
                              </p>
                            </div>
                            <Badge
                              variant={
                                status === "verified"
                                  ? "secondary"
                                  : status === "rejected"
                                    ? "destructive"
                                    : "outline"
                              }
                              className="shrink-0 capitalize text-[10px]"
                            >
                              {status}
                            </Badge>
                          </div>

                          <div className="flex flex-wrap gap-1.5">
                            {buyer.orgType && (
                              <Badge
                                variant="outline"
                                className="capitalize text-[10px]"
                              >
                                {buyer.orgType.replace("_", " ")}
                              </Badge>
                            )}
                            <Badge variant="secondary" className="gap-1 text-[10px]">
                              <MapPin className="size-2.5 text-primary" />
                              {buyer.regionName ?? branchName}
                            </Badge>
                          </div>

                          <div className="rounded-lg border border-border bg-muted/30 p-3 text-xs">
                            <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                              GSTIN / License No.
                            </p>
                            <p className="mt-0.5 font-mono text-sm font-semibold text-foreground">
                              {buyer.licenseNumber || "Not provided"}
                            </p>
                          </div>

                          <div className="space-y-0.5 text-[11px] text-muted-foreground">
                            <p className="truncate">{buyer.email}</p>
                            {buyer.phone && (
                              <p className="font-mono">{buyer.phone}</p>
                            )}
                          </div>
                        </div>

                        <div className="mt-4 flex items-center gap-2 border-t border-border pt-3">
                          <Button
                            size="sm"
                            disabled={submitting || status === "verified"}
                            className="h-8 flex-1 text-xs"
                            onClick={() =>
                              handleBuyerDecision(
                                buyer._id,
                                buyer.organisation,
                                "verified"
                              )
                            }
                          >
                            <CheckCircle2 className="size-3.5" />
                            {status === "verified" ? "Verified" : "Verify"}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={submitting || status === "rejected"}
                            className="h-8 flex-1 text-xs text-destructive hover:bg-destructive/10"
                            onClick={() =>
                              handleBuyerDecision(
                                buyer._id,
                                buyer.organisation,
                                "rejected"
                              )
                            }
                          >
                            <XCircle className="size-3.5" />
                            {status === "rejected" ? "Rejected" : "Reject"}
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* BUYER ENQUIRIES TAB */}
        {tab === "enquiries" && (
          <Card className="border border-border shadow-xs ring-0">
            <CardHeader>
              <CardTitle className="text-base">
                {branchName} — Buyer Enquiries
              </CardTitle>
              <CardDescription>
                Manage enquiries from buyers in your branch. Escalate any unresolved
                issue directly to Super Admin.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {!stats?.recentEnquiries.length ? (
                <p className="text-xs text-muted-foreground">
                  No buyer enquiries assigned to this branch yet.
                </p>
              ) : (
                stats.recentEnquiries.map((enq) => (
                  <div
                    key={enq._id}
                    className="flex flex-col justify-between gap-3 rounded-lg border border-border/70 bg-background/60 p-4 text-xs sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-foreground">{enq.organisation}</p>
                      <p className="font-mono text-[11px] text-muted-foreground">
                        {enq.referenceCode} · {enq.fullName} · {enq.phone}
                      </p>
                      {enq.message && (
                        <p className="mt-1 line-clamp-2 text-muted-foreground">
                          {enq.message}
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <EnquiryStatusBadge status={enq.status} />
                      {enq.quotePdfUrl ? (
                        <Link href={enq.quotePdfUrl} target="_blank">
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 px-2 text-[11px] text-primary"
                          >
                            <ExternalLink className="size-3" />
                            Quote PDF
                          </Button>
                        </Link>
                      ) : (
                        <Button
                          size="sm"
                          variant="secondary"
                          className="h-7 px-2 text-[11px]"
                          onClick={() => openQuoteBuilder(enq)}
                        >
                          <FileText className="size-3" />
                          Build Quote
                        </Button>
                      )}
                      {enq.status !== "closed" && (
                        <Button
                          size="sm"
                          variant="default"
                          disabled={submitting}
                          className="h-7 px-2.5 text-[11px]"
                          onClick={() => handleMarkCompleted(enq)}
                        >
                          <CheckCircle2 className="size-3" />
                          Mark Completed
                        </Button>
                      )}
                      {enq.isEscalated ? (
                        <Badge
                          variant="outline"
                          className="border-amber-500/40 bg-amber-500/10 text-[10px] text-amber-700 dark:text-amber-400"
                        >
                          Escalated
                        </Badge>
                      ) : (
                        isRegionalManager &&
                        enq.status !== "closed" && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 px-2 text-[11px]"
                            onClick={() => {
                              setEscalateTarget(enq);
                              setEscalateReason("");
                            }}
                          >
                            Escalate
                          </Button>
                        )
                      )}
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        )}
      </main>

      {/* Formal Quotation / Proposal Builder Modal */}
      <Dialog
        open={!!quoteTarget}
        onOpenChange={(o) => !o && setQuoteTarget(null)}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Build Formal Quotation</DialogTitle>
            <DialogDescription>
              Prepare a GST quotation for{" "}
              <strong className="text-foreground">
                {quoteTarget?.organisation}
              </strong>{" "}
              ({quoteTarget?.referenceCode}). Totals calculate automatically and a
              PDF link is added to the buyer&apos;s My Enquiries page.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateQuote} className="space-y-3.5 text-xs">
            <div className="space-y-1.5">
              <Label htmlFor="qProduct">Product / Proposal Item *</Label>
              <Input
                id="qProduct"
                value={qProduct}
                onChange={(e) => setQProduct(e.target.value)}
                required
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="qPrice">Unit Price (₹) *</Label>
                <Input
                  id="qPrice"
                  type="number"
                  min={0.01}
                  step="0.01"
                  className="font-mono"
                  value={qUnitPrice}
                  onChange={(e) => setQUnitPrice(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="qQty">Quantity *</Label>
                <Input
                  id="qQty"
                  type="number"
                  min={1}
                  step="1"
                  className="font-mono"
                  value={qQty}
                  onChange={(e) => setQQty(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="qMoq">MOQ *</Label>
                <Input
                  id="qMoq"
                  value={qMoq}
                  onChange={(e) => setQMoq(e.target.value)}
                  required
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="qDiscount">Discount (%)</Label>
                <Input
                  id="qDiscount"
                  type="number"
                  min={0}
                  max={100}
                  step="0.5"
                  className="font-mono"
                  value={qDiscount}
                  onChange={(e) => setQDiscount(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="qGst">GST (%)</Label>
                <Input
                  id="qGst"
                  type="number"
                  min={0}
                  max={100}
                  step="0.5"
                  className="font-mono"
                  value={qGst}
                  onChange={(e) => setQGst(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="qValid">Valid Until *</Label>
                <Input
                  id="qValid"
                  type="date"
                  value={qValidUntil}
                  onChange={(e) => setQValidUntil(e.target.value)}
                  required
                />
              </div>
            </div>

            {/* Live Automatic Totals Preview */}
            <div className="space-y-1 rounded-lg border border-border bg-muted/40 p-3 font-mono text-xs">
              <div className="flex justify-between text-muted-foreground">
                <span>Subtotal</span>
                <span>₹{qSubtotal.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</span>
              </div>
              <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                <span>Discount ({numDiscount}%)</span>
                <span>- ₹{qDiscountAmt.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>GST ({numGst}%)</span>
                <span>₹{qGstAmt.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</span>
              </div>
              <div className="flex justify-between border-t border-border pt-1.5 text-sm font-semibold text-foreground">
                <span>Grand Total</span>
                <span className="text-primary">
                  ₹{qGrandTotal.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="qNotes">Terms &amp; Delivery Notes</Label>
              <Textarea
                id="qNotes"
                rows={2}
                value={qNotes}
                onChange={(e) => setQNotes(e.target.value)}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setQuoteTarget(null)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                <FileText className="size-3.5" />
                {submitting ? "Generating..." : "Create & Share Quote"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Escalate existing unresolved enquiry modal */}
      <Dialog
        open={!!escalateTarget}
        onOpenChange={(o) => !o && setEscalateTarget(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Escalate Enquiry to Super Admin</DialogTitle>
            <DialogDescription>
              Send{" "}
              <span className="font-mono font-medium text-foreground">
                {escalateTarget?.referenceCode}
              </span>{" "}
              ({escalateTarget?.organisation}) to Super Admin because it cannot be
              resolved at your branch.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="escalateReason">Why is this unresolved? *</Label>
            <Textarea
              id="escalateReason"
              rows={4}
              placeholder="Explain stock shortage, pricing approval needed, urgent hospital requirement..."
              value={escalateReason}
              onChange={(e) => setEscalateReason(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setEscalateTarget(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={submitting}
              onClick={handleConfirmEscalate}
            >
              <Send className="size-3.5" />
              {submitting ? "Escalating..." : "Escalate to Admin"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* New emergency manager enquiry modal */}
      <Dialog open={newEscalationOpen} onOpenChange={setNewEscalationOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Send Emergency Enquiry to Super Admin</DialogTitle>
            <DialogDescription>
              Submit an unresolved branch issue directly to the Super Admin Emergency
              Enquiries queue.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateEmergencyEnquiry} className="space-y-3.5">
            <div className="space-y-1.5">
              <Label htmlFor="escOrg">Hospital / Organisation *</Label>
              <Input
                id="escOrg"
                placeholder="City Medical Centre"
                value={newOrg}
                onChange={(e) => setNewOrg(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="escPhone">Contact Phone *</Label>
                <Input
                  id="escPhone"
                  placeholder="+91 98765 43210"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="escProduct">Product (optional)</Label>
                <Input
                  id="escProduct"
                  placeholder="Sterile Syringe 10 mL"
                  value={newProduct}
                  onChange={(e) => setNewProduct(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="escReason">Unresolved Issue / Emergency Details *</Label>
              <Textarea
                id="escReason"
                rows={4}
                placeholder="Describe what could not be resolved at your branch and what Super Admin action is needed."
                value={newReason}
                onChange={(e) => setNewReason(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setNewEscalationOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                <Send className="size-3.5" />
                {submitting ? "Sending..." : "Send to Super Admin"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function RegionalDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background">
          <div className="flex flex-col items-center gap-2 text-center">
            <div className="size-8 animate-spin rounded-full border-2 border-primary/30 border-t-primary" />
            <p className="text-xs text-muted-foreground">Loading branch portal...</p>
          </div>
        </div>
      }
    >
      <RegionalDashboardInner />
    </Suspense>
  );
}

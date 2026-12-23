"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useQuery } from "convex/react";
import {
  ArrowRight,
  BarChart3,
  Box,
  Clock,
  FileUp,
  FolderTree,
  Globe2,
  Mail,
  MapPin,
  Plus,
  Users,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  EnquiryStatusBadge,
  ProductStatusBadge,
} from "@/components/shared/status-badge";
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
  convexApi,
  type ConvexCategory,
  type ConvexEnquiry,
  type ConvexProduct,
} from "@/lib/convex-api";
import { getStoredSessionToken } from "@/lib/device";

type ViewMode = "overall" | "branches";

export default function AdminDashboardPage() {
  const sessionToken = getStoredSessionToken() ?? "";
  const sessionData = useQuery(
    convexApi.auth.getCurrentSession,
    sessionToken ? { sessionToken } : "skip"
  );
  const isSuperAdmin = sessionData?.user?.role === "super_admin";

  const overview = useQuery(
    convexApi.dashboard.getSuperAdminOverview,
    sessionToken && isSuperAdmin ? { sessionToken } : "skip"
  );
  const productsRaw = useQuery(
    convexApi.products.listAllProducts,
    sessionToken ? { sessionToken } : "skip"
  );
  const categoriesRaw = useQuery(
    convexApi.categories.listAllCategories,
    sessionToken ? { sessionToken } : "skip"
  );
  const enquiriesRaw = useQuery(
    convexApi.enquiries.listEscalatedEnquiries,
    sessionToken && isSuperAdmin ? { sessionToken } : "skip"
  );

  const products = useMemo(
    () => (productsRaw ?? []) as ConvexProduct[],
    [productsRaw]
  );
  const categories = useMemo(
    () => (categoriesRaw ?? []) as ConvexCategory[],
    [categoriesRaw]
  );
  const enquiries = useMemo(
    () => (enquiriesRaw ?? []) as ConvexEnquiry[],
    [enquiriesRaw]
  );

  const [viewMode, setViewMode] = useState<ViewMode>("overall");
  const [selectedRegionId, setSelectedRegionId] = useState<string>("__all__");

  const branchData = useMemo(
    () => overview?.regionBreakdown ?? [],
    [overview?.regionBreakdown]
  );

  const scopedBranches = useMemo(() => {
    if (selectedRegionId === "__all__") return branchData;
    return branchData.filter((b) => b.regionId === selectedRegionId);
  }, [branchData, selectedRegionId]);

  const branchTotals = useMemo(() => {
    return scopedBranches.reduce(
      (acc, b) => {
        acc.managers += b.managers;
        acc.customers += b.customers;
        acc.totalEnquiries += b.totalEnquiries;
        acc.newEnquiries += b.newEnquiries;
        acc.contactedEnquiries += b.contactedEnquiries;
        acc.closedEnquiries += b.closedEnquiries;
        if (b.isActive) acc.activeCount += 1;
        return acc;
      },
      {
        managers: 0,
        customers: 0,
        totalEnquiries: 0,
        newEnquiries: 0,
        contactedEnquiries: 0,
        closedEnquiries: 0,
        activeCount: 0,
      }
    );
  }, [scopedBranches]);

  const totalProducts = products.length;
  const publishedCount = products.filter((p) => p.status === "published").length;
  const totalCategories = categories.length;
  const newEnquiries = enquiries.filter((e) => e.status === "new").length;
  const contactedEnquiries = enquiries.filter((e) => e.status === "contacted").length;
  const closedEnquiries = enquiries.filter((e) => e.status === "closed").length;
  const pendingEnquiries = newEnquiries + contactedEnquiries;

  const statusChartData = [
    { name: "New", value: newEnquiries, color: "#2563eb" },
    { name: "Contacted", value: contactedEnquiries, color: "#d97706" },
    { name: "Completed", value: closedEnquiries, color: "#0f766e" },
  ];

  const branchStatusPieData = [
    { name: "New", value: branchTotals.newEnquiries, color: "#2563eb" },
    { name: "Contacted", value: branchTotals.contactedEnquiries, color: "#d97706" },
    { name: "Completed", value: branchTotals.closedEnquiries, color: "#0f766e" },
  ];

  const branchComparisonData = useMemo(
    () =>
      scopedBranches.map((b) => ({
        name: b.name,
        code: b.code,
        New: b.newEnquiries,
        Contacted: b.contactedEnquiries,
        Completed: b.closedEnquiries,
        Customers: b.customers,
        Managers: b.managers,
      })),
    [scopedBranches]
  );

  const monthlyAnalyticsData = useMemo(() => {
    const now = new Date();
    const buckets: Array<{ key: string; month: string; total: number; converted: number }> = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const month = d.toLocaleDateString("en-US", { month: "short" });
      buckets.push({ key, month, total: 0, converted: 0 });
    }
    const bucketMap = new Map(buckets.map((b) => [b.key, b]));
    for (const enq of enquiries) {
      const d = new Date(enq.createdAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const b = bucketMap.get(key);
      if (b) {
        b.total += 1;
        if (enq.status === "closed") b.converted += 1;
      }
    }
    return buckets;
  }, [enquiries]);

  const recentEnquiries = useMemo(() => [...enquiries].slice(0, 5), [enquiries]);
  const recentProducts = useMemo(
    () =>
      [...products]
        .sort((a, b) => b.updatedAt - a.updatedAt)
        .slice(0, 4),
    [products]
  );

  const categoryNameById = useMemo(
    () => new Map(categories.map((c) => [c._id, c.name])),
    [categories]
  );

  const overallKpis = [
    {
      label: "Total Products",
      value: totalProducts,
      sub: `${publishedCount} published`,
      icon: Box,
      href: "/admin/products",
    },
    {
      label: "Total Categories",
      value: totalCategories,
      sub: `${categories.filter((c) => c.visible).length} visible`,
      icon: FolderTree,
      href: "/admin/categories",
    },
    {
      label: "New Enquiries",
      value: newEnquiries,
      sub: "Awaiting first response",
      icon: Mail,
      href: "/admin/enquiries",
    },
    {
      label: "Pending Enquiries",
      value: pendingEnquiries,
      sub: "New + contacted",
      icon: Clock,
      href: "/admin/enquiries",
    },
  ];

  const branchKpis = [
    {
      label: selectedRegionId === "__all__" ? "Active Branches" : "Branch Status",
      value:
        selectedRegionId === "__all__"
          ? `${branchTotals.activeCount}/${branchData.length}`
          : scopedBranches[0]?.isActive
            ? "Active"
            : "Inactive",
      sub:
        selectedRegionId === "__all__"
          ? `${branchData.length} registered total`
          : scopedBranches[0]?.code ?? "—",
      icon: Globe2,
      href: "/admin/regions",
    },
    {
      label: "Regional Managers",
      value: branchTotals.managers,
      sub:
        selectedRegionId === "__all__"
          ? "Across all branches"
          : `Assigned to ${scopedBranches[0]?.name ?? "branch"}`,
      icon: Users,
      href: "/admin/managers",
    },
    {
      label: "Branch Customers",
      value: branchTotals.customers,
      sub: "Verified buyer accounts",
      icon: Box,
      href: "/admin/regions",
    },
    {
      label: "Branch Enquiries",
      value: branchTotals.totalEnquiries,
      sub: `${branchTotals.newEnquiries} new · ${branchTotals.contactedEnquiries} contacted`,
      icon: Mail,
      href: "/admin/enquiries",
    },
  ];

  const activeBranchName =
    selectedRegionId === "__all__"
      ? "All Branches"
      : scopedBranches[0]?.name ?? "Selected Branch";

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Header action bar */}
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-foreground">
            Operations Overview
          </h2>
          <p className="text-sm text-muted-foreground">
            View overall catalogue &amp; enquiry analytics or drill down by branch.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {/* Overall / By Branch Toggle */}
          <div className="inline-flex items-center rounded-lg border border-border bg-muted/40 p-1">
            <button
              type="button"
              onClick={() => setViewMode("overall")}
              className={`inline-flex h-7 items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors ${
                viewMode === "overall"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <BarChart3 className="size-3.5" />
              Overall
            </button>
            <button
              type="button"
              onClick={() => setViewMode("branches")}
              className={`inline-flex h-7 items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors ${
                viewMode === "branches"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <MapPin className="size-3.5" />
              By Branch
            </button>
          </div>
          <Link href="/admin/catalogues">
            <Button variant="outline" className="h-9">
              <FileUp className="size-4" />
              Upload catalogue
            </Button>
          </Link>
          <Link href="/admin/products/new">
            <Button className="h-9">
              <Plus className="size-4" />
              Add product
            </Button>
          </Link>
        </div>
      </div>

      {/* Branch filter strip when viewing By Branch */}
      {viewMode === "branches" && branchData.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card p-3">
          <span className="mr-1 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <MapPin className="size-3.5 text-primary" />
            Branch:
          </span>
          <Button
            type="button"
            size="sm"
            variant={selectedRegionId === "__all__" ? "default" : "outline"}
            className="h-7 rounded-full px-3 text-xs"
            onClick={() => setSelectedRegionId("__all__")}
          >
            All Branches ({branchData.length})
          </Button>
          {branchData.map((b) => (
            <Button
              key={b.regionId}
              type="button"
              size="sm"
              variant={selectedRegionId === b.regionId ? "default" : "outline"}
              className="h-7 rounded-full px-3 text-xs"
              onClick={() => setSelectedRegionId(b.regionId)}
            >
              {b.name}
            </Button>
          ))}
        </div>
      )}

      {viewMode === "overall" ? (
        <>
          {/* Overall KPI Row */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {overallKpis.map((kpi) => {
              const Icon = kpi.icon;
              return (
                <Link key={kpi.label} href={kpi.href} className="group">
                  <Card className="h-full border border-border shadow-xs ring-0 transition-all group-hover:border-primary/40 group-hover:shadow-md">
                    <CardContent className="flex items-start justify-between p-5">
                      <div>
                        <p className="text-xs font-medium text-muted-foreground">
                          {kpi.label}
                        </p>
                        <p className="mt-2 font-mono text-3xl font-semibold tracking-tight text-foreground">
                          {kpi.value}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">{kpi.sub}</p>
                      </div>
                      <span className="flex size-9 items-center justify-center rounded-lg bg-secondary text-primary">
                        <Icon className="size-4" />
                      </span>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>

          {/* Overall Charts Row */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <Card className="border border-border shadow-xs ring-0 lg:col-span-8">
              <CardHeader>
                <CardTitle className="text-base">Enquiry Analytics</CardTitle>
                <CardDescription>
                  Monthly institutional RFQ volume vs. converted accounts (last 6 months)
                </CardDescription>
              </CardHeader>
              <CardContent className="h-72">
                {enquiries.length === 0 ? (
                  <div className="flex h-full items-center justify-center rounded-lg border border-dashed border-border bg-muted/20 text-xs text-muted-foreground">
                    No escalated enquiries recorded yet
                  </div>
                ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlyAnalyticsData} barGap={6}>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="var(--border)"
                    />
                    <XAxis
                      dataKey="month"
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
                    <Bar
                      dataKey="total"
                      name="Total Enquiries"
                      fill="#0f766e"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey="converted"
                      name="Completed"
                      fill="#2563eb"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            <Card className="border border-border shadow-xs ring-0 lg:col-span-4">
              <CardHeader>
                <CardTitle className="text-base">Enquiry Status</CardTitle>
                <CardDescription>Overall pipeline distribution</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col items-center">
                <div className="h-48 w-full">
                  {enquiries.length === 0 ? (
                    <div className="flex h-full items-center justify-center rounded-lg border border-dashed border-border bg-muted/20 text-xs text-muted-foreground">
                      No enquiries recorded yet
                    </div>
                  ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={statusChartData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={52}
                        outerRadius={76}
                        paddingAngle={3}
                      >
                        {statusChartData.map((entry) => (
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
                  {statusChartData.map((item) => (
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

          {/* Inline Branch Performance Comparison preview */}
          <Card className="border border-border shadow-xs ring-0">
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle className="text-base">Branch Performance Breakdown</CardTitle>
                <CardDescription>
                  Live enquiries and customer distribution across registered branches
                </CardDescription>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setViewMode("branches")}
              >
                Open Branch View
                <ArrowRight className="size-3.5" />
              </Button>
            </CardHeader>
            <CardContent>
              {branchData.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-muted/20 py-8 text-center">
                  <Globe2 className="size-6 text-muted-foreground" />
                  <p className="text-sm font-medium text-foreground">
                    No branches registered yet
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Create your first branch in Regions to compare branch-wise performance.
                  </p>
                  <Link href="/admin/regions" className="mt-1">
                    <Button size="sm" variant="secondary">
                      <Plus className="size-3.5" />
                      Add Branch
                    </Button>
                  </Link>
                </div>
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={branchComparisonData} barGap={4}>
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
                      <Legend wrapperStyle={{ fontSize: "12px" }} />
                      <Bar dataKey="New" stackId="enq" fill="#2563eb" radius={[0, 0, 0, 0]} />
                      <Bar
                        dataKey="Contacted"
                        stackId="enq"
                        fill="#d97706"
                        radius={[0, 0, 0, 0]}
                      />
                      <Bar
                        dataKey="Completed"
                        stackId="enq"
                        fill="#0f766e"
                        radius={[4, 4, 0, 0]}
                      />
                      <Bar dataKey="Customers" fill="#6366f1" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      ) : (
        <>
          {branchData.length === 0 ? (
            <Card className="border border-dashed border-border bg-muted/20 shadow-xs ring-0">
              <CardContent className="flex flex-col items-center justify-center gap-3 py-14 text-center">
                <div className="flex size-12 items-center justify-center rounded-full bg-secondary text-primary">
                  <Globe2 className="size-6" />
                </div>
                <div>
                  <p className="text-base font-semibold text-foreground">
                    No branches registered yet
                  </p>
                  <p className="mt-1 max-w-md text-xs text-muted-foreground">
                    Add branches in Region Management to unlock branch-by-branch KPIs,
                    charts, and pipeline comparisons.
                  </p>
                </div>
                <Link href="/admin/regions" className="mt-1">
                  <Button size="sm">
                    <Plus className="size-3.5" />
                    Go to Regions
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ) : (
            <>
              {/* Branch KPI Row */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {branchKpis.map((kpi) => {
                  const Icon = kpi.icon;
                  return (
                    <Link key={kpi.label} href={kpi.href} className="group">
                      <Card className="h-full border border-border shadow-xs ring-0 transition-all group-hover:border-primary/40 group-hover:shadow-md">
                        <CardContent className="flex items-start justify-between p-5">
                          <div>
                            <p className="text-xs font-medium text-muted-foreground">
                              {kpi.label}
                            </p>
                            <p className="mt-2 font-mono text-3xl font-semibold tracking-tight text-foreground">
                              {kpi.value}
                            </p>
                            <p className="mt-1 text-xs text-muted-foreground">{kpi.sub}</p>
                          </div>
                          <span className="flex size-9 items-center justify-center rounded-lg bg-secondary text-primary">
                            <Icon className="size-4" />
                          </span>
                        </CardContent>
                      </Card>
                    </Link>
                  );
                })}
              </div>

              {/* Branch Charts Row */}
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                <Card className="border border-border shadow-xs ring-0 lg:col-span-8">
                  <CardHeader>
                    <CardTitle className="text-base">
                      {activeBranchName} — Enquiries &amp; Customers
                    </CardTitle>
                    <CardDescription>
                      Stacked enquiry status (New / Contacted / Completed) alongside verified customers
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={branchComparisonData} barGap={6}>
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
                        <Legend wrapperStyle={{ fontSize: "12px" }} />
                        <Bar dataKey="New" stackId="enq" fill="#2563eb" />
                        <Bar dataKey="Contacted" stackId="enq" fill="#d97706" />
                        <Bar
                          dataKey="Completed"
                          stackId="enq"
                          fill="#0f766e"
                          radius={[4, 4, 0, 0]}
                        />
                        <Bar dataKey="Customers" fill="#6366f1" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>

                <Card className="border border-border shadow-xs ring-0 lg:col-span-4">
                  <CardHeader>
                    <CardTitle className="text-base">Branch Enquiry Status</CardTitle>
                    <CardDescription>{activeBranchName}</CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-col items-center">
                    <div className="h-48 w-full">
                      {branchTotals.totalEnquiries === 0 ? (
                        <div className="flex h-full items-center justify-center rounded-lg border border-dashed border-border bg-muted/20 text-xs text-muted-foreground">
                          No enquiries recorded yet
                        </div>
                      ) : (
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={branchStatusPieData}
                              dataKey="value"
                              nameKey="name"
                              innerRadius={52}
                              outerRadius={76}
                              paddingAngle={3}
                            >
                              {branchStatusPieData.map((entry) => (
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
                      {branchStatusPieData.map((item) => (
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

              {/* Branch summary cards */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {scopedBranches.map((b) => (
                  <Card
                    key={b.regionId}
                    className="border border-border shadow-xs ring-0 transition-colors hover:border-primary/40"
                  >
                    <CardContent className="p-5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-semibold text-foreground">
                            {b.name}
                          </h3>
                          <p className="font-mono text-[11px] text-muted-foreground">
                            {b.code}
                          </p>
                        </div>
                        <Badge
                          variant={b.isActive ? "secondary" : "outline"}
                          className="text-[11px]"
                        >
                          {b.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </div>
                      <div className="mt-4 grid grid-cols-3 gap-2 rounded-lg border border-border bg-muted/30 p-3 text-center">
                        <div>
                          <p className="text-[10px] font-medium uppercase text-muted-foreground">
                            Managers
                          </p>
                          <p className="mt-0.5 font-mono text-base font-semibold text-foreground">
                            {b.managers}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] font-medium uppercase text-muted-foreground">
                            Customers
                          </p>
                          <p className="mt-0.5 font-mono text-base font-semibold text-foreground">
                            {b.customers}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] font-medium uppercase text-muted-foreground">
                            Enquiries
                          </p>
                          <p className="mt-0.5 font-mono text-base font-semibold text-foreground">
                            {b.totalEnquiries}
                          </p>
                        </div>
                      </div>
                      <div className="mt-3 flex items-center justify-between text-[11px] text-muted-foreground">
                        <span>
                          New: {b.newEnquiries} · Contacted: {b.contactedEnquiries} ·
                          Completed: {b.closedEnquiries}
                        </span>
                        <Link
                          href={`/regional?region=${b.regionId}`}
                          prefetch
                          className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                        >
                          Portal
                          <ArrowRight className="size-3" />
                        </Link>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </>
          )}
        </>
      )}

      {/* Recent Enquiries & Recent Products */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card className="border border-border shadow-xs ring-0 lg:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle className="text-base">Recent Enquiries</CardTitle>
              <CardDescription>Latest incoming hospital &amp; pharma RFQs</CardDescription>
            </div>
            <Link
              href="/admin/enquiries"
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              View all
              <ArrowRight className="size-3.5" />
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-y border-border bg-muted/40 text-muted-foreground">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Organisation</th>
                    <th className="px-4 py-2.5 font-medium">Contact</th>
                    <th className="px-4 py-2.5 font-medium">Status</th>
                    <th className="px-4 py-2.5 font-medium text-right">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {recentEnquiries.length === 0 ? (
                    <tr>
                      <td
                        colSpan={4}
                        className="px-4 py-8 text-center text-xs text-muted-foreground"
                      >
                        No escalated enquiries yet.
                      </td>
                    </tr>
                  ) : (
                    recentEnquiries.map((enq) => (
                      <tr key={enq._id} className="hover:bg-muted/30">
                        <td className="px-4 py-3 font-medium text-foreground">
                          {enq.organisation}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">
                          {enq.fullName}
                        </td>
                        <td className="px-4 py-3">
                          <EnquiryStatusBadge status={enq.status} />
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-muted-foreground">
                          {new Date(enq.createdAt).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                          })}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        <Card className="border border-border shadow-xs ring-0 lg:col-span-5">
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle className="text-base">Recently Added Products</CardTitle>
              <CardDescription>Latest catalogue updates</CardDescription>
            </div>
            <Link
              href="/admin/products"
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              Manage
              <ArrowRight className="size-3.5" />
            </Link>
          </CardHeader>
          <CardContent className="divide-y divide-border p-0">
            {recentProducts.length === 0 ? (
              <div className="px-4 py-8 text-center text-xs text-muted-foreground">
                No products in Convex yet.
              </div>
            ) : (
              recentProducts.map((prod) => (
                <Link
                  key={prod._id}
                  href={`/admin/products/${prod._id}/edit`}
                  className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/30"
                >
                <div className="relative size-11 shrink-0 overflow-hidden rounded-md border border-border bg-muted">
                  <Image
                    src={prod.images[0] || "/images/sterile-storage-hero.jpg"}
                    alt={prod.name}
                    fill
                    sizes="44px"
                    className="object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium text-foreground">
                    {prod.name}
                  </p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {categoryNameById.get(prod.categoryId) ?? "General"} ·{" "}
                    <span className="font-mono">{prod.sku}</span>
                  </p>
                </div>
                <ProductStatusBadge status={prod.status} />
              </Link>
            ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick actions */}
      <Card className="border border-border shadow-xs ring-0">
        <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Quick Actions
          </span>
          <div className="flex flex-wrap gap-2">
            <Link href="/admin/products/new">
              <Button variant="secondary" size="sm">
                <Plus className="size-3.5" />
                Add Product
              </Button>
            </Link>
            <Link href="/admin/categories">
              <Button variant="secondary" size="sm">
                Manage Categories
              </Button>
            </Link>
            <Link href="/admin/catalogues">
              <Button variant="secondary" size="sm">
                Upload PDF Catalogue
              </Button>
            </Link>
            <Link href="/admin/enquiries">
              <Button variant="secondary" size="sm">
                Review New Enquiries ({newEnquiries})
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

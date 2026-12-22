import { v } from "convex/values";
import { query } from "./_generated/server";
import {
  requireSession,
  requireSuperAdmin,
  resolveAuthorizedRegionId,
} from "./lib/authz";

/**
 * Super Admin overview — reads O(1) counters directly from `regions` records.
 */
export const getSuperAdminOverview = query({
  args: { sessionToken: v.string() },
  handler: async (ctx, args) => {
    await requireSuperAdmin(ctx, args.sessionToken);

    const regions = await ctx.db.query("regions").take(200);
    const users = await ctx.db.query("users").take(500);
    const buyers = await ctx.db.query("buyerUsers").take(500);
    const recentLogs = await ctx.db
      .query("auditLogs")
      .withIndex("by_timestamp")
      .order("desc")
      .take(15);

    const managers = users.filter((u) => u.role === "regional_manager");

    let totalCustomers = 0;
    let totalEnquiries = 0;
    let newEnquiries = 0;

    const regionBreakdown = regions.map((r) => {
      const normalizedName = r.name.trim().toLowerCase();
      const rBuyers = buyers.filter(
        (b) => (b.regionName ?? "").trim().toLowerCase() === normalizedName
      ).length;
      const rCustomers = (r.customerCount ?? 0) + rBuyers;
      const rNew = r.newEnquiryCount ?? 0;
      const rContacted = r.contactedEnquiryCount ?? 0;
      const rClosed = r.closedEnquiryCount ?? 0;
      const rTotal = rNew + rContacted + rClosed;
      const rManagers = managers.filter((m) => m.regionId === r._id).length;

      totalCustomers += rCustomers;
      totalEnquiries += rTotal;
      newEnquiries += rNew;

      return {
        regionId: r._id,
        name: r.name,
        code: r.code,
        isActive: r.isActive,
        managers: rManagers,
        customers: rCustomers,
        totalEnquiries: rTotal,
        newEnquiries: rNew,
        contactedEnquiries: rContacted,
        closedEnquiries: rClosed,
      };
    });

    return {
      totalRegions: regions.length,
      activeRegions: regions.filter((r) => r.isActive).length,
      totalManagers: managers.length,
      totalCustomers,
      totalEnquiries,
      newEnquiries,
      regionBreakdown,
      recentLogs,
    };
  },
});

/**
 * Regional Manager dashboard — O(1) counter read on their single assigned region row
 * plus bounded recent customers & enquiries via indexes.
 */
export const getRegionalDashboardStats = query({
  args: {
    sessionToken: v.string(),
    regionId: v.optional(v.id("regions")),
  },
  handler: async (ctx, args) => {
    const { user } = await requireSession(ctx, args.sessionToken);
    const scopedRegionId = resolveAuthorizedRegionId(user, args.regionId);
    if (!scopedRegionId) return null;

    const region = await ctx.db.get("regions", scopedRegionId);
    if (!region) return null;

    const recentCustomers = await ctx.db
      .query("customers")
      .withIndex("by_region_created", (q) => q.eq("regionId", scopedRegionId))
      .order("desc")
      .take(5);

    const recentEnquiries = await ctx.db
      .query("enquiries")
      .withIndex("by_region", (q) => q.eq("regionId", scopedRegionId))
      .order("desc")
      .take(6);

    const buyers = await ctx.db.query("buyerUsers").take(500);
    const regionBuyers = buyers.filter(
      (b) =>
        (b.regionName ?? "").trim().toLowerCase() ===
        region.name.trim().toLowerCase()
    );

    const newEnquiries = region.newEnquiryCount ?? 0;
    const contactedEnquiries = region.contactedEnquiryCount ?? 0;
    const closedEnquiries = region.closedEnquiryCount ?? 0;

    return {
      region,
      totalCustomers: (region.customerCount ?? 0) + regionBuyers.length,
      totalEnquiries: newEnquiries + contactedEnquiries + closedEnquiries,
      newEnquiries,
      contactedEnquiries,
      closedEnquiries,
      recentCustomers,
      recentEnquiries,
    };
  },
});

export const listAuditLogs = query({
  args: {
    sessionToken: v.string(),
    regionId: v.optional(v.id("regions")),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    await requireSuperAdmin(ctx, args.sessionToken);
    const cap = Math.min(args.limit ?? 50, 200);

    if (args.regionId) {
      return await ctx.db
        .query("auditLogs")
        .withIndex("by_region", (q) => q.eq("regionId", args.regionId))
        .order("desc")
        .take(cap);
    }

    return await ctx.db
      .query("auditLogs")
      .withIndex("by_timestamp")
      .order("desc")
      .take(cap);
  },
});

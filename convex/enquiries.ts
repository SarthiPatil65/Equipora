import { ConvexError, v } from "convex/values";
import type { Doc } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";
import {
  assertRegionOwnership,
  requireSession,
  requireSuperAdmin,
  resolveAuthorizedRegionId,
  writeAuditLog,
} from "./lib/authz";

type StatusKey = "new" | "contacted" | "closed";

function statusCounterField(
  status: StatusKey
): "newEnquiryCount" | "contactedEnquiryCount" | "closedEnquiryCount" {
  if (status === "new") return "newEnquiryCount";
  if (status === "contacted") return "contactedEnquiryCount";
  return "closedEnquiryCount";
}

function bumpRegionCounter(
  region: Doc<"regions">,
  status: StatusKey,
  delta: number
) {
  const field = statusCounterField(status);
  return { [field]: Math.max(0, (region[field] ?? 0) + delta) };
}

/**
 * Public enquiry submission — no mandatory customer login required.
 * Automatically routes the enquiry to the matching active branch manager by:
 *   1. Exact `regionId`
 *   2. Exact `regionCode`
 *   3. Exact or substring `regionName`
 *   4. Optional `pincode` mention in a branch's description/code
 *   5. Fallback to `UNASSIGNED` only if no active branch matches.
 * Atomically bumps the target branch's O(1) `newEnquiryCount`.
 */
export const submitPublicEnquiry = mutation({
  args: {
    fullName: v.string(),
    role: v.optional(v.string()),
    organisation: v.string(),
    email: v.string(),
    phone: v.string(),
    categorySlug: v.optional(v.string()),
    productId: v.optional(v.id("products")),
    productName: v.optional(v.string()),
    estimatedVolume: v.optional(v.string()),
    message: v.string(),
    regionId: v.optional(v.id("regions")),
    regionCode: v.optional(v.string()),
    regionName: v.optional(v.string()),
    pincode: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    let targetRegion: Doc<"regions"> | null = null;

    // 1. Direct regionId match
    if (args.regionId) {
      const candidate = await ctx.db.get("regions", args.regionId);
      if (candidate && candidate.isActive) targetRegion = candidate;
    }

    // 2. Direct regionCode match
    if (!targetRegion && args.regionCode) {
      const candidate = await ctx.db
        .query("regions")
        .withIndex("by_code", (q) =>
          q.eq("code", args.regionCode!.trim().toUpperCase())
        )
        .unique();
      if (candidate && candidate.isActive) targetRegion = candidate;
    }

    // 3. Dynamic match against all active branches by regionName or pincode
    if (!targetRegion && (args.regionName?.trim() || args.pincode?.trim())) {
      const activeRegions = (
        await ctx.db
          .query("regions")
          .withIndex("by_active", (q) => q.eq("isActive", true))
          .take(200)
      ).filter((r) => r.code !== "UNASSIGNED");

      const nameNeedle = args.regionName?.trim().toLowerCase() ?? "";
      if (nameNeedle) {
        targetRegion =
          activeRegions.find((r) => r.name.trim().toLowerCase() === nameNeedle) ??
          activeRegions.find(
            (r) =>
              r.name.trim().toLowerCase().includes(nameNeedle) ||
              nameNeedle.includes(r.name.trim().toLowerCase()) ||
              r.code.trim().toLowerCase() === nameNeedle
          ) ??
          null;
      }

      const pin = args.pincode?.trim() ?? "";
      if (!targetRegion && pin.length >= 3) {
        const pinPrefix = pin.slice(0, 3);
        targetRegion =
          activeRegions.find((r) => {
            const hay = `${r.code} ${r.name} ${r.description ?? ""}`.toLowerCase();
            return hay.includes(pin.toLowerCase()) || hay.includes(pinPrefix);
          }) ?? null;
      }
    }

    // 4. Fallback to UNASSIGNED only when no active branch matched
    if (!targetRegion) {
      targetRegion = await ctx.db
        .query("regions")
        .withIndex("by_code", (q) => q.eq("code", "UNASSIGNED"))
        .unique();
    }

    const referenceCode = `ENQ-${new Date(now).getUTCFullYear()}-${String(now).slice(-5)}`;
    const id = await ctx.db.insert("enquiries", {
      referenceCode,
      fullName: args.fullName.trim(),
      role: args.role?.trim(),
      organisation: args.organisation.trim(),
      email: args.email.trim(),
      phone: args.phone.trim(),
      categorySlug: args.categorySlug,
      productId: args.productId,
      productName: args.productName,
      estimatedVolume: args.estimatedVolume,
      message: args.message.trim(),
      status: "new",
      regionId: targetRegion?._id,
      createdAt: now,
      updatedAt: now,
    });

    if (targetRegion) {
      await ctx.db.patch("regions", targetRegion._id, {
        ...bumpRegionCounter(targetRegion, "new", 1),
        updatedAt: now,
      });
    }

    await writeAuditLog(ctx, {
      action: "enquiry.submitted_public",
      resourceType: "enquiry",
      resourceId: id,
      regionId: targetRegion?._id,
      metadata: {
        referenceCode,
        organisation: args.organisation.trim(),
        routedTo: targetRegion?.name ?? "Unassigned",
      },
    });

    return {
      id,
      referenceCode,
      routedRegionId: targetRegion?._id ?? null,
      routedRegionName:
        targetRegion && targetRegion.code !== "UNASSIGNED"
          ? targetRegion.name
          : null,
    };
  },
});

export const listEnquiries = query({
  args: {
    sessionToken: v.string(),
    regionId: v.optional(v.id("regions")),
    status: v.optional(
      v.union(v.literal("new"), v.literal("contacted"), v.literal("closed"))
    ),
  },
  handler: async (ctx, args) => {
    const { user } = await requireSession(ctx, args.sessionToken);
    const scopedRegionId = resolveAuthorizedRegionId(user, args.regionId);

    if (scopedRegionId && args.status) {
      return await ctx.db
        .query("enquiries")
        .withIndex("by_region_status", (q) =>
          q.eq("regionId", scopedRegionId).eq("status", args.status!)
        )
        .order("desc")
        .take(200);
    }

    if (scopedRegionId) {
      return await ctx.db
        .query("enquiries")
        .withIndex("by_region", (q) => q.eq("regionId", scopedRegionId))
        .order("desc")
        .take(200);
    }

    if (args.status) {
      return await ctx.db
        .query("enquiries")
        .withIndex("by_status", (q) => q.eq("status", args.status!))
        .order("desc")
        .take(200);
    }

    return await ctx.db.query("enquiries").order("desc").take(200);
  },
});

export const getEnquiry = query({
  args: {
    sessionToken: v.string(),
    enquiryId: v.id("enquiries"),
  },
  handler: async (ctx, args) => {
    const { user } = await requireSession(ctx, args.sessionToken);
    const enquiry = await ctx.db.get("enquiries", args.enquiryId);
    if (!enquiry) throw new ConvexError("Enquiry not found.");
    assertRegionOwnership(user, enquiry.regionId);
    return enquiry;
  },
});

export const updateEnquiryStatus = mutation({
  args: {
    sessionToken: v.string(),
    enquiryId: v.id("enquiries"),
    status: v.union(
      v.literal("new"),
      v.literal("contacted"),
      v.literal("closed")
    ),
    internalNotes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { user } = await requireSession(ctx, args.sessionToken);
    const enquiry = await ctx.db.get("enquiries", args.enquiryId);
    if (!enquiry) throw new ConvexError("Enquiry not found.");
    assertRegionOwnership(user, enquiry.regionId);

    const now = Date.now();
    await ctx.db.patch("enquiries", args.enquiryId, {
      status: args.status,
      ...(args.internalNotes !== undefined
        ? { internalNotes: args.internalNotes }
        : {}),
      updatedAt: now,
    });

    // Update O(1) counters atomically when status changes
    if (enquiry.regionId && enquiry.status !== args.status) {
      const region = await ctx.db.get("regions", enquiry.regionId);
      if (region) {
        await ctx.db.patch("regions", region._id, {
          ...bumpRegionCounter(region, enquiry.status, -1),
          ...bumpRegionCounter(region, args.status, 1),
          updatedAt: now,
        });
      }
    }

    await writeAuditLog(ctx, {
      userId: user._id,
      action: "enquiry.status_updated",
      resourceType: "enquiry",
      resourceId: args.enquiryId,
      regionId: enquiry.regionId,
      metadata: {
        previousStatus: enquiry.status,
        newStatus: args.status,
      },
    });

    return { ok: true };
  },
});

export const reassignEnquiryRegion = mutation({
  args: {
    sessionToken: v.string(),
    enquiryId: v.id("enquiries"),
    newRegionId: v.id("regions"),
    assignedManagerId: v.optional(v.id("users")),
  },
  handler: async (ctx, args) => {
    const { user: admin } = await requireSuperAdmin(ctx, args.sessionToken);
    const enquiry = await ctx.db.get("enquiries", args.enquiryId);
    if (!enquiry) throw new ConvexError("Enquiry not found.");

    const newRegion = await ctx.db.get("regions", args.newRegionId);
    if (!newRegion || !newRegion.isActive) {
      throw new ConvexError("Target region not found or inactive.");
    }

    if (args.assignedManagerId) {
      const mgr = await ctx.db.get("users", args.assignedManagerId);
      if (!mgr || mgr.regionId !== args.newRegionId) {
        throw new ConvexError(
          "Assigned manager does not belong to the target region."
        );
      }
    }

    const now = Date.now();
    await ctx.db.patch("enquiries", args.enquiryId, {
      regionId: args.newRegionId,
      assignedManagerId: args.assignedManagerId,
      updatedAt: now,
    });

    if (enquiry.regionId && enquiry.regionId !== args.newRegionId) {
      const oldRegion = await ctx.db.get("regions", enquiry.regionId);
      if (oldRegion) {
        await ctx.db.patch("regions", oldRegion._id, {
          ...bumpRegionCounter(oldRegion, enquiry.status, -1),
          updatedAt: now,
        });
      }
      await ctx.db.patch("regions", newRegion._id, {
        ...bumpRegionCounter(newRegion, enquiry.status, 1),
        updatedAt: now,
      });
    }

    await writeAuditLog(ctx, {
      userId: admin._id,
      action: "enquiry.region_reassigned",
      resourceType: "enquiry",
      resourceId: args.enquiryId,
      regionId: args.newRegionId,
      metadata: {
        previousRegionId: enquiry.regionId ?? null,
        newRegionId: args.newRegionId,
      },
    });

    return { ok: true };
  },
});

/**
 * Escalate an existing unresolved branch enquiry to Super Admin.
 * Strictly restricted to Regional Managers operating on their own branch.
 */
export const escalateEnquiryToAdmin = mutation({
  args: {
    sessionToken: v.string(),
    enquiryId: v.id("enquiries"),
    reason: v.string(),
  },
  handler: async (ctx, args) => {
    const { user } = await requireSession(ctx, args.sessionToken);
    if (user.role !== "regional_manager") {
      throw new ConvexError(
        "Only branch Regional Managers can escalate unresolved enquiries to Super Admin."
      );
    }

    const enquiry = await ctx.db.get("enquiries", args.enquiryId);
    if (!enquiry) throw new ConvexError("Enquiry not found.");

    assertRegionOwnership(user, enquiry.regionId);

    if (enquiry.status === "closed") {
      throw new ConvexError(
        "Closed enquiries cannot be escalated. Only unresolved enquiries can be sent to Super Admin."
      );
    }

    const trimmedReason = args.reason.trim();
    if (!trimmedReason) {
      throw new ConvexError("Please provide a reason for escalating this enquiry.");
    }

    const now = Date.now();
    await ctx.db.patch("enquiries", args.enquiryId, {
      isEscalated: true,
      escalatedBy: user._id,
      escalatedAt: now,
      escalationReason: trimmedReason,
      updatedAt: now,
    });

    await writeAuditLog(ctx, {
      userId: user._id,
      action: "enquiry.escalated_to_admin",
      resourceType: "enquiry",
      resourceId: args.enquiryId,
      regionId: enquiry.regionId,
      metadata: { reason: trimmedReason },
    });

    return { ok: true };
  },
});

/**
 * Create a new emergency escalation directly from a Regional Manager to Super Admin.
 * Strictly restricted to Regional Managers; regionId is always derived from the session.
 */
export const createManagerEscalation = mutation({
  args: {
    sessionToken: v.string(),
    organisation: v.string(),
    phone: v.string(),
    productName: v.optional(v.string()),
    reason: v.string(),
  },
  handler: async (ctx, args) => {
    const { user } = await requireSession(ctx, args.sessionToken);
    if (user.role !== "regional_manager" || !user.regionId) {
      throw new ConvexError(
        "Only assigned branch Regional Managers can submit emergency enquiries to Super Admin."
      );
    }

    const trimmedReason = args.reason.trim();
    const trimmedOrg = args.organisation.trim();
    const trimmedPhone = args.phone.trim();
    if (!trimmedOrg || !trimmedPhone || !trimmedReason) {
      throw new ConvexError("Organisation, phone, and escalation reason are required.");
    }

    const now = Date.now();
    const referenceCode = `ESC-${new Date(now).getUTCFullYear()}-${String(now).slice(-5)}`;

    const id = await ctx.db.insert("enquiries", {
      referenceCode,
      fullName: user.fullName,
      role: "Regional Manager",
      organisation: trimmedOrg,
      email: `${user.username.toLowerCase()}@equipora.internal`,
      phone: trimmedPhone,
      productName: args.productName?.trim() || undefined,
      message: trimmedReason,
      status: "new",
      regionId: user.regionId,
      assignedManagerId: user._id,
      isEscalated: true,
      escalatedBy: user._id,
      escalatedAt: now,
      escalationReason: trimmedReason,
      createdAt: now,
      updatedAt: now,
    });

    const region = await ctx.db.get("regions", user.regionId);
    if (region) {
      await ctx.db.patch("regions", region._id, {
        ...bumpRegionCounter(region, "new", 1),
        updatedAt: now,
      });
    }

    await writeAuditLog(ctx, {
      userId: user._id,
      action: "enquiry.manager_escalation_created",
      resourceType: "enquiry",
      resourceId: id,
      regionId: user.regionId,
      metadata: { referenceCode, organisation: trimmedOrg },
    });

    return { id, referenceCode };
  },
});

/**
 * Super Admin queue: returns ONLY enquiries escalated by branch Regional Managers.
 */
export const listEscalatedEnquiries = query({
  args: {
    sessionToken: v.string(),
    status: v.optional(
      v.union(v.literal("new"), v.literal("contacted"), v.literal("closed"))
    ),
  },
  handler: async (ctx, args) => {
    await requireSuperAdmin(ctx, args.sessionToken);

    const rows = await ctx.db
      .query("enquiries")
      .withIndex("by_escalated", (q) => q.eq("isEscalated", true))
      .order("desc")
      .take(200);

    const filtered = args.status
      ? rows.filter((r) => r.status === args.status)
      : rows;

    const regionIds = Array.from(
      new Set(filtered.map((r) => r.regionId).filter((id): id is NonNullable<typeof id> => !!id))
    );
    const managerIds = Array.from(
      new Set(
        filtered.map((r) => r.escalatedBy).filter((id): id is NonNullable<typeof id> => !!id)
      )
    );

    const regions = await Promise.all(regionIds.map((id) => ctx.db.get("regions", id)));
    const managers = await Promise.all(managerIds.map((id) => ctx.db.get("users", id)));

    const regionNameMap = new Map(
      regions.filter((r): r is NonNullable<typeof r> => !!r).map((r) => [r._id, r.name])
    );
    const managerNameMap = new Map(
      managers.filter((m): m is NonNullable<typeof m> => !!m).map((m) => [m._id, m.fullName])
    );

    return filtered.map((enq) => ({
      ...enq,
      regionName: enq.regionId ? regionNameMap.get(enq.regionId) ?? "Unknown Branch" : "Unassigned",
      managerName: enq.escalatedBy ? managerNameMap.get(enq.escalatedBy) ?? enq.fullName : enq.fullName,
    }));
  },
});

/**
 * Buyer enquiry tracking — returns enquiries submitted by a buyer's email
 * enriched with the routed branch name so hospitals can track live status:
 * New -> Contacted -> Closed (plus optional quote PDF link).
 */
export const listBuyerEnquiries = query({
  args: { email: v.string() },
  handler: async (ctx, args) => {
    const normalizedEmail = args.email.trim().toLowerCase();
    if (!normalizedEmail) return [];

    const rows = await ctx.db
      .query("enquiries")
      .withIndex("by_email", (q) => q.eq("email", normalizedEmail))
      .order("desc")
      .take(100);

    const regionIds = Array.from(
      new Set(
        rows
          .map((r) => r.regionId)
          .filter((id): id is NonNullable<typeof id> => !!id)
      )
    );
    const regions = await Promise.all(
      regionIds.map((id) => ctx.db.get("regions", id))
    );
    const regionNameMap = new Map(
      regions
        .filter((r): r is NonNullable<typeof r> => !!r && r.code !== "UNASSIGNED")
        .map((r) => [r._id, r.name])
    );

    return rows.map((enq) => ({
      ...enq,
      regionName: enq.regionId
        ? regionNameMap.get(enq.regionId) ?? "General Desk"
        : "General Desk",
    }));
  },
});

/**
 * Allows a buyer to delete one of their own enquiries by matching email.
 * Atomically decrements the branch's O(1) status counter.
 */
export const deleteBuyerEnquiry = mutation({
  args: {
    enquiryId: v.id("enquiries"),
    email: v.string(),
  },
  handler: async (ctx, args) => {
    const normalizedEmail = args.email.trim().toLowerCase();
    if (!normalizedEmail) {
      throw new ConvexError("Email is required to delete an enquiry.");
    }

    const enquiry = await ctx.db.get("enquiries", args.enquiryId);
    if (!enquiry) {
      throw new ConvexError("Enquiry not found.");
    }

    if (enquiry.email.trim().toLowerCase() !== normalizedEmail) {
      throw new ConvexError("FORBIDDEN: You can only delete your own enquiries.");
    }

    if (enquiry.regionId) {
      const region = await ctx.db.get("regions", enquiry.regionId);
      if (region) {
        await ctx.db.patch(
          "regions",
          region._id,
          bumpRegionCounter(region, enquiry.status, -1)
        );
      }
    }

    await ctx.db.delete("enquiries", args.enquiryId);

    await writeAuditLog(ctx, {
      action: "enquiry.deleted_by_buyer",
      resourceType: "enquiry",
      resourceId: args.enquiryId,
      regionId: enquiry.regionId,
      metadata: {
        referenceCode: enquiry.referenceCode,
        organisation: enquiry.organisation,
      },
    });

    return { ok: true };
  },
});

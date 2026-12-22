import { ConvexError, v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";
import {
  assertRegionOwnership,
  requireSession,
  requireSuperAdmin,
  resolveAuthorizedRegionId,
  writeAuditLog,
} from "./lib/authz";

const EXPIRY_SOON_MS = 90 * 24 * 60 * 60 * 1000; // 90 days

function computeExpiryStatus(
  expiryDate?: string
): "expired" | "expiring_soon" | "ok" | "none" {
  if (!expiryDate || !expiryDate.trim()) return "none";
  const ts = Date.parse(`${expiryDate.trim()}T00:00:00Z`);
  if (Number.isNaN(ts)) return "none";
  const now = Date.now();
  if (ts < now) return "expired";
  if (ts - now <= EXPIRY_SOON_MS) return "expiring_soon";
  return "ok";
}

function computeStockStatus(
  qty: number,
  threshold: number
): "out_of_stock" | "low_stock" | "in_stock" {
  if (qty <= 0) return "out_of_stock";
  if (qty <= threshold) return "low_stock";
  return "in_stock";
}

/**
 * List branch-wise inventory enriched with product, region, low-stock & expiry status.
 * Regional Managers see ONLY their own branch. Super Admin sees all or filters by regionId.
 */
export const listBranchInventory = query({
  args: {
    sessionToken: v.string(),
    regionId: v.optional(v.id("regions")),
  },
  handler: async (ctx, args) => {
    const { user } = await requireSession(ctx, args.sessionToken);
    const scopedRegionId = resolveAuthorizedRegionId(user, args.regionId);

    const rows = scopedRegionId
      ? await ctx.db
          .query("branchInventory")
          .withIndex("by_region", (q) => q.eq("regionId", scopedRegionId))
          .take(500)
      : await ctx.db.query("branchInventory").take(500);

    const productIds = Array.from(new Set(rows.map((r) => r.productId)));
    const regionIds = Array.from(new Set(rows.map((r) => r.regionId)));

    const products = await Promise.all(
      productIds.map((id) => ctx.db.get("products", id))
    );
    const regions = await Promise.all(
      regionIds.map((id) => ctx.db.get("regions", id))
    );

    const productMap = new Map(
      products
        .filter((p): p is NonNullable<typeof p> => !!p)
        .map((p) => [p._id, p])
    );
    const regionMap = new Map(
      regions
        .filter((r): r is NonNullable<typeof r> => !!r)
        .map((r) => [r._id, r])
    );

    return rows
      .map((row) => {
        const product = productMap.get(row.productId);
        const region = regionMap.get(row.regionId);
        return {
          ...row,
          productName: product?.name ?? "Unknown Product",
          productSku: product?.sku ?? "—",
          regionName: region?.name ?? "Branch",
          stockStatus: computeStockStatus(row.stockQty, row.lowStockThreshold),
          expiryStatus: computeExpiryStatus(row.expiryDate),
        };
      })
      .sort((a, b) => {
        // Surface critical items first (out of stock / low stock / expired)
        const rank = (s: string) =>
          s === "out_of_stock" ? 0 : s === "low_stock" ? 1 : 2;
        const diff = rank(a.stockStatus) - rank(b.stockStatus);
        if (diff !== 0) return diff;
        return b.updatedAt - a.updatedAt;
      });
  },
});

/**
 * Create or update stock count, low-stock threshold, batch number, and expiry date.
 * Regional Manager can only update their own assigned branch.
 */
export const upsertBranchStock = mutation({
  args: {
    sessionToken: v.string(),
    regionId: v.optional(v.id("regions")),
    productId: v.id("products"),
    stockQty: v.number(),
    lowStockThreshold: v.number(),
    batchNumber: v.optional(v.string()),
    expiryDate: v.optional(v.string()),
    note: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { user } = await requireSession(ctx, args.sessionToken);
    const targetRegionId = resolveAuthorizedRegionId(user, args.regionId);
    if (!targetRegionId) {
      throw new ConvexError("Please select a branch for this inventory record.");
    }

    assertRegionOwnership(user, targetRegionId);

    const product = await ctx.db.get("products", args.productId);
    if (!product) throw new ConvexError("Product not found.");

    const qty = Math.max(0, Math.round(args.stockQty));
    const threshold = Math.max(0, Math.round(args.lowStockThreshold));
    const now = Date.now();

    const existing = await ctx.db
      .query("branchInventory")
      .withIndex("by_region_product", (q) =>
        q.eq("regionId", targetRegionId).eq("productId", args.productId)
      )
      .unique();

    const previousQty = existing?.stockQty ?? 0;
    const delta = qty - previousQty;

    let inventoryId: Id<"branchInventory">;
    if (existing) {
      await ctx.db.patch("branchInventory", existing._id, {
        stockQty: qty,
        lowStockThreshold: threshold,
        batchNumber: args.batchNumber?.trim() || undefined,
        expiryDate: args.expiryDate?.trim() || undefined,
        updatedBy: user._id,
        updatedAt: now,
      });
      inventoryId = existing._id;
    } else {
      inventoryId = await ctx.db.insert("branchInventory", {
        regionId: targetRegionId,
        productId: args.productId,
        stockQty: qty,
        lowStockThreshold: threshold,
        batchNumber: args.batchNumber?.trim() || undefined,
        expiryDate: args.expiryDate?.trim() || undefined,
        updatedBy: user._id,
        updatedAt: now,
      });
    }

    const movementType = !existing
      ? "in"
      : delta > 0
        ? "in"
        : delta < 0
          ? "out"
          : "adjustment";

    await ctx.db.insert("stockMovements", {
      regionId: targetRegionId,
      productId: args.productId,
      type: movementType,
      quantityDelta: delta,
      balanceAfter: qty,
      note: args.note?.trim() || (existing ? "Stock updated" : "Initial stock set"),
      batchNumber: args.batchNumber?.trim() || undefined,
      expiryDate: args.expiryDate?.trim() || undefined,
      performedBy: user._id,
      createdAt: now,
    });

    await writeAuditLog(ctx, {
      userId: user._id,
      action: "inventory.updated",
      resourceType: "branchInventory",
      resourceId: inventoryId,
      regionId: targetRegionId,
      metadata: { sku: product.sku, stockQty: qty, delta },
    });

    return { inventoryId, stockQty: qty };
  },
});

/**
 * Remove a master product from a single branch's catalogue/inventory.
 * Leaves Admin's global master product and all other branches untouched.
 */
export const removeBranchStock = mutation({
  args: {
    sessionToken: v.string(),
    inventoryId: v.id("branchInventory"),
  },
  handler: async (ctx, args) => {
    const { user } = await requireSession(ctx, args.sessionToken);
    const existing = await ctx.db.get("branchInventory", args.inventoryId);
    if (!existing) throw new ConvexError("Branch inventory record not found.");

    assertRegionOwnership(user, existing.regionId);

    const product = await ctx.db.get("products", existing.productId);
    await ctx.db.delete("branchInventory", args.inventoryId);

    await writeAuditLog(ctx, {
      userId: user._id,
      action: "inventory.removed_from_branch",
      resourceType: "branchInventory",
      resourceId: args.inventoryId,
      regionId: existing.regionId,
      metadata: { sku: product?.sku ?? "unknown" },
    });

    return { ok: true };
  },
});

/**
 * Super Admin only: atomically transfer stock between two branches.
 */
export const transferStock = mutation({
  args: {
    sessionToken: v.string(),
    fromRegionId: v.id("regions"),
    toRegionId: v.id("regions"),
    productId: v.id("products"),
    quantity: v.number(),
    note: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { user: admin } = await requireSuperAdmin(ctx, args.sessionToken);
    if (args.fromRegionId === args.toRegionId) {
      throw new ConvexError("Source and destination branches must be different.");
    }
    const qty = Math.round(args.quantity);
    if (qty <= 0) {
      throw new ConvexError("Transfer quantity must be greater than zero.");
    }

    const source = await ctx.db
      .query("branchInventory")
      .withIndex("by_region_product", (q) =>
        q.eq("regionId", args.fromRegionId).eq("productId", args.productId)
      )
      .unique();

    if (!source || source.stockQty < qty) {
      throw new ConvexError(
        `Insufficient stock in source branch (available: ${source?.stockQty ?? 0}).`
      );
    }

    const dest = await ctx.db
      .query("branchInventory")
      .withIndex("by_region_product", (q) =>
        q.eq("regionId", args.toRegionId).eq("productId", args.productId)
      )
      .unique();

    const now = Date.now();
    const newSourceQty = source.stockQty - qty;
    const newDestQty = (dest?.stockQty ?? 0) + qty;

    await ctx.db.patch("branchInventory", source._id, {
      stockQty: newSourceQty,
      updatedBy: admin._id,
      updatedAt: now,
    });

    if (dest) {
      await ctx.db.patch("branchInventory", dest._id, {
        stockQty: newDestQty,
        updatedBy: admin._id,
        updatedAt: now,
      });
    } else {
      await ctx.db.insert("branchInventory", {
        regionId: args.toRegionId,
        productId: args.productId,
        stockQty: newDestQty,
        lowStockThreshold: source.lowStockThreshold,
        batchNumber: source.batchNumber,
        expiryDate: source.expiryDate,
        updatedBy: admin._id,
        updatedAt: now,
      });
    }

    const noteText = args.note?.trim() || "Inter-branch stock transfer";
    await ctx.db.insert("stockMovements", {
      regionId: args.fromRegionId,
      productId: args.productId,
      type: "transfer_out",
      quantityDelta: -qty,
      balanceAfter: newSourceQty,
      note: noteText,
      performedBy: admin._id,
      createdAt: now,
    });
    await ctx.db.insert("stockMovements", {
      regionId: args.toRegionId,
      productId: args.productId,
      type: "transfer_in",
      quantityDelta: qty,
      balanceAfter: newDestQty,
      note: noteText,
      performedBy: admin._id,
      createdAt: now,
    });

    return { ok: true, newSourceQty, newDestQty };
  },
});

/**
 * List recent stock movements (scoped to branch for managers, all for Super Admin).
 */
export const listStockMovements = query({
  args: {
    sessionToken: v.string(),
    regionId: v.optional(v.id("regions")),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const { user } = await requireSession(ctx, args.sessionToken);
    const scopedRegionId = resolveAuthorizedRegionId(user, args.regionId);
    const maxRows = Math.min(100, Math.max(10, args.limit ?? 40));

    const rows = scopedRegionId
      ? await ctx.db
          .query("stockMovements")
          .withIndex("by_region", (q) => q.eq("regionId", scopedRegionId))
          .order("desc")
          .take(maxRows)
      : await ctx.db.query("stockMovements").order("desc").take(maxRows);

    const productIds = Array.from(new Set(rows.map((r) => r.productId)));
    const regionIds = Array.from(new Set(rows.map((r) => r.regionId)));
    const products = await Promise.all(
      productIds.map((id) => ctx.db.get("products", id))
    );
    const regions = await Promise.all(
      regionIds.map((id) => ctx.db.get("regions", id))
    );

    const productMap = new Map(
      products
        .filter((p): p is NonNullable<typeof p> => !!p)
        .map((p) => [p._id, p])
    );
    const regionMap = new Map(
      regions
        .filter((r): r is NonNullable<typeof r> => !!r)
        .map((r) => [r._id, r])
    );

    return rows.map((row) => ({
      ...row,
      productName: productMap.get(row.productId)?.name ?? "Product",
      productSku: productMap.get(row.productId)?.sku ?? "—",
      regionName: regionMap.get(row.regionId)?.name ?? "Branch",
    }));
  },
});

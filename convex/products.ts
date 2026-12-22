import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import {
  assertRegionOwnership,
  requireSession,
  requireSuperAdmin,
  resolveAuthorizedRegionId,
  writeAuditLog,
} from "./lib/authz";

const specValidator = v.object({
  label: v.string(),
  value: v.string(),
});

export const listPublishedProducts = query({
  args: {
    categoryId: v.optional(v.id("categories")),
    regionId: v.optional(v.id("regions")),
    includeAllMaster: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const categories = await ctx.db.query("categories").take(300);
    const visibleCategoryIds = new Set(
      categories.filter((c) => c.visible).map((c) => c._id)
    );

    const products = args.categoryId
      ? await ctx.db
          .query("products")
          .withIndex("by_category", (q) => q.eq("categoryId", args.categoryId!))
          .take(300)
      : await ctx.db
          .query("products")
          .withIndex("by_status", (q) => q.eq("status", "published"))
          .take(300);

    if (args.includeAllMaster) {
      return products
        .filter((p) => {
          if (p.status !== "published") return false;
          if (!visibleCategoryIds.has(p.categoryId)) return false;
          if (!p.regionId) return true;
          return Boolean(args.regionId && p.regionId === args.regionId);
        })
        .sort((a, b) => Number(b.featured) - Number(a.featured));
    }

    const inventoryRows = args.regionId
      ? await ctx.db
          .query("branchInventory")
          .withIndex("by_region", (q) => q.eq("regionId", args.regionId!))
          .take(500)
      : await ctx.db.query("branchInventory").take(500);

    const postedProductIds = new Set(inventoryRows.map((row) => row.productId));
    if (postedProductIds.size === 0) {
      return [];
    }

    return products
      .filter((p) => {
        if (p.status !== "published") return false;
        if (!visibleCategoryIds.has(p.categoryId)) return false;
        if (!postedProductIds.has(p._id)) return false;
        if (!p.regionId) return true;
        return Boolean(args.regionId && p.regionId === args.regionId);
      })
      .sort((a, b) => Number(b.featured) - Number(a.featured));
  },
});

export const getProductBySlug = query({
  args: {
    slug: v.string(),
    regionId: v.optional(v.id("regions")),
  },
  handler: async (ctx, args) => {
    const matches = await ctx.db
      .query("products")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug.trim().toLowerCase()))
      .collect();

    const published = matches.filter((p) => p.status === "published");
    for (const candidate of published) {
      const cat = await ctx.db.get("categories", candidate.categoryId);
      if (!cat || !cat.visible) continue;
      const inv = args.regionId
        ? await ctx.db
            .query("branchInventory")
            .withIndex("by_region_product", (q) =>
              q.eq("regionId", args.regionId!).eq("productId", candidate._id)
            )
            .first()
        : await ctx.db
            .query("branchInventory")
            .withIndex("by_product", (q) => q.eq("productId", candidate._id))
            .first();
      if (inv) {
        return candidate;
      }
    }

    return null;
  },
});

export const listAllProducts = query({
  args: {
    sessionToken: v.string(),
    regionId: v.optional(v.id("regions")),
  },
  handler: async (ctx, args) => {
    const { user } = await requireSession(ctx, args.sessionToken);
    const scopedRegionId = resolveAuthorizedRegionId(user, args.regionId);
    const products = await ctx.db.query("products").take(500);

    if (user.role === "super_admin" && !scopedRegionId) {
      return products.sort((a, b) => b.updatedAt - a.updatedAt);
    }

    // For Regional Managers (or branch-scoped views), hide products inside hidden categories
    const categories = await ctx.db.query("categories").take(300);
    const visibleCategoryIds = new Set(
      categories.filter((c) => c.visible).map((c) => c._id)
    );

    const filtered = products.filter((p) => {
      const inScope = !p.regionId || p.regionId === scopedRegionId;
      if (!inScope) return false;
      if (user.role !== "super_admin" && !visibleCategoryIds.has(p.categoryId)) {
        return false;
      }
      return true;
    });

    return filtered.sort((a, b) => b.updatedAt - a.updatedAt);
  },
});

export const createProduct = mutation({
  args: {
    sessionToken: v.string(),
    sku: v.string(),
    name: v.string(),
    slug: v.string(),
    categoryId: v.id("categories"),
    shortDescription: v.string(),
    description: v.string(),
    images: v.array(v.string()),
    specifications: v.array(specValidator),
    complianceBadges: v.array(v.string()),
    moq: v.string(),
    leadTime: v.string(),
    status: v.union(v.literal("published"), v.literal("draft")),
    featured: v.boolean(),
    regionId: v.optional(v.id("regions")),
  },
  handler: async (ctx, args) => {
    const { user } = await requireSuperAdmin(ctx, args.sessionToken);
    const targetRegionId = args.regionId;

    const slug = args.slug.trim().toLowerCase();
    const sameSlug = await ctx.db
      .query("products")
      .withIndex("by_slug", (q) => q.eq("slug", slug))
      .collect();
    const duplicate = sameSlug.find((p) => p.regionId === targetRegionId);
    if (duplicate) {
      throw new ConvexError(
        `Product slug "${slug}" already exists in this scope.`
      );
    }

    const category = await ctx.db.get("categories", args.categoryId);
    if (!category) throw new ConvexError("Selected category not found.");
    // A regional manager can attach products to a global category or their own region's category.
    if (category.regionId && user.role !== "super_admin") {
      assertRegionOwnership(user, category.regionId);
    }

    const now = Date.now();
    const id = await ctx.db.insert("products", {
      sku: args.sku.trim().toUpperCase(),
      name: args.name.trim(),
      slug,
      categoryId: args.categoryId,
      shortDescription: args.shortDescription.trim(),
      description: args.description.trim(),
      images:
        args.images.length > 0
          ? args.images
          : ["/images/sterile-storage-hero.jpg"],
      specifications: args.specifications,
      complianceBadges: args.complianceBadges,
      moq: args.moq.trim(),
      leadTime: args.leadTime.trim(),
      status: args.status,
      outOfStock: false,
      featured: args.featured,
      regionId: targetRegionId,
      createdBy: user._id,
      createdAt: now,
      updatedAt: now,
    });

    await writeAuditLog(ctx, {
      userId: user._id,
      action: "product.created",
      resourceType: "product",
      resourceId: id,
      regionId: targetRegionId,
      metadata: {
        sku: args.sku.trim().toUpperCase(),
        status: args.status,
        scope: targetRegionId ? "region" : "global",
      },
    });

    return id;
  },
});

export const updateProduct = mutation({
  args: {
    sessionToken: v.string(),
    productId: v.id("products"),
    sku: v.string(),
    name: v.string(),
    slug: v.string(),
    categoryId: v.id("categories"),
    shortDescription: v.string(),
    description: v.string(),
    images: v.array(v.string()),
    specifications: v.array(specValidator),
    complianceBadges: v.array(v.string()),
    moq: v.string(),
    leadTime: v.string(),
    status: v.union(v.literal("published"), v.literal("draft")),
    featured: v.boolean(),
  },
  handler: async (ctx, args) => {
    const { user } = await requireSession(ctx, args.sessionToken);
    const existing = await ctx.db.get("products", args.productId);
    if (!existing) throw new ConvexError("Product not found.");

    // Regional Managers can ONLY edit products belonging to their own region.
    assertRegionOwnership(user, existing.regionId);

    const slug = args.slug.trim().toLowerCase();
    const sameSlug = await ctx.db
      .query("products")
      .withIndex("by_slug", (q) => q.eq("slug", slug))
      .collect();
    const duplicate = sameSlug.find(
      (p) => p._id !== args.productId && p.regionId === existing.regionId
    );
    if (duplicate) {
      throw new ConvexError(
        `Product slug "${slug}" already exists in this scope.`
      );
    }

    const category = await ctx.db.get("categories", args.categoryId);
    if (!category) throw new ConvexError("Selected category not found.");
    if (category.regionId && user.role !== "super_admin") {
      assertRegionOwnership(user, category.regionId);
    }

    await ctx.db.patch("products", args.productId, {
      sku: args.sku.trim().toUpperCase(),
      name: args.name.trim(),
      slug,
      categoryId: args.categoryId,
      shortDescription: args.shortDescription.trim(),
      description: args.description.trim(),
      images:
        args.images.length > 0 ? args.images : existing.images,
      specifications: args.specifications,
      complianceBadges: args.complianceBadges,
      moq: args.moq.trim(),
      leadTime: args.leadTime.trim(),
      status: args.status,
      featured: args.featured,
      updatedAt: Date.now(),
    });

    await writeAuditLog(ctx, {
      userId: user._id,
      action: "product.updated",
      resourceType: "product",
      resourceId: args.productId,
      regionId: existing.regionId,
    });

    return { ok: true };
  },
});

export const toggleProductStatus = mutation({
  args: {
    sessionToken: v.string(),
    productId: v.id("products"),
  },
  handler: async (ctx, args) => {
    const { user } = await requireSession(ctx, args.sessionToken);
    const existing = await ctx.db.get("products", args.productId);
    if (!existing) throw new ConvexError("Product not found.");

    assertRegionOwnership(user, existing.regionId);

    const nextStatus = existing.status === "published" ? "draft" : "published";
    await ctx.db.patch("products", args.productId, {
      status: nextStatus,
      updatedAt: Date.now(),
    });

    await writeAuditLog(ctx, {
      userId: user._id,
      action: nextStatus === "published" ? "product.published" : "product.drafted",
      resourceType: "product",
      resourceId: args.productId,
      regionId: existing.regionId,
    });

    return { status: nextStatus };
  },
});

export const deleteProduct = mutation({
  args: {
    sessionToken: v.string(),
    productId: v.id("products"),
  },
  handler: async (ctx, args) => {
    const { user } = await requireSession(ctx, args.sessionToken);
    const existing = await ctx.db.get("products", args.productId);
    if (!existing) throw new ConvexError("Product not found.");

    assertRegionOwnership(user, existing.regionId);

    await ctx.db.delete("products", args.productId);

    await writeAuditLog(ctx, {
      userId: user._id,
      action: "product.deleted",
      resourceType: "product",
      resourceId: args.productId,
      regionId: existing.regionId,
      metadata: { sku: existing.sku },
    });

    return { ok: true };
  },
});

/**
 * Allows Regional Managers to toggle Out of Stock ONLY on their own region's products
 * (and Super Admin on any product), so one branch never disrupts another branch.
 */
export const setProductStockStatus = mutation({
  args: {
    sessionToken: v.string(),
    productId: v.id("products"),
    outOfStock: v.boolean(),
  },
  handler: async (ctx, args) => {
    const { user } = await requireSession(ctx, args.sessionToken);
    const existing = await ctx.db.get("products", args.productId);
    if (!existing) throw new ConvexError("Product not found.");

    assertRegionOwnership(user, existing.regionId);

    await ctx.db.patch("products", args.productId, {
      outOfStock: args.outOfStock,
      status: args.outOfStock ? "draft" : existing.status,
      updatedAt: Date.now(),
    });

    await writeAuditLog(ctx, {
      userId: user._id,
      action: args.outOfStock ? "product.marked_out_of_stock" : "product.marked_in_stock",
      resourceType: "product",
      resourceId: args.productId,
      regionId: existing.regionId,
      metadata: { sku: existing.sku },
    });

    return { outOfStock: args.outOfStock };
  },
});

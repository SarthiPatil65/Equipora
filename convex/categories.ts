import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import {
  assertRegionOwnership,
  requireSession,
  requireSuperAdmin,
  resolveAuthorizedRegionId,
  writeAuditLog,
} from "./lib/authz";

export const listPublicCategories = query({
  args: {
    regionId: v.optional(v.id("regions")),
  },
  handler: async (ctx, args) => {
    const categories = await ctx.db.query("categories").take(200);
    return categories
      .filter((c) => {
        if (!c.visible) return false;
        if (!c.regionId) return true; // Global category
        return Boolean(args.regionId && c.regionId === args.regionId);
      })
      .sort((a, b) => a.displayOrder - b.displayOrder);
  },
});

export const listAllCategories = query({
  args: {
    sessionToken: v.string(),
    regionId: v.optional(v.id("regions")),
  },
  handler: async (ctx, args) => {
    const { user } = await requireSession(ctx, args.sessionToken);
    const scopedRegionId = resolveAuthorizedRegionId(user, args.regionId);
    const categories = await ctx.db.query("categories").take(300);

    const filtered =
      user.role === "super_admin" && !scopedRegionId
        ? categories
        : categories.filter((c) => {
            const inScope = !c.regionId || c.regionId === scopedRegionId;
            if (!inScope) return false;
            // Hide disabled categories from Regional Managers
            if (user.role !== "super_admin" && !c.visible) return false;
            return true;
          });

    return filtered.sort((a, b) => a.displayOrder - b.displayOrder);
  },
});

export const createCategory = mutation({
  args: {
    sessionToken: v.string(),
    name: v.string(),
    slug: v.string(),
    description: v.string(),
    image: v.string(),
    icon: v.string(),
    visible: v.boolean(),
    displayOrder: v.number(),
    regionId: v.optional(v.id("regions")),
  },
  handler: async (ctx, args) => {
    const { user } = await requireSuperAdmin(ctx, args.sessionToken);
    const targetRegionId = args.regionId;

    const slug = args.slug.trim().toLowerCase();
    const sameSlug = await ctx.db
      .query("categories")
      .withIndex("by_slug", (q) => q.eq("slug", slug))
      .collect();

    const duplicate = sameSlug.find((c) => c.regionId === targetRegionId);
    if (duplicate) {
      throw new ConvexError(
        `Category slug "${slug}" already exists in this scope.`
      );
    }

    const id = await ctx.db.insert("categories", {
      name: args.name.trim(),
      slug,
      description: args.description.trim(),
      image: args.image.trim() || "/images/sterile-storage-hero.jpg",
      icon: args.icon.trim() || "ShieldCheck",
      visible: args.visible,
      displayOrder: args.displayOrder,
      regionId: targetRegionId,
      createdBy: user._id,
      updatedAt: Date.now(),
    });

    await writeAuditLog(ctx, {
      userId: user._id,
      action: "category.created",
      resourceType: "category",
      resourceId: id,
      regionId: targetRegionId,
      metadata: {
        name: args.name.trim(),
        slug,
        scope: targetRegionId ? "region" : "global",
      },
    });

    return id;
  },
});

export const updateCategory = mutation({
  args: {
    sessionToken: v.string(),
    categoryId: v.id("categories"),
    name: v.string(),
    slug: v.string(),
    description: v.string(),
    image: v.string(),
    visible: v.boolean(),
    displayOrder: v.number(),
  },
  handler: async (ctx, args) => {
    const { user } = await requireSession(ctx, args.sessionToken);
    const existing = await ctx.db.get("categories", args.categoryId);
    if (!existing) throw new ConvexError("Category not found.");

    // Regional Managers can ONLY edit categories belonging to their own region.
    // Global categories (regionId === undefined) are protected from regional edits.
    assertRegionOwnership(user, existing.regionId);

    const slug = args.slug.trim().toLowerCase();
    const sameSlug = await ctx.db
      .query("categories")
      .withIndex("by_slug", (q) => q.eq("slug", slug))
      .collect();
    const duplicate = sameSlug.find(
      (c) => c._id !== args.categoryId && c.regionId === existing.regionId
    );
    if (duplicate) {
      throw new ConvexError(
        `Category slug "${slug}" already exists in this scope.`
      );
    }

    await ctx.db.patch("categories", args.categoryId, {
      name: args.name.trim(),
      slug,
      description: args.description.trim(),
      image: args.image.trim() || existing.image,
      visible: args.visible,
      displayOrder: args.displayOrder,
      updatedAt: Date.now(),
    });

    await writeAuditLog(ctx, {
      userId: user._id,
      action: "category.updated",
      resourceType: "category",
      resourceId: args.categoryId,
      regionId: existing.regionId,
    });

    return { ok: true };
  },
});

export const toggleCategoryVisibility = mutation({
  args: {
    sessionToken: v.string(),
    categoryId: v.id("categories"),
  },
  handler: async (ctx, args) => {
    const { user } = await requireSession(ctx, args.sessionToken);
    const existing = await ctx.db.get("categories", args.categoryId);
    if (!existing) throw new ConvexError("Category not found.");

    assertRegionOwnership(user, existing.regionId);

    const nextVisible = !existing.visible;
    await ctx.db.patch("categories", args.categoryId, {
      visible: nextVisible,
      updatedAt: Date.now(),
    });

    await writeAuditLog(ctx, {
      userId: user._id,
      action: nextVisible ? "category.shown" : "category.hidden",
      resourceType: "category",
      resourceId: args.categoryId,
      regionId: existing.regionId,
    });

    return { visible: nextVisible };
  },
});

export const deleteCategory = mutation({
  args: {
    sessionToken: v.string(),
    categoryId: v.id("categories"),
  },
  handler: async (ctx, args) => {
    const { user } = await requireSession(ctx, args.sessionToken);
    const existing = await ctx.db.get("categories", args.categoryId);
    if (!existing) throw new ConvexError("Category not found.");

    assertRegionOwnership(user, existing.regionId);

    const linkedProduct = await ctx.db
      .query("products")
      .withIndex("by_category", (q) => q.eq("categoryId", args.categoryId))
      .first();
    if (linkedProduct) {
      throw new ConvexError(
        "Cannot delete a category that still has products assigned to it."
      );
    }

    await ctx.db.delete("categories", args.categoryId);

    await writeAuditLog(ctx, {
      userId: user._id,
      action: "category.deleted",
      resourceType: "category",
      resourceId: args.categoryId,
      regionId: existing.regionId,
      metadata: { name: existing.name },
    });

    return { ok: true };
  },
});

import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import {
  requireSession,
  requireSuperAdmin,
  resolveAuthorizedRegionId,
  writeAuditLog,
} from "./lib/authz";

export const listCatalogues = query({
  args: {
    regionId: v.optional(v.id("regions")),
  },
  handler: async (ctx, args) => {
    const docs = await ctx.db.query("catalogues").take(200);
    return docs
      .filter((d) => {
        if (!d.regionId) return true; // Global catalogue
        return Boolean(args.regionId && d.regionId === args.regionId);
      })
      .sort((a, b) => b.uploadedAt - a.uploadedAt);
  },
});

export const listManageableCatalogues = query({
  args: {
    sessionToken: v.string(),
    regionId: v.optional(v.id("regions")),
  },
  handler: async (ctx, args) => {
    const { user } = await requireSession(ctx, args.sessionToken);
    const scopedRegionId = resolveAuthorizedRegionId(user, args.regionId);
    const docs = await ctx.db.query("catalogues").take(200);

    const filtered =
      user.role === "super_admin" && !scopedRegionId
        ? docs
        : docs.filter((d) => !d.regionId || d.regionId === scopedRegionId);

    return filtered.sort((a, b) => b.uploadedAt - a.uploadedAt);
  },
});

export const createCatalogue = mutation({
  args: {
    sessionToken: v.string(),
    title: v.string(),
    description: v.string(),
    categoryId: v.optional(v.id("categories")),
    categoryLabel: v.string(),
    version: v.string(),
    year: v.number(),
    pageCount: v.number(),
    fileSize: v.string(),
    fileName: v.string(),
    storageId: v.optional(v.id("_storage")),
    downloadUrl: v.string(),
    regionId: v.optional(v.id("regions")),
  },
  handler: async (ctx, args) => {
    const { user } = await requireSuperAdmin(ctx, args.sessionToken);
    const targetRegionId = args.regionId;

    const id = await ctx.db.insert("catalogues", {
      title: args.title.trim(),
      description: args.description.trim(),
      categoryId: args.categoryId,
      categoryLabel: args.categoryLabel.trim(),
      version: args.version.trim(),
      year: args.year,
      pageCount: args.pageCount,
      fileSize: args.fileSize.trim(),
      fileName: args.fileName.trim(),
      storageId: args.storageId,
      downloadUrl: args.downloadUrl.trim(),
      downloads: 0,
      regionId: targetRegionId,
      createdBy: user._id,
      uploadedAt: Date.now(),
    });

    await writeAuditLog(ctx, {
      userId: user._id,
      action: "catalogue.created",
      resourceType: "catalogue",
      resourceId: id,
      regionId: targetRegionId,
      metadata: {
        title: args.title.trim(),
        scope: targetRegionId ? "region" : "global",
      },
    });

    return id;
  },
});

export const updateCatalogue = mutation({
  args: {
    sessionToken: v.string(),
    catalogueId: v.id("catalogues"),
    title: v.string(),
    description: v.string(),
    categoryLabel: v.string(),
    version: v.string(),
    year: v.number(),
    pageCount: v.number(),
    fileSize: v.string(),
    fileName: v.string(),
    downloadUrl: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { user } = await requireSuperAdmin(ctx, args.sessionToken);
    const existing = await ctx.db.get("catalogues", args.catalogueId);
    if (!existing) throw new ConvexError("Catalogue not found.");

    await ctx.db.patch("catalogues", args.catalogueId, {
      title: args.title.trim(),
      description: args.description.trim(),
      categoryLabel: args.categoryLabel.trim(),
      version: args.version.trim(),
      year: args.year,
      pageCount: args.pageCount,
      fileSize: args.fileSize.trim(),
      fileName: args.fileName.trim(),
      ...(args.downloadUrl !== undefined
        ? { downloadUrl: args.downloadUrl.trim() }
        : {}),
    });

    await writeAuditLog(ctx, {
      userId: user._id,
      action: "catalogue.updated",
      resourceType: "catalogue",
      resourceId: args.catalogueId,
      regionId: existing.regionId,
    });

    return { ok: true };
  },
});

export const incrementCatalogueDownload = mutation({
  args: { catalogueId: v.id("catalogues") },
  handler: async (ctx, args) => {
    const existing = await ctx.db.get("catalogues", args.catalogueId);
    if (!existing) return { ok: false };
    await ctx.db.patch("catalogues", args.catalogueId, {
      downloads: existing.downloads + 1,
    });
    return { ok: true };
  },
});

export const deleteCatalogue = mutation({
  args: {
    sessionToken: v.string(),
    catalogueId: v.id("catalogues"),
  },
  handler: async (ctx, args) => {
    const { user } = await requireSuperAdmin(ctx, args.sessionToken);
    const existing = await ctx.db.get("catalogues", args.catalogueId);
    if (!existing) throw new ConvexError("Catalogue not found.");

    if (existing.storageId) {
      await ctx.storage.delete(existing.storageId);
    }
    await ctx.db.delete("catalogues", args.catalogueId);

    await writeAuditLog(ctx, {
      userId: user._id,
      action: "catalogue.deleted",
      resourceType: "catalogue",
      resourceId: args.catalogueId,
      regionId: existing.regionId,
      metadata: { title: existing.title },
    });

    return { ok: true };
  },
});

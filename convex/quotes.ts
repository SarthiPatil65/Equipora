import { ConvexError, v } from "convex/values";
import { internalMutation, mutation, query } from "./_generated/server";
import { assertRegionOwnership, requireSession, writeAuditLog } from "./lib/authz";

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * Creates a formal quotation from an enquiry.
 * - Enforces branch ownership for Regional Managers.
 * - Computes subtotal, discount, taxable amount, GST, and grand total server-side.
 * - Automatically attaches `/quotes/<id>` onto the enquiry so the buyer sees
 *   the downloadable PDF right inside "My Enquiries".
 */
export const createQuote = mutation({
  args: {
    sessionToken: v.string(),
    enquiryId: v.id("enquiries"),
    productName: v.string(),
    unitPrice: v.number(),
    quantity: v.number(),
    moq: v.string(),
    discountPercent: v.number(),
    gstPercent: v.number(),
    validUntil: v.string(),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { user } = await requireSession(ctx, args.sessionToken);
    const enquiry = await ctx.db.get("enquiries", args.enquiryId);
    if (!enquiry) throw new ConvexError("Enquiry not found.");

    assertRegionOwnership(user, enquiry.regionId);

    if (args.unitPrice <= 0 || args.quantity <= 0) {
      throw new ConvexError("Unit price and quantity must be greater than zero.");
    }
    if (args.discountPercent < 0 || args.discountPercent > 100) {
      throw new ConvexError("Discount must be between 0% and 100%.");
    }
    if (args.gstPercent < 0 || args.gstPercent > 100) {
      throw new ConvexError("GST must be between 0% and 100%.");
    }

    // Resolve the branch inventory item so we can deduct the quoted quantity atomically
    const now = Date.now();
    const quoteNumber = `QT-${new Date(now).getUTCFullYear()}-${String(now).slice(-5)}`;
    let targetProductId = enquiry.productId;
    if (!targetProductId) {
      const skuMatch =
        args.productName.match(/\b(EQ-[A-Z]+-\d+)\b/i) ??
        enquiry.productName?.match(/\b(EQ-[A-Z]+-\d+)\b/i);
      if (skuMatch?.[1]) {
        const skuUpper = skuMatch[1].toUpperCase();
        const products = await ctx.db.query("products").take(300);
        const found = products.find((p) => p.sku.toUpperCase() === skuUpper);
        if (found) targetProductId = found._id;
      }
    }

    let deductedQty = 0;
    if (enquiry.regionId && targetProductId) {
      const inv = await ctx.db
        .query("branchInventory")
        .withIndex("by_region_product", (q) =>
          q.eq("regionId", enquiry.regionId!).eq("productId", targetProductId!)
        )
        .first();

      if (inv) {
        if (inv.stockQty < args.quantity) {
          throw new ConvexError(
            `Insufficient stock in branch inventory. Available: ${inv.stockQty}, Requested: ${args.quantity}.`
          );
        }
        const nextBalance = inv.stockQty - args.quantity;
        await ctx.db.patch("branchInventory", inv._id, {
          stockQty: nextBalance,
          updatedBy: user._id,
          updatedAt: now,
        });
        await ctx.db.insert("stockMovements", {
          regionId: enquiry.regionId,
          productId: targetProductId,
          type: "quote_completed",
          quantityDelta: -args.quantity,
          balanceAfter: nextBalance,
          note: `Quote ${quoteNumber} for ${enquiry.organisation}`,
          batchNumber: inv.batchNumber,
          expiryDate: inv.expiryDate,
          performedBy: user._id,
          createdAt: now,
        });
        deductedQty = args.quantity;
      }
    }

    // Authoritative server-side math
    const subtotal = round2(args.unitPrice * args.quantity);
    const discountAmount = round2((subtotal * args.discountPercent) / 100);
    const taxableAmount = round2(subtotal - discountAmount);
    const gstAmount = round2((taxableAmount * args.gstPercent) / 100);
    const grandTotal = round2(taxableAmount + gstAmount);

    const quoteId = await ctx.db.insert("quotes", {
      quoteNumber,
      enquiryId: enquiry._id,
      regionId: enquiry.regionId,
      createdBy: user._id,
      organisation: enquiry.organisation,
      buyerName: enquiry.fullName,
      buyerEmail: enquiry.email,
      buyerPhone: enquiry.phone,
      productName: args.productName.trim() || enquiry.productName || "Medical Equipment Supply",
      unitPrice: args.unitPrice,
      quantity: args.quantity,
      moq: args.moq.trim() || "1 carton",
      discountPercent: args.discountPercent,
      gstPercent: args.gstPercent,
      subtotal,
      discountAmount,
      taxableAmount,
      gstAmount,
      grandTotal,
      validUntil: args.validUntil,
      notes: args.notes?.trim() || undefined,
      createdAt: now,
      updatedAt: now,
    });

    const quoteUrl = `/quotes/${quoteId}`;
    const shouldMoveToContacted = enquiry.status === "new";

    await ctx.db.patch("enquiries", enquiry._id, {
      quotePdfUrl: quoteUrl,
      ...(shouldMoveToContacted ? { status: "contacted" as const } : {}),
      updatedAt: now,
    });

    if (shouldMoveToContacted && enquiry.regionId) {
      const region = await ctx.db.get("regions", enquiry.regionId);
      if (region) {
        await ctx.db.patch("regions", region._id, {
          newEnquiryCount: Math.max(0, (region.newEnquiryCount ?? 0) - 1),
          contactedEnquiryCount: (region.contactedEnquiryCount ?? 0) + 1,
          updatedAt: now,
        });
      }
    }

    await writeAuditLog(ctx, {
      userId: user._id,
      action: "quote.created",
      resourceType: "quote",
      resourceId: quoteId,
      regionId: enquiry.regionId,
      metadata: { quoteNumber, grandTotal, deductedQty },
    });

    return { quoteId, quoteNumber, quoteUrl, grandTotal };
  },
});

/**
 * Public read for a shareable quote link (`/quotes/[id]`).
 */
export const getPublicQuote = query({
  args: { quoteId: v.id("quotes") },
  handler: async (ctx, args) => {
    const quote = await ctx.db.get("quotes", args.quoteId);
    if (!quote) return null;

    const region = quote.regionId
      ? await ctx.db.get("regions", quote.regionId)
      : null;

    return {
      ...quote,
      branchName:
        region && region.code !== "UNASSIGNED" ? region.name : "Equipora HQ",
    };
  },
});

/**
 * One-shot idempotent backfill: deducts branchInventory for any existing quotes
 * created before automatic stock deduction was added.
 */
export const reconcileExistingQuotesStock = internalMutation({
  args: {},
  handler: async (ctx) => {
    const quotes = await ctx.db.query("quotes").collect();
    const movements = await ctx.db.query("stockMovements").collect();
    const products = await ctx.db.query("products").collect();
    let adjusted = 0;

    for (const q of quotes) {
      if (!q.regionId) continue;
      // Skip if we already recorded a stock movement for this quoteNumber
      const alreadyLogged = movements.some(
        (m) =>
          m.regionId === q.regionId &&
          m.type === "quote_completed" &&
          (m.note ?? "").includes(q.quoteNumber)
      );
      if (alreadyLogged) continue;

      const enquiry = await ctx.db.get("enquiries", q.enquiryId);
      let targetProductId = enquiry?.productId;
      if (!targetProductId) {
        const skuMatch =
          q.productName.match(/\b(EQ-[A-Z]+-\d+)\b/i) ??
          enquiry?.productName?.match(/\b(EQ-[A-Z]+-\d+)\b/i);
        if (skuMatch?.[1]) {
          const skuUpper = skuMatch[1].toUpperCase();
          const found = products.find((p) => p.sku.toUpperCase() === skuUpper);
          if (found) targetProductId = found._id;
        }
      }
      if (!targetProductId) continue;

      const inv = await ctx.db
        .query("branchInventory")
        .withIndex("by_region_product", (idx) =>
          idx.eq("regionId", q.regionId!).eq("productId", targetProductId!)
        )
        .first();
      if (!inv) continue;

      const nextBalance = Math.max(0, inv.stockQty - q.quantity);
      const now = Date.now();
      await ctx.db.patch("branchInventory", inv._id, {
        stockQty: nextBalance,
        updatedAt: now,
      });
      await ctx.db.insert("stockMovements", {
        regionId: q.regionId,
        productId: targetProductId,
        type: "quote_completed",
        quantityDelta: -q.quantity,
        balanceAfter: nextBalance,
        note: `Quote ${q.quoteNumber} for ${q.organisation}`,
        batchNumber: inv.batchNumber,
        expiryDate: inv.expiryDate,
        performedBy: q.createdBy,
        createdAt: now,
      });
      adjusted += 1;
    }

    return { ok: true, adjusted, totalQuotes: quotes.length };
  },
});

import { NextResponse } from "next/server";
import { ConvexHttpClient } from "convex/browser";
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import {
  convexApi,
  type ConvexCatalogue,
  type ConvexCategory,
  type ConvexProduct,
} from "@/lib/convex-api";

const PAGE_W = 595.28; // A4 width in pt
const PAGE_H = 841.89; // A4 height in pt
const MARGIN_X = 44;
const CONTENT_W = PAGE_W - MARGIN_X * 2;
const BRAND_TEAL = rgb(0.059, 0.463, 0.431); // #0f766e
const BRAND_DARK = rgb(0.082, 0.145, 0.173);
const TEXT_MAIN = rgb(0.12, 0.16, 0.2);
const TEXT_MUTED = rgb(0.42, 0.46, 0.51);
const BG_LIGHT = rgb(0.955, 0.97, 0.968);
const BORDER_COLOR = rgb(0.84, 0.88, 0.88);
const WHITE = rgb(1, 1, 1);

/** Replace Unicode punctuation unsupported by WinAnsi standard PDF fonts. */
function pdfSafe(input: string): string {
  return (input ?? "")
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2022|\u00B7/g, "|")
    .replace(/\u00D7/g, "x")
    .replace(/\u2192/g, "->")
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function wrapText(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const safe = pdfSafe(text);
  if (!safe) return [];
  const words = safe.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const candidate = line ? `${line} ${w}` : w;
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      line = candidate;
    } else {
      if (line) lines.push(line);
      line = w;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const url = new URL(request.url);
    const isInline = url.searchParams.get("inline") === "1";
    const regionId = url.searchParams.get("region") || undefined;

    const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;
    if (!convexUrl) {
      return NextResponse.json(
        { error: "NEXT_PUBLIC_CONVEX_URL is not configured." },
        { status: 500 }
      );
    }

    const client = new ConvexHttpClient(convexUrl);
    const [cataloguesRaw, categoriesRaw, productsRaw, regionsRaw] =
      await Promise.all([
        client.query(convexApi.catalogues.listCatalogues, regionId ? { regionId } : {}),
        client.query(convexApi.categories.listPublicCategories, regionId ? { regionId } : {}),
        client.query(
          convexApi.products.listPublishedProducts,
          regionId
            ? { regionId } // Branch-scoped: ONLY products posted/stocked in this branch
            : { includeAllMaster: true } // Global Master: all published master products
        ),
        regionId
          ? client.query(convexApi.auth.listPublicActiveRegions, {})
          : Promise.resolve([]),
      ]);

    const catalogues = (cataloguesRaw ?? []) as ConvexCatalogue[];
    const categories = (categoriesRaw ?? []) as ConvexCategory[];
    const products = (productsRaw ?? []) as ConvexProduct[];
    const branchName = regionId
      ? (regionsRaw as Array<{ _id: string; name: string }>).find(
          (r) => r._id === regionId
        )?.name
      : undefined;

    const catalogue =
      id === "master"
        ? null
        : catalogues.find((c) => c._id === id) ?? null;

    if (id !== "master" && !catalogue) {
      return NextResponse.json(
        { error: "Catalogue not found." },
        { status: 404 }
      );
    }

    const scopedCategories = (
      catalogue?.categoryId
        ? categories.filter((c) => c._id === catalogue.categoryId)
        : categories
    ).filter((c) => products.some((p) => p.categoryId === c._id));

    const scopedCategoryIds = new Set(scopedCategories.map((c) => c._id));
    const scopedProducts = catalogue?.categoryId
      ? products.filter((p) => p.categoryId === catalogue.categoryId)
      : products.filter((p) => scopedCategoryIds.has(p.categoryId));

    const baseTitle = catalogue?.title ?? "Equipora Master Product Catalogue";
    const title = branchName ? `${baseTitle} (${branchName})` : baseTitle;
    const description =
      catalogue?.description ??
      "Auto-generated institutional B2B medical equipment catalogue reflecting all live published products and technical specifications.";
    const divisionLabel = branchName
      ? `${catalogue?.categoryLabel ?? "All Divisions"} - ${branchName} Branch`
      : (catalogue?.categoryLabel ?? "All Divisions");
    const versionLabel = catalogue ? `${catalogue.version} | ${catalogue.year}` : `Live | ${new Date().getFullYear()}`;
    const rawFileName =
      catalogue?.fileName || "Equipora-Master-Catalogue.pdf";
    const fileName = pdfSafe(
      branchName
        ? rawFileName.replace(/\.pdf$/i, `-${branchName}.pdf`)
        : rawFileName
    ).replace(/[^a-zA-Z0-9._-]/g, "_");

    // Build PDF document
    const pdfDoc = await PDFDocument.create();
    pdfDoc.setTitle(pdfSafe(title));
    pdfDoc.setAuthor("Equipora");
    pdfDoc.setSubject(pdfSafe(divisionLabel));
    pdfDoc.setCreator("Equipora Automatic Catalogue Generator");

    const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    // --- COVER PAGE ---
    const cover = pdfDoc.addPage([PAGE_W, PAGE_H]);
    cover.drawRectangle({
      x: 0,
      y: PAGE_H - 120,
      width: PAGE_W,
      height: 120,
      color: BRAND_TEAL,
    });
    cover.drawText("EQUIPORA", {
      x: MARGIN_X,
      y: PAGE_H - 58,
      size: 24,
      font: fontBold,
      color: WHITE,
    });
    cover.drawText("CLINICAL-GRADE B2B HEALTHCARE EQUIPMENT", {
      x: MARGIN_X,
      y: PAGE_H - 80,
      size: 9,
      font: fontRegular,
      color: rgb(0.84, 0.96, 0.95),
    });

    // Division pill
    cover.drawRectangle({
      x: MARGIN_X,
      y: PAGE_H - 185,
      width: Math.min(220, fontBold.widthOfTextAtSize(pdfSafe(divisionLabel).toUpperCase(), 9) + 24),
      height: 22,
      color: BG_LIGHT,
      borderColor: BRAND_TEAL,
      borderWidth: 0.75,
    });
    cover.drawText(pdfSafe(divisionLabel).toUpperCase(), {
      x: MARGIN_X + 12,
      y: PAGE_H - 177,
      size: 9,
      font: fontBold,
      color: BRAND_TEAL,
    });

    // Title
    const titleLines = wrapText(title, fontBold, 28, CONTENT_W);
    let cy = PAGE_H - 235;
    for (const line of titleLines) {
      cover.drawText(line, {
        x: MARGIN_X,
        y: cy,
        size: 28,
        font: fontBold,
        color: BRAND_DARK,
      });
      cy -= 34;
    }

    // Description
    cy -= 8;
    const descLines = wrapText(description, fontRegular, 11.5, CONTENT_W - 20);
    for (const line of descLines) {
      cover.drawText(line, {
        x: MARGIN_X,
        y: cy,
        size: 11.5,
        font: fontRegular,
        color: TEXT_MUTED,
      });
      cy -= 17;
    }

    // Summary stats box
    const boxY = cy - 95;
    cover.drawRectangle({
      x: MARGIN_X,
      y: boxY,
      width: CONTENT_W,
      height: 70,
      color: BG_LIGHT,
      borderColor: BORDER_COLOR,
      borderWidth: 1,
    });

    const stats = [
      { label: "VERSION", value: pdfSafe(versionLabel) },
      { label: "CATEGORIES", value: String(scopedCategories.length) },
      { label: "PUBLISHED SKUS", value: String(scopedProducts.length) },
      { label: "GENERATED", value: new Date().toLocaleDateString("en-GB") },
    ];
    const colW = CONTENT_W / stats.length;
    stats.forEach((s, i) => {
      const sx = MARGIN_X + i * colW + 14;
      cover.drawText(s.label, {
        x: sx,
        y: boxY + 46,
        size: 7.5,
        font: fontBold,
        color: TEXT_MUTED,
      });
      cover.drawText(s.value, {
        x: sx,
        y: boxY + 24,
        size: 13,
        font: fontBold,
        color: BRAND_DARK,
      });
    });

    // Cover footer
    cover.drawLine({
      start: { x: MARGIN_X, y: 74 },
      end: { x: PAGE_W - MARGIN_X, y: 74 },
      thickness: 0.75,
      color: BORDER_COLOR,
    });
    cover.drawText(
      "ISO 13485 & CE Marked Medical Supplies  |  Auto-generated from live Equipora database",
      {
        x: MARGIN_X,
        y: 54,
        size: 8.5,
        font: fontRegular,
        color: TEXT_MUTED,
      }
    );

    // --- PRODUCT PAGES ---
    let page: PDFPage = pdfDoc.addPage([PAGE_W, PAGE_H]);
    let y = PAGE_H - 56;

    const addHeader = (p: PDFPage) => {
      p.drawText("EQUIPORA", {
        x: MARGIN_X,
        y: PAGE_H - 30,
        size: 9,
        font: fontBold,
        color: BRAND_TEAL,
      });
      const rightTxt = pdfSafe(title);
      const rw = fontRegular.widthOfTextAtSize(rightTxt, 8);
      p.drawText(rightTxt, {
        x: Math.max(MARGIN_X + 80, PAGE_W - MARGIN_X - rw),
        y: PAGE_H - 30,
        size: 8,
        font: fontRegular,
        color: TEXT_MUTED,
      });
      p.drawLine({
        start: { x: MARGIN_X, y: PAGE_H - 38 },
        end: { x: PAGE_W - MARGIN_X, y: PAGE_H - 38 },
        thickness: 0.5,
        color: BORDER_COLOR,
      });
    };

    const newPage = () => {
      page = pdfDoc.addPage([PAGE_W, PAGE_H]);
      addHeader(page);
      y = PAGE_H - 60;
    };

    addHeader(page);

    if (scopedCategories.length === 0 || scopedProducts.length === 0) {
      page.drawText("No published products found for this catalogue yet.", {
        x: MARGIN_X,
        y: y - 20,
        size: 11,
        font: fontRegular,
        color: TEXT_MUTED,
      });
    } else {
      for (const cat of scopedCategories) {
        const catProducts = scopedProducts.filter((p) => p.categoryId === cat._id);
        if (catProducts.length === 0) continue;

        if (y < 180) newPage();

        // Category banner
        page.drawRectangle({
          x: MARGIN_X,
          y: y - 28,
          width: CONTENT_W,
          height: 28,
          color: BRAND_TEAL,
        });
        page.drawText(pdfSafe(cat.name).toUpperCase(), {
          x: MARGIN_X + 12,
          y: y - 18,
          size: 11,
          font: fontBold,
          color: WHITE,
        });
        const skuCountTxt = `${catProducts.length} SKU${catProducts.length === 1 ? "" : "s"}`;
        page.drawText(skuCountTxt, {
          x: PAGE_W - MARGIN_X - 12 - fontRegular.widthOfTextAtSize(skuCountTxt, 9),
          y: y - 18,
          size: 9,
          font: fontRegular,
          color: rgb(0.85, 0.96, 0.95),
        });
        y -= 38;

        const catDescLines = wrapText(cat.description, fontRegular, 9, CONTENT_W);
        for (const l of catDescLines.slice(0, 2)) {
          page.drawText(l, {
            x: MARGIN_X,
            y,
            size: 9,
            font: fontRegular,
            color: TEXT_MUTED,
          });
          y -= 12;
        }
        y -= 6;

        // Product cards
        for (const prod of catProducts) {
          const descLines = wrapText(prod.shortDescription, fontRegular, 8.5, CONTENT_W - 24).slice(0, 2);
          const cardH = 68 + descLines.length * 11;

          if (y - cardH < 54) newPage();

          page.drawRectangle({
            x: MARGIN_X,
            y: y - cardH,
            width: CONTENT_W,
            height: cardH,
            color: WHITE,
            borderColor: BORDER_COLOR,
            borderWidth: 0.75,
          });

          // Left accent stripe
          page.drawRectangle({
            x: MARGIN_X,
            y: y - cardH,
            width: 3,
            height: cardH,
            color: BRAND_TEAL,
          });

          // SKU + Title
          page.drawText(pdfSafe(prod.sku), {
            x: MARGIN_X + 12,
            y: y - 16,
            size: 8,
            font: fontBold,
            color: BRAND_TEAL,
          });
          if (prod.complianceBadges.length > 0) {
            const badgesTxt = pdfSafe(prod.complianceBadges.join(" | "));
            page.drawText(badgesTxt, {
              x:
                PAGE_W -
                MARGIN_X -
                12 -
                fontRegular.widthOfTextAtSize(badgesTxt, 7.5),
              y: y - 16,
              size: 7.5,
              font: fontRegular,
              color: TEXT_MUTED,
            });
          }

          page.drawText(pdfSafe(prod.name), {
            x: MARGIN_X + 12,
            y: y - 31,
            size: 10.5,
            font: fontBold,
            color: BRAND_DARK,
          });

          let dy = y - 45;
          for (const dl of descLines) {
            page.drawText(dl, {
              x: MARGIN_X + 12,
              y: dy,
              size: 8.5,
              font: fontRegular,
              color: TEXT_MAIN,
            });
            dy -= 11;
          }

          // Footer meta strip
          const metaLine = pdfSafe(
            `MOQ: ${prod.moq}   |   Lead Time: ${prod.leadTime}${
              prod.featured ? "   |   Featured" : ""
            }`
          );
          page.drawText(metaLine, {
            x: MARGIN_X + 12,
            y: y - cardH + 9,
            size: 8,
            font: fontRegular,
            color: TEXT_MUTED,
          });

          y -= cardH + 10;
        }

        y -= 10;
      }
    }

    // Add page numbers across all pages
    const allPages = pdfDoc.getPages();
    const totalPages = allPages.length;
    allPages.forEach((p, idx) => {
      if (idx === 0) return; // Keep cover clean
      const label = `Page ${idx + 1} of ${totalPages}`;
      p.drawLine({
        start: { x: MARGIN_X, y: 40 },
        end: { x: PAGE_W - MARGIN_X, y: 40 },
        thickness: 0.5,
        color: BORDER_COLOR,
      });
      p.drawText("Equipora Healthcare Supply  |  Generated automatically from live catalogue", {
        x: MARGIN_X,
        y: 26,
        size: 7.5,
        font: fontRegular,
        color: TEXT_MUTED,
      });
      p.drawText(label, {
        x: PAGE_W - MARGIN_X - fontRegular.widthOfTextAtSize(label, 7.5),
        y: 26,
        size: 7.5,
        font: fontRegular,
        color: TEXT_MUTED,
      });
    });

    const pdfBytes = await pdfDoc.save();

    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `${isInline ? "inline" : "attachment"}; filename="${fileName}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to generate PDF catalogue.",
      },
      { status: 500 }
    );
  }
}

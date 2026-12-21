import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  categories: defineTable({
    name: v.string(),
    slug: v.string(),
  }).index("by_slug", ["slug"]),

  products: defineTable({
    name: v.string(),
    slug: v.string(),
    categoryId: v.id("categories"),
    description: v.string(),
    specs: v.array(v.object({ label: v.string(), value: v.string() })),
    imageIds: v.array(v.id("_storage")),
    isPublished: v.boolean(),
  })
    .index("by_slug", ["slug"])
    .index("by_published", ["isPublished"])
    .index("by_category", ["categoryId", "isPublished"])
    .searchIndex("search_name", {
      searchField: "name",
      filterFields: ["isPublished"],
    }),

  catalogues: defineTable({
    title: v.string(),
    fileId: v.id("_storage"),
  }),

  logos: defineTable({
    customerName: v.string(),
    imageId: v.id("_storage"),
  }),

  enquiries: defineTable({
    name: v.string(),
    organisation: v.string(),
    phone: v.string(),
    email: v.string(),
    message: v.string(),
    productId: v.optional(v.id("products")),
    status: v.union(
      v.literal("new"),
      v.literal("contacted"),
      v.literal("closed"),
    ),
  }).index("by_status", ["status"]),

  admins: defineTable({
    email: v.string(),
  }).index("by_email", ["email"]),
});

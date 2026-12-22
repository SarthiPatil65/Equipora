import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

/**
 * Production Convex schema for Equipora B2B Healthcare Equipment Platform.
 * Hierarchy: State Admin (Maharashtra) -> District Managers (Kolhapur, Satara, Sangli, ...) -> Customers/Enquiries.
 * Auth: Passwordless-free Request Access (Username + Salted SHA-256 Secret Access Key + Super Admin Approval).
 * O(1) dashboard counters are maintained atomically on each `regions` record.
 */
export default defineSchema({
  // --- Global & Region-Scoped Catalogue Tables ---
  categories: defineTable({
    name: v.string(),
    slug: v.string(),
    description: v.string(),
    image: v.string(),
    icon: v.string(),
    visible: v.boolean(),
    displayOrder: v.number(),
    regionId: v.optional(v.id("regions")), // undefined = Global (Super Admin)
    createdBy: v.optional(v.id("users")),
    updatedAt: v.number(),
  })
    .index("by_slug", ["slug"])
    .index("by_region", ["regionId"]),

  products: defineTable({
    sku: v.string(),
    name: v.string(),
    slug: v.string(),
    categoryId: v.id("categories"),
    shortDescription: v.string(),
    description: v.string(),
    images: v.array(v.string()),
    specifications: v.array(
      v.object({
        label: v.string(),
        value: v.string(),
      })
    ),
    complianceBadges: v.array(v.string()),
    moq: v.string(),
    leadTime: v.string(),
    status: v.union(v.literal("published"), v.literal("draft")),
    outOfStock: v.optional(v.boolean()),
    featured: v.boolean(),
    regionId: v.optional(v.id("regions")), // undefined = Global (Super Admin)
    createdBy: v.optional(v.id("users")),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_slug", ["slug"])
    .index("by_category", ["categoryId"])
    .index("by_status", ["status"])
    .index("by_region", ["regionId"]),

  catalogues: defineTable({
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
    downloads: v.number(),
    regionId: v.optional(v.id("regions")), // undefined = Global (Super Admin)
    createdBy: v.optional(v.id("users")),
    uploadedAt: v.number(),
  }).index("by_region", ["regionId"]),

  buyerUsers: defineTable({
    fullName: v.string(),
    organisation: v.string(),
    orgType: v.optional(
      v.union(
        v.literal("hospital"),
        v.literal("clinic"),
        v.literal("pharmacy"),
        v.literal("diagnostic_lab"),
        v.literal("distributor")
      )
    ),
    licenseNumber: v.optional(v.string()), // GSTIN or Drug/Hospital License No.
    regionName: v.optional(v.string()),
    verificationStatus: v.optional(
      v.union(
        v.literal("pending"),
        v.literal("verified"),
        v.literal("rejected")
      )
    ),
    role: v.optional(v.string()),
    email: v.string(),
    phone: v.optional(v.string()),
    avatarUrl: v.optional(v.string()),
    hasAccess: v.boolean(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_email", ["email"])
    .index("by_access", ["hasAccess"]),

  // --- Multi-District / Multi-Region Management & RBAC Tables ---
  regions: defineTable({
    name: v.string(), // e.g., "Kolhapur", "Satara", "Sangli"
    code: v.string(), // e.g., "KOLHAPUR", "SATARA", "SANGLI", "UNASSIGNED"
    description: v.optional(v.string()),
    isActive: v.boolean(),
    // O(1) denormalized counters (optional for backward compatibility)
    customerCount: v.optional(v.number()),
    newEnquiryCount: v.optional(v.number()),
    contactedEnquiryCount: v.optional(v.number()),
    closedEnquiryCount: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_code", ["code"])
    .index("by_active", ["isActive"]),

  users: defineTable({
    username: v.string(), // Unique uppercase identifier, e.g., "MGR-KOL-001"
    mobileNumber: v.optional(v.string()), // Contact reference only
    fullName: v.string(),
    role: v.union(v.literal("super_admin"), v.literal("regional_manager")),
    regionId: v.optional(v.id("regions")), // Required for regional_manager
    // Request Access + Salted SHA-256 Secret Access Key auth
    accessKeyHash: v.optional(v.string()),
    accessKeySalt: v.optional(v.string()),
    accessStatus: v.optional(
      v.union(
        v.literal("pending"),
        v.literal("approved"),
        v.literal("rejected")
      )
    ),
    failedAttempts: v.optional(v.number()),
    lockedUntil: v.optional(v.number()),
    isActive: v.boolean(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_username", ["username"])
    .index("by_region", ["regionId"])
    .index("by_role", ["role"])
    .index("by_access_status", ["accessStatus"]),

  customers: defineTable({
    name: v.string(),
    organisation: v.string(),
    phone: v.string(),
    email: v.optional(v.string()),
    regionId: v.id("regions"),
    createdBy: v.id("users"),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_region", ["regionId"])
    .index("by_phone", ["phone"])
    .index("by_region_created", ["regionId", "createdAt"]),

  enquiries: defineTable({
    referenceCode: v.string(),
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
    status: v.union(
      v.literal("new"),
      v.literal("contacted"),
      v.literal("closed")
    ),
    internalNotes: v.optional(v.string()),
    customerId: v.optional(v.id("customers")),
    regionId: v.optional(v.id("regions")),
    assignedManagerId: v.optional(v.id("users")),
    // Manager-only escalation to Super Admin for unresolved branch issues
    isEscalated: v.optional(v.boolean()),
    escalatedBy: v.optional(v.id("users")),
    escalatedAt: v.optional(v.number()),
    escalationReason: v.optional(v.string()),
    // Optional quote PDF URL once ready for the buyer
    quotePdfUrl: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_status", ["status"])
    .index("by_email", ["email"])
    .index("by_region", ["regionId"])
    .index("by_region_status", ["regionId", "status"])
    .index("by_manager", ["assignedManagerId"])
    .index("by_customer", ["customerId"])
    .index("by_escalated", ["isEscalated"]),

  quotes: defineTable({
    quoteNumber: v.string(),
    enquiryId: v.id("enquiries"),
    regionId: v.optional(v.id("regions")),
    createdBy: v.id("users"),
    organisation: v.string(),
    buyerName: v.string(),
    buyerEmail: v.string(),
    buyerPhone: v.string(),
    productName: v.string(),
    unitPrice: v.number(),
    quantity: v.number(),
    moq: v.string(),
    discountPercent: v.number(),
    gstPercent: v.number(),
    subtotal: v.number(),
    discountAmount: v.number(),
    taxableAmount: v.number(),
    gstAmount: v.number(),
    grandTotal: v.number(),
    validUntil: v.string(),
    notes: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_enquiry", ["enquiryId"])
    .index("by_region", ["regionId"])
    .index("by_quote_number", ["quoteNumber"]),

  // Phase 1 & 3: Branch-wise inventory with low-stock threshold + FEFO batch/expiry
  branchInventory: defineTable({
    regionId: v.id("regions"),
    productId: v.id("products"),
    stockQty: v.number(),
    lowStockThreshold: v.number(),
    batchNumber: v.optional(v.string()),
    expiryDate: v.optional(v.string()), // YYYY-MM-DD
    updatedBy: v.optional(v.id("users")),
    updatedAt: v.number(),
  })
    .index("by_region", ["regionId"])
    .index("by_product", ["productId"])
    .index("by_region_product", ["regionId", "productId"]),

  // Phase 3: Immutable stock movement accountability log
  stockMovements: defineTable({
    regionId: v.id("regions"),
    productId: v.id("products"),
    type: v.union(
      v.literal("in"),
      v.literal("out"),
      v.literal("transfer_in"),
      v.literal("transfer_out"),
      v.literal("adjustment"),
      v.literal("quote_completed")
    ),
    quantityDelta: v.number(),
    balanceAfter: v.number(),
    note: v.optional(v.string()),
    batchNumber: v.optional(v.string()),
    expiryDate: v.optional(v.string()),
    performedBy: v.optional(v.id("users")),
    createdAt: v.number(),
  })
    .index("by_region", ["regionId"])
    .index("by_product", ["productId"]),

  sessions: defineTable({
    userId: v.id("users"),
    tokenHash: v.string(),
    expiresAt: v.number(),
    createdAt: v.number(),
    revokedAt: v.optional(v.number()),
  })
    .index("by_token_hash", ["tokenHash"])
    .index("by_user", ["userId"]),

  auditLogs: defineTable({
    userId: v.optional(v.id("users")),
    action: v.string(),
    resourceType: v.string(),
    resourceId: v.optional(v.string()),
    regionId: v.optional(v.id("regions")),
    metadata: v.optional(v.string()),
    timestamp: v.number(),
  })
    .index("by_timestamp", ["timestamp"])
    .index("by_user", ["userId"])
    .index("by_region", ["regionId"])
    .index("by_resource", ["resourceType", "resourceId"]),
});

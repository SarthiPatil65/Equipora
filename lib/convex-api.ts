import { makeFunctionReference } from "convex/server";

/**
 * Typed Convex function references for Request Access auth & Maharashtra multi-district management.
 */
export interface ConvexRegion {
  _id: string;
  name: string;
  code: string;
  description?: string;
  isActive: boolean;
  customerCount?: number;
  newEnquiryCount?: number;
  contactedEnquiryCount?: number;
  closedEnquiryCount?: number;
  createdAt: number;
  updatedAt: number;
}

export interface ConvexPublicRegion {
  _id: string;
  name: string;
  code: string;
  description?: string;
}

export interface ConvexManager {
  _id: string;
  username: string;
  mobileNumber?: string;
  fullName: string;
  role: "super_admin" | "regional_manager";
  regionId?: string;
  accessStatus: "pending" | "approved" | "rejected";
  isActive: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface ConvexCustomer {
  _id: string;
  name: string;
  organisation: string;
  phone: string;
  email?: string;
  regionId: string;
  createdBy: string;
  createdAt: number;
  updatedAt: number;
}

export interface ConvexEnquiry {
  _id: string;
  referenceCode: string;
  fullName: string;
  organisation: string;
  email: string;
  phone: string;
  productName?: string;
  estimatedVolume?: string;
  message: string;
  status: "new" | "contacted" | "closed";
  internalNotes?: string;
  regionId?: string;
  regionName?: string;
  managerName?: string;
  isEscalated?: boolean;
  escalatedAt?: number;
  escalationReason?: string;
  quotePdfUrl?: string;
  createdAt: number;
}

export interface ConvexBuyer {
  _id: string;
  fullName: string;
  organisation: string;
  orgType?: "hospital" | "clinic" | "pharmacy" | "diagnostic_lab" | "distributor";
  licenseNumber?: string;
  regionName?: string;
  verificationStatus?: "pending" | "verified" | "rejected";
  role?: string;
  email: string;
  phone?: string;
  avatarUrl?: string;
  hasAccess: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface ConvexQuote {
  _id: string;
  quoteNumber: string;
  enquiryId: string;
  regionId?: string;
  branchName?: string;
  organisation: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  productName: string;
  unitPrice: number;
  quantity: number;
  moq: string;
  discountPercent: number;
  gstPercent: number;
  subtotal: number;
  discountAmount: number;
  taxableAmount: number;
  gstAmount: number;
  grandTotal: number;
  validUntil: string;
  notes?: string;
  createdAt: number;
}

export interface ConvexCategory {
  _id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  icon: string;
  visible: boolean;
  displayOrder: number;
  regionId?: string;
  createdBy?: string;
  updatedAt: number;
}

export interface ConvexProduct {
  _id: string;
  sku: string;
  name: string;
  slug: string;
  categoryId: string;
  shortDescription: string;
  description: string;
  images: string[];
  specifications: Array<{ label: string; value: string }>;
  complianceBadges: string[];
  moq: string;
  leadTime: string;
  status: "published" | "draft";
  outOfStock?: boolean;
  featured: boolean;
  regionId?: string;
  createdBy?: string;
  createdAt: number;
  updatedAt: number;
}

export interface ConvexCatalogue {
  _id: string;
  title: string;
  description: string;
  categoryId?: string;
  categoryLabel: string;
  version: string;
  year: number;
  pageCount: number;
  fileSize: string;
  fileName: string;
  storageId?: string;
  downloadUrl: string;
  downloads: number;
  regionId?: string;
  createdBy?: string;
  uploadedAt: number;
}

export interface ConvexInventoryItem {
  _id: string;
  regionId: string;
  productId: string;
  stockQty: number;
  lowStockThreshold: number;
  batchNumber?: string;
  expiryDate?: string;
  updatedAt: number;
  productName: string;
  productSku: string;
  regionName: string;
  stockStatus: "out_of_stock" | "low_stock" | "in_stock";
  expiryStatus: "expired" | "expiring_soon" | "ok" | "none";
}

export interface ConvexStockMovement {
  _id: string;
  regionId: string;
  productId: string;
  type: "in" | "out" | "transfer_in" | "transfer_out" | "adjustment" | "quote_completed";
  quantityDelta: number;
  balanceAfter: number;
  note?: string;
  batchNumber?: string;
  expiryDate?: string;
  createdAt: number;
  productName: string;
  productSku: string;
  regionName: string;
}

export interface ConvexAuditLog {
  _id: string;
  userId?: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  regionId?: string;
  metadata?: string;
  timestamp: number;
}

export const convexApi = {
  auth: {
    listPublicActiveRegions: makeFunctionReference<
      "query",
      Record<string, never>,
      ConvexPublicRegion[]
    >("auth:listPublicActiveRegions"),
    requestManagerAccess: makeFunctionReference<
      "mutation",
      {
        fullName: string;
        username: string;
        regionId: string;
        accessKey: string;
        mobileNumber?: string;
      },
      {
        ok: boolean;
        username: string;
        status: "pending";
        message: string;
      }
    >("auth:requestManagerAccess"),
    loginWithAccessKey: makeFunctionReference<
      "mutation",
      { username: string; accessKey: string; regionId?: string },
      | {
          status: "authenticated";
          sessionToken: string;
          expiresAt: number;
          selectedRegionId?: string;
          user: {
            _id: string;
            username: string;
            fullName: string;
            role: "super_admin" | "regional_manager";
            regionId?: string;
          };
        }
      | {
          status: "error";
          message: string;
        }
    >("auth:loginWithAccessKey"),
    logout: makeFunctionReference<"mutation", { sessionToken: string }, { ok: boolean }>(
      "auth:logout"
    ),
    getCurrentSession: makeFunctionReference<
      "query",
      { sessionToken: string },
      {
        user: {
          _id: string;
          username: string;
          fullName: string;
          mobileNumber?: string;
          role: "super_admin" | "regional_manager";
          regionId?: string;
          regionName?: string;
          regionCode?: string;
        };
        sessionExpiresAt: number;
      } | null
    >("auth:getCurrentSession"),
  },
  regions: {
    listRegions: makeFunctionReference<
      "query",
      { sessionToken: string; includeInactive?: boolean },
      ConvexRegion[]
    >("regions:listRegions"),
    createRegion: makeFunctionReference<
      "mutation",
      { sessionToken: string; name: string; code: string; description?: string },
      string
    >("regions:createRegion"),
    setRegionActive: makeFunctionReference<
      "mutation",
      { sessionToken: string; regionId: string; isActive: boolean },
      { ok: boolean }
    >("regions:setRegionActive"),
    deleteRegion: makeFunctionReference<
      "mutation",
      { sessionToken: string; regionId: string },
      { ok: boolean }
    >("regions:deleteRegion"),
  },
  users: {
    listManagers: makeFunctionReference<
      "query",
      {
        sessionToken: string;
        regionId?: string;
        accessStatus?: "pending" | "approved" | "rejected";
      },
      ConvexManager[]
    >("users:listManagers"),
    approveManagerAccess: makeFunctionReference<
      "mutation",
      { sessionToken: string; managerId: string; regionId?: string },
      { ok: boolean }
    >("users:approveManagerAccess"),
    rejectManagerAccess: makeFunctionReference<
      "mutation",
      { sessionToken: string; managerId: string },
      { ok: boolean }
    >("users:rejectManagerAccess"),
    setManagerActive: makeFunctionReference<
      "mutation",
      { sessionToken: string; managerId: string; isActive: boolean },
      { ok: boolean }
    >("users:setManagerActive"),
    reassignManagerRegion: makeFunctionReference<
      "mutation",
      { sessionToken: string; managerId: string; regionId: string },
      { ok: boolean }
    >("users:reassignManagerRegion"),
    revokeManagerSessions: makeFunctionReference<
      "mutation",
      { sessionToken: string; managerId: string },
      { revokedCount: number }
    >("users:revokeManagerSessions"),
  },
  dashboard: {
    getSuperAdminOverview: makeFunctionReference<
      "query",
      { sessionToken: string },
      {
        totalRegions: number;
        activeRegions: number;
        totalManagers: number;
        totalCustomers: number;
        totalEnquiries: number;
        newEnquiries: number;
        regionBreakdown: Array<{
          regionId: string;
          name: string;
          code: string;
          isActive: boolean;
          managers: number;
          customers: number;
          totalEnquiries: number;
          newEnquiries: number;
          contactedEnquiries: number;
          closedEnquiries: number;
        }>;
        recentLogs: ConvexAuditLog[];
      }
    >("dashboard:getSuperAdminOverview"),
    getRegionalDashboardStats: makeFunctionReference<
      "query",
      { sessionToken: string; regionId?: string },
      {
        region: ConvexRegion | null;
        totalCustomers: number;
        totalEnquiries: number;
        newEnquiries: number;
        contactedEnquiries: number;
        closedEnquiries: number;
        recentCustomers: ConvexCustomer[];
        recentEnquiries: ConvexEnquiry[];
      } | null
    >("dashboard:getRegionalDashboardStats"),
    listAuditLogs: makeFunctionReference<
      "query",
      { sessionToken: string; regionId?: string; limit?: number },
      ConvexAuditLog[]
    >("dashboard:listAuditLogs"),
  },
  categories: {
    listPublicCategories: makeFunctionReference<
      "query",
      { regionId?: string },
      ConvexCategory[]
    >("categories:listPublicCategories"),
    listAllCategories: makeFunctionReference<
      "query",
      { sessionToken: string; regionId?: string },
      ConvexCategory[]
    >("categories:listAllCategories"),
    createCategory: makeFunctionReference<
      "mutation",
      {
        sessionToken: string;
        name: string;
        slug: string;
        description: string;
        image: string;
        icon: string;
        visible: boolean;
        displayOrder: number;
        regionId?: string;
      },
      string
    >("categories:createCategory"),
    updateCategory: makeFunctionReference<
      "mutation",
      {
        sessionToken: string;
        categoryId: string;
        name: string;
        slug: string;
        description: string;
        image: string;
        visible: boolean;
        displayOrder: number;
      },
      { ok: boolean }
    >("categories:updateCategory"),
    toggleCategoryVisibility: makeFunctionReference<
      "mutation",
      { sessionToken: string; categoryId: string },
      { visible: boolean }
    >("categories:toggleCategoryVisibility"),
    deleteCategory: makeFunctionReference<
      "mutation",
      { sessionToken: string; categoryId: string },
      { ok: boolean }
    >("categories:deleteCategory"),
  },
  products: {
    listPublishedProducts: makeFunctionReference<
      "query",
      { categoryId?: string; regionId?: string; includeAllMaster?: boolean },
      ConvexProduct[]
    >("products:listPublishedProducts"),
    getProductBySlug: makeFunctionReference<
      "query",
      { slug: string; regionId?: string },
      ConvexProduct | null
    >("products:getProductBySlug"),
    listAllProducts: makeFunctionReference<
      "query",
      { sessionToken: string; regionId?: string },
      ConvexProduct[]
    >("products:listAllProducts"),
    createProduct: makeFunctionReference<
      "mutation",
      {
        sessionToken: string;
        sku: string;
        name: string;
        slug: string;
        categoryId: string;
        shortDescription: string;
        description: string;
        images: string[];
        specifications: Array<{ label: string; value: string }>;
        complianceBadges: string[];
        moq: string;
        leadTime: string;
        status: "published" | "draft";
        featured: boolean;
        regionId?: string;
      },
      string
    >("products:createProduct"),
    updateProduct: makeFunctionReference<
      "mutation",
      {
        sessionToken: string;
        productId: string;
        sku: string;
        name: string;
        slug: string;
        categoryId: string;
        shortDescription: string;
        description: string;
        images: string[];
        specifications: Array<{ label: string; value: string }>;
        complianceBadges: string[];
        moq: string;
        leadTime: string;
        status: "published" | "draft";
        featured: boolean;
      },
      { ok: boolean }
    >("products:updateProduct"),
    toggleProductStatus: makeFunctionReference<
      "mutation",
      { sessionToken: string; productId: string },
      { status: "published" | "draft" }
    >("products:toggleProductStatus"),
    deleteProduct: makeFunctionReference<
      "mutation",
      { sessionToken: string; productId: string },
      { ok: boolean }
    >("products:deleteProduct"),
    setProductStockStatus: makeFunctionReference<
      "mutation",
      { sessionToken: string; productId: string; outOfStock: boolean },
      { outOfStock: boolean }
    >("products:setProductStockStatus"),
  },
  catalogues: {
    listCatalogues: makeFunctionReference<
      "query",
      { regionId?: string },
      ConvexCatalogue[]
    >("catalogues:listCatalogues"),
    listManageableCatalogues: makeFunctionReference<
      "query",
      { sessionToken: string; regionId?: string },
      ConvexCatalogue[]
    >("catalogues:listManageableCatalogues"),
    createCatalogue: makeFunctionReference<
      "mutation",
      {
        sessionToken: string;
        title: string;
        description: string;
        categoryId?: string;
        categoryLabel: string;
        version: string;
        year: number;
        pageCount: number;
        fileSize: string;
        fileName: string;
        storageId?: string;
        downloadUrl: string;
        regionId?: string;
      },
      string
    >("catalogues:createCatalogue"),
    updateCatalogue: makeFunctionReference<
      "mutation",
      {
        sessionToken: string;
        catalogueId: string;
        title: string;
        description: string;
        categoryLabel: string;
        version: string;
        year: number;
        pageCount: number;
        fileSize: string;
        fileName: string;
        downloadUrl?: string;
      },
      { ok: boolean }
    >("catalogues:updateCatalogue"),
    incrementCatalogueDownload: makeFunctionReference<
      "mutation",
      { catalogueId: string },
      { ok: boolean }
    >("catalogues:incrementCatalogueDownload"),
    deleteCatalogue: makeFunctionReference<
      "mutation",
      { sessionToken: string; catalogueId: string },
      { ok: boolean }
    >("catalogues:deleteCatalogue"),
  },
  enquiries: {
    submitPublicEnquiry: makeFunctionReference<
      "mutation",
      {
        fullName: string;
        role?: string;
        organisation: string;
        email: string;
        phone: string;
        categorySlug?: string;
        productName?: string;
        estimatedVolume?: string;
        message: string;
        regionId?: string;
        regionCode?: string;
        regionName?: string;
        pincode?: string;
      },
      {
        id: string;
        referenceCode: string;
        routedRegionId: string | null;
        routedRegionName: string | null;
      }
    >("enquiries:submitPublicEnquiry"),
    listEscalatedEnquiries: makeFunctionReference<
      "query",
      { sessionToken: string; status?: "new" | "contacted" | "closed" },
      ConvexEnquiry[]
    >("enquiries:listEscalatedEnquiries"),
    listBuyerEnquiries: makeFunctionReference<
      "query",
      { email: string },
      ConvexEnquiry[]
    >("enquiries:listBuyerEnquiries"),
    deleteBuyerEnquiry: makeFunctionReference<
      "mutation",
      { enquiryId: string; email: string },
      { ok: boolean }
    >("enquiries:deleteBuyerEnquiry"),
    escalateEnquiryToAdmin: makeFunctionReference<
      "mutation",
      { sessionToken: string; enquiryId: string; reason: string },
      { ok: boolean }
    >("enquiries:escalateEnquiryToAdmin"),
    createManagerEscalation: makeFunctionReference<
      "mutation",
      {
        sessionToken: string;
        organisation: string;
        phone: string;
        productName?: string;
        reason: string;
      },
      { id: string; referenceCode: string }
    >("enquiries:createManagerEscalation"),
    updateEnquiryStatus: makeFunctionReference<
      "mutation",
      {
        sessionToken: string;
        enquiryId: string;
        status: "new" | "contacted" | "closed";
        internalNotes?: string;
      },
      { ok: boolean }
    >("enquiries:updateEnquiryStatus"),
  },
  quotes: {
    createQuote: makeFunctionReference<
      "mutation",
      {
        sessionToken: string;
        enquiryId: string;
        productName: string;
        unitPrice: number;
        quantity: number;
        moq: string;
        discountPercent: number;
        gstPercent: number;
        validUntil: string;
        notes?: string;
      },
      {
        quoteId: string;
        quoteNumber: string;
        quoteUrl: string;
        grandTotal: number;
      }
    >("quotes:createQuote"),
    getPublicQuote: makeFunctionReference<
      "query",
      { quoteId: string },
      ConvexQuote | null
    >("quotes:getPublicQuote"),
  },
  inventory: {
    listBranchInventory: makeFunctionReference<
      "query",
      { sessionToken: string; regionId?: string },
      ConvexInventoryItem[]
    >("inventory:listBranchInventory"),
    upsertBranchStock: makeFunctionReference<
      "mutation",
      {
        sessionToken: string;
        regionId?: string;
        productId: string;
        stockQty: number;
        lowStockThreshold: number;
        batchNumber?: string;
        expiryDate?: string;
        note?: string;
      },
      { inventoryId: string; stockQty: number }
    >("inventory:upsertBranchStock"),
    removeBranchStock: makeFunctionReference<
      "mutation",
      { sessionToken: string; inventoryId: string },
      { ok: boolean }
    >("inventory:removeBranchStock"),
    transferStock: makeFunctionReference<
      "mutation",
      {
        sessionToken: string;
        fromRegionId: string;
        toRegionId: string;
        productId: string;
        quantity: number;
        note?: string;
      },
      { ok: boolean; newSourceQty: number; newDestQty: number }
    >("inventory:transferStock"),
    listStockMovements: makeFunctionReference<
      "query",
      { sessionToken: string; regionId?: string; limit?: number },
      ConvexStockMovement[]
    >("inventory:listStockMovements"),
  },
  buyers: {
    submitBuyerVerification: makeFunctionReference<
      "mutation",
      {
        fullName: string;
        organisation: string;
        orgType: "hospital" | "clinic" | "pharmacy" | "diagnostic_lab" | "distributor";
        licenseNumber: string;
        regionName: string;
        role?: string;
        email: string;
        phone?: string;
        avatarUrl?: string;
      },
      { id: string; status: "pending" }
    >("buyers:submitBuyerVerification"),
    listBuyers: makeFunctionReference<"query", { sessionToken: string }, ConvexBuyer[]>(
      "buyers:listBuyers"
    ),
    setBuyerVerificationStatus: makeFunctionReference<
      "mutation",
      {
        sessionToken: string;
        buyerId: string;
        status: "pending" | "verified" | "rejected";
      },
      { ok: boolean }
    >("buyers:setBuyerVerificationStatus"),
    getBuyerStatusByEmail: makeFunctionReference<
      "query",
      { email: string },
      {
        verificationStatus: "pending" | "verified" | "rejected";
        hasAccess: boolean;
      } | null
    >("buyers:getBuyerStatusByEmail"),
    updateBuyerProfileByEmail: makeFunctionReference<
      "mutation",
      {
        email: string;
        fullName: string;
        organisation: string;
        orgType?: "hospital" | "clinic" | "pharmacy" | "diagnostic_lab" | "distributor";
        licenseNumber?: string;
        regionName?: string;
        role?: string;
        phone?: string;
        avatarUrl?: string;
      },
      { ok: boolean }
    >("buyers:updateBuyerProfileByEmail"),
  },
  seedCatalog: {
    seedFullCatalogAndStock: makeFunctionReference<
      "mutation",
      Record<string, never>,
      {
        ok: boolean;
        deletedCategories: number;
        deletedProducts: number;
        deletedInventory: number;
        deletedMovements: number;
        createdCategories: number;
        createdProducts: number;
        totalProducts: number;
      }
    >("seedCatalog:seedFullCatalogAndStock"),
  },
};

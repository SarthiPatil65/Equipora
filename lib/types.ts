export type CategorySlug =
  | "syringes"
  | "cssd-products"
  | "disposable-consumables"
  | "hospital-linen"
  | "surgical-equipment";

export type ProductStatus = "published" | "draft";

export type EnquiryStatus = "new" | "contacted" | "closed";

export interface ProductSpec {
  label: string;
  value: string;
}

export interface Category {
  id: string;
  name: string;
  slug: CategorySlug | string;
  description: string;
  image: string;
  icon: string;
  visible: boolean;
  displayOrder: number;
  updatedAt: string;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  slug: string;
  categoryId: string;
  categorySlug: string;
  shortDescription: string;
  description: string;
  images: string[];
  specifications: ProductSpec[];
  complianceBadges: string[];
  moq: string;
  leadTime: string;
  status: ProductStatus;
  outOfStock?: boolean;
  featured: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Catalogue {
  id: string;
  title: string;
  description: string;
  categoryId: string | "all";
  categoryLabel: string;
  version: string;
  year: number;
  pageCount: number;
  fileSize: string;
  fileName: string;
  downloadUrl: string;
  downloads: number;
  uploadedAt: string;
}

export interface Enquiry {
  id: string;
  referenceCode: string;
  fullName: string;
  role?: string;
  organisation: string;
  email: string;
  phone: string;
  categorySlug?: string;
  productId?: string;
  productName?: string;
  estimatedVolume?: string;
  message: string;
  status: EnquiryStatus;
  internalNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminProfile {
  name: string;
  email: string;
  role: string;
  initials: string;
  department: string;
  lastLoginAt: string;
}

export type OrgType =
  | "hospital"
  | "clinic"
  | "pharmacy"
  | "diagnostic_lab"
  | "distributor";

export type VerificationStatus = "pending" | "verified" | "rejected";

export interface BuyerUser {
  id: string;
  fullName: string;
  organisation: string;
  orgType?: OrgType;
  licenseNumber?: string; // GSTIN (15-char) or Drug/Hospital License No.
  role?: string;
  email: string;
  phone?: string;
  avatarUrl?: string;
  regionName?: string;
  verificationStatus?: VerificationStatus;
  password?: string; // Preview mode only — replaced by Better Auth in production
  hasAccess: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MonthlyEnquiryPoint {
  month: string;
  total: number;
  converted: number;
  pending: number;
}

import type {
  AdminProfile,
  BuyerUser,
  Catalogue,
  Category,
  Enquiry,
  MonthlyEnquiryPoint,
  Product,
} from "@/lib/types";

/**
 * All fake/demo seed records have been removed.
 * Live data is served from Convex.
 */

export const SEED_ADMIN_PROFILE: AdminProfile = {
  name: "Admin",
  email: "",
  role: "Super Admin",
  initials: "A",
  department: "",
  lastLoginAt: "",
};

export const SEED_CATEGORIES: Category[] = [];
export const SEED_PRODUCTS: Product[] = [];
export const SEED_CATALOGUES: Catalogue[] = [];
export const SEED_ENQUIRIES: Enquiry[] = [];
export const SEED_MONTHLY_ANALYTICS: MonthlyEnquiryPoint[] = [];
export const SEED_BUYER_USERS: BuyerUser[] = [];

export const AVAILABLE_PRODUCT_IMAGES = [
  { label: "Sterile Storage Facility", path: "/images/sterile-storage-hero.jpg" },
  { label: "Surgical Instruments Kit", path: "/images/surgical-instruments.jpg" },
  { label: "CSSD Sterilization Tray", path: "/images/cssd-sterilization-tray.jpg" },
  { label: "Disposable Syringes Grid", path: "/images/disposable-syringes-grid.jpg" },
  { label: "Sterile Syringes Blister", path: "/images/sterile-syringes-blister.jpg" },
  { label: "Luer-Lock Syringe Macro", path: "/images/luer-lock-syringe-macro.jpg" },
  { label: "Nitrile Examination Gloves", path: "/images/nitrile-exam-gloves.jpg" },
  { label: "IV Infusion Set", path: "/images/iv-infusion-set.jpg" },
  { label: "Hospital Linen Drapes", path: "/images/hospital-linen-drapes.jpg" },
];

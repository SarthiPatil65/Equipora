import { z } from "zod";

export const enquiryFormSchema = z.object({
  fullName: z.string().trim().min(2, "Please enter your full name."),
  role: z.string().trim().optional(),
  organisation: z
    .string()
    .trim()
    .min(2, "Hospital or organisation name is required."),
  email: z.string().trim().email("Please enter a valid work email address."),
  phone: z
    .string()
    .trim()
    .min(7, "Please enter a reachable contact number.")
    .max(24, "Phone number is too long."),
  categorySlug: z.string().optional(),
  productName: z.string().optional(),
  estimatedVolume: z.string().optional(),
  regionName: z.string().trim().optional(),
  pincode: z.string().trim().max(12, "Pincode is too long.").optional(),
  message: z
    .string()
    .trim()
    .min(12, "Please provide at least a brief description of your requirement.")
    .max(2000, "Message must be under 2,000 characters."),
});

export type EnquiryFormValues = z.infer<typeof enquiryFormSchema>;

export const loginFormSchema = z.object({
  email: z.string().trim().email("Enter a valid admin email address."),
  password: z.string().min(6, "Password must be at least 6 characters."),
  rememberMe: z.boolean().optional(),
});

export type LoginFormValues = z.infer<typeof loginFormSchema>;

export const productFormSchema = z.object({
  name: z.string().trim().min(3, "Product name must be at least 3 characters."),
  slug: z
    .string()
    .trim()
    .min(3, "Slug is required.")
    .regex(/^[a-z0-9-]+$/, "Use lowercase letters, numbers, and hyphens only."),
  sku: z.string().trim().min(3, "SKU is required."),
  categoryId: z.string().min(1, "Select a product category."),
  shortDescription: z
    .string()
    .trim()
    .min(12, "Short description must be at least 12 characters.")
    .max(180, "Keep short description under 180 characters."),
  description: z
    .string()
    .trim()
    .min(20, "Full clinical description is required."),
  moq: z.string().trim().min(1, "Specify minimum order quantity."),
  leadTime: z.string().trim().min(1, "Specify standard lead time."),
  status: z.enum(["published", "draft"]),
  featured: z.boolean(),
  complianceBadges: z.string().optional(),
  images: z.array(z.string()).min(1, "Add at least one product image."),
  specifications: z
    .array(
      z.object({
        label: z.string().trim().min(1, "Label required"),
        value: z.string().trim().min(1, "Value required"),
      })
    )
    .min(1, "Add at least one technical specification."),
});

export type ProductFormValues = z.infer<typeof productFormSchema>;

export const categoryFormSchema = z.object({
  name: z.string().trim().min(2, "Category name is required."),
  slug: z
    .string()
    .trim()
    .min(2, "Slug is required.")
    .regex(/^[a-z0-9-]+$/, "Use lowercase letters, numbers, and hyphens only."),
  description: z.string().trim().min(8, "Enter a brief description."),
  image: z.string().min(1, "Select or enter an image path."),
  displayOrder: z.number().int().min(1),
  visible: z.boolean(),
});

export type CategoryFormValues = z.infer<typeof categoryFormSchema>;

export const catalogueFormSchema = z.object({
  title: z.string().trim().min(3, "Catalogue title is required."),
  description: z.string().trim().min(8, "Brief description is required."),
  categoryId: z.string().min(1, "Select a category scope."),
  version: z.string().trim().min(1, "Version is required."),
  year: z.number().int().min(2020).max(2035),
  pageCount: z.number().int().min(1).max(1000),
  fileSize: z.string().trim().min(1, "File size is required."),
  fileName: z.string().trim().min(3, "PDF filename is required."),
});

export type CatalogueFormValues = z.infer<typeof catalogueFormSchema>;

export const profileFormSchema = z.object({
  name: z.string().trim().min(2, "Name is required."),
  email: z.string().trim().email("Enter a valid email address."),
  role: z.string().trim().min(2, "Role is required."),
  department: z.string().trim().min(2, "Department is required."),
});

export type ProfileFormValues = z.infer<typeof profileFormSchema>;

export const buyerLoginSchema = z.object({
  email: z.string().trim().email("Enter a valid work email address."),
  password: z.string().min(6, "Password must be at least 6 characters."),
  regionName: z.string().optional(),
});

export type BuyerLoginValues = z.infer<typeof buyerLoginSchema>;

export const buyerSignupSchema = z
  .object({
    fullName: z.string().trim().min(2, "Full name is required."),
    organisation: z
      .string()
      .trim()
      .min(2, "Hospital or organisation name is required."),
    orgType: z.enum([
      "hospital",
      "clinic",
      "pharmacy",
      "diagnostic_lab",
      "distributor",
    ]),
    licenseNumber: z
      .string()
      .trim()
      .min(6, "Enter a valid GSTIN or Hospital/Drug License number.")
      .max(30, "License / GSTIN number is too long."),
    regionName: z.string().trim().min(2, "Please select your district / region."),
    role: z.string().trim().optional(),
    email: z.string().trim().email("Enter a valid work email address."),
    phone: z.string().trim().optional(),
    password: z.string().min(6, "Password must be at least 6 characters."),
    confirmPassword: z.string().min(6, "Please confirm your password."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });

export type BuyerSignupValues = z.infer<typeof buyerSignupSchema>;

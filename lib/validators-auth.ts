import { z } from "zod";

export const accessLoginSchema = z.object({
  username: z
    .string()
    .trim()
    .min(4, "Enter your username (e.g., MGR-KOL-001)."),
  accessKey: z.string().trim().min(6, "Enter your secret access key."),
  regionId: z.string().optional(),
});

export type AccessLoginValues = z.infer<typeof accessLoginSchema>;

export const requestAccessSchema = z
  .object({
    fullName: z.string().trim().min(2, "Full name is required."),
    username: z
      .string()
      .trim()
      .min(4, "Username must be at least 4 characters.")
      .max(32)
      .regex(/^[A-Za-z0-9_-]+$/, "Use letters, numbers, hyphens, or underscores."),
    regionId: z.string().min(1, "Select your district / region."),
    mobileNumber: z.string().trim().optional(),
    accessKey: z
      .string()
      .trim()
      .min(8, "Secret access key must be at least 8 characters."),
    confirmAccessKey: z.string().trim().min(8, "Confirm your secret access key."),
  })
  .refine((d) => d.accessKey === d.confirmAccessKey, {
    path: ["confirmAccessKey"],
    message: "Access keys do not match.",
  });

export type RequestAccessValues = z.infer<typeof requestAccessSchema>;

export const createRegionSchema = z.object({
  name: z.string().trim().min(2, "District / region name is required."),
  code: z
    .string()
    .trim()
    .min(2, "Code is required.")
    .max(20)
    .regex(/^[A-Za-z0-9_-]+$/, "Use letters, numbers, hyphens, or underscores."),
  description: z.string().trim().optional(),
});

export type CreateRegionValues = z.infer<typeof createRegionSchema>;

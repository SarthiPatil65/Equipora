"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { SEED_ADMIN_PROFILE } from "@/lib/seed-data";
import type {
  AdminProfile,
  BuyerUser,
  Catalogue,
  Category,
  Enquiry,
  EnquiryStatus,
  OrgType,
  Product,
  VerificationStatus,
} from "@/lib/types";

const STORAGE_KEY = "equipora_workspace_v1";
const AUTH_KEY = "equipora_admin_session_v1";
const BUYER_AUTH_KEY = "equipora_buyer_session_v1";

interface StoreState {
  categories: Category[];
  products: Product[];
  catalogues: Catalogue[];
  enquiries: Enquiry[];
  buyerUsers: BuyerUser[];
  adminProfile: AdminProfile;
}

interface EquiporaContextValue extends StoreState {
  hydrated: boolean;
  isAuthenticated: boolean;
  currentBuyer: BuyerUser | null;
  hasProductAccess: boolean;
  loginAdmin: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logoutAdmin: () => void;
  updateAdminProfile: (patch: Partial<AdminProfile>) => void;

  // Buyer Auth & Verification
  signupBuyer: (input: {
    fullName: string;
    organisation: string;
    orgType: OrgType;
    licenseNumber: string;
    regionName: string;
    role?: string;
    email: string;
    phone?: string;
    avatarUrl?: string;
    password: string;
  }) => Promise<{ ok: boolean; error?: string; user?: BuyerUser }>;
  loginBuyer: (email: string, password: string) => Promise<{ ok: boolean; error?: string; user?: BuyerUser }>;
  logoutBuyer: () => void;
  updateBuyerProfile: (
    patch: Partial<
      Pick<
        BuyerUser,
        | "fullName"
        | "organisation"
        | "orgType"
        | "licenseNumber"
        | "role"
        | "phone"
        | "regionName"
        | "avatarUrl"
      >
    >
  ) => void;
  toggleBuyerAccess: (id: string) => void;
  setBuyerVerificationStatus: (id: string, status: VerificationStatus) => void;
  deleteBuyerUser: (id: string) => void;

  // Products CRUD
  addProduct: (input: Omit<Product, "id" | "createdAt" | "updatedAt">) => Product;
  updateProduct: (id: string, patch: Partial<Product>) => void;
  deleteProduct: (id: string) => void;
  toggleProductStatus: (id: string) => void;
  toggleProductOutOfStock: (id: string) => void;

  // Categories CRUD
  addCategory: (input: Omit<Category, "id" | "updatedAt">) => Category;
  updateCategory: (id: string, patch: Partial<Category>) => void;
  deleteCategory: (id: string) => void;
  toggleCategoryVisibility: (id: string) => void;

  // Catalogues CRUD
  addCatalogue: (input: Omit<Catalogue, "id" | "downloads" | "uploadedAt">) => Catalogue;
  updateCatalogue: (id: string, patch: Partial<Catalogue>) => void;
  deleteCatalogue: (id: string) => void;
  incrementCatalogueDownload: (id: string) => void;

  // Enquiries CRUD
  submitEnquiry: (
    input: Omit<Enquiry, "id" | "referenceCode" | "status" | "createdAt" | "updatedAt">
  ) => Enquiry;
  updateEnquiryStatus: (id: string, status: EnquiryStatus, notes?: string) => void;
  deleteEnquiry: (id: string) => void;
  resetDemoData: () => void;
}

const DEFAULT_STATE: StoreState = {
  categories: [],
  products: [],
  catalogues: [],
  enquiries: [],
  buyerUsers: [],
  adminProfile: SEED_ADMIN_PROFILE,
};

const EquiporaContext = createContext<EquiporaContextValue | null>(null);

function makeId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function EquiporaDataProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<StoreState>(DEFAULT_STATE);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentBuyerId, setCurrentBuyerId] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  // Hydrate persisted state from localStorage on client mount
  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<StoreState>;
          setState({
            categories: parsed.categories ?? [],
            products: parsed.products ?? [],
            catalogues: parsed.catalogues ?? [],
            enquiries: parsed.enquiries ?? [],
            buyerUsers: parsed.buyerUsers ?? [],
            adminProfile: parsed.adminProfile ?? SEED_ADMIN_PROFILE,
          });
        }
        const auth = window.localStorage.getItem(AUTH_KEY);
        if (auth === "true") {
          setIsAuthenticated(true);
        }
        const buyerAuth = window.localStorage.getItem(BUYER_AUTH_KEY);
        if (buyerAuth) {
          setCurrentBuyerId(buyerAuth);
        }
      } catch {
        // Ignore storage read issues in private mode
      } finally {
        setHydrated(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Persist updates
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state, hydrated]);

  const loginAdmin = async (email: string, password: string) => {
    // Integration point for Better Auth signIn.email({ email, password })
    await new Promise((r) => setTimeout(r, 450));
    const trimmed = email.trim().toLowerCase();
    if (!trimmed.includes("@") || password.length < 6) {
      return { ok: false, error: "Invalid email or password format." };
    }
    setIsAuthenticated(true);
    setState((prev) => ({
      ...prev,
      adminProfile: {
        ...prev.adminProfile,
        email: trimmed,
        lastLoginAt: new Date().toISOString(),
      },
    }));
    try {
      window.localStorage.setItem(AUTH_KEY, "true");
    } catch {
      // ignore
    }
    return { ok: true };
  };

  const logoutAdmin = () => {
    // Integration point for Better Auth signOut()
    setIsAuthenticated(false);
    try {
      window.localStorage.removeItem(AUTH_KEY);
    } catch {
      // ignore
    }
  };

  const signupBuyer = async (input: {
    fullName: string;
    organisation: string;
    orgType: OrgType;
    licenseNumber: string;
    regionName: string;
    role?: string;
    email: string;
    phone?: string;
    avatarUrl?: string;
    password: string;
  }) => {
    // Integration point for Better Auth signUp.email(...) + Convex buyerUsers mutation
    await new Promise((r) => setTimeout(r, 400));
    const email = input.email.trim().toLowerCase();
    const exists = state.buyerUsers.some((u) => u.email.toLowerCase() === email);
    if (exists) {
      return {
        ok: false,
        error: "An account with this work email already exists. Please sign in.",
      };
    }
    const now = new Date().toISOString();
    const created: BuyerUser = {
      id: makeId("buyer"),
      fullName: input.fullName.trim(),
      organisation: input.organisation.trim(),
      orgType: input.orgType,
      licenseNumber: input.licenseNumber.trim().toUpperCase(),
      regionName: input.regionName.trim(),
      verificationStatus: "pending",
      role: input.role?.trim() || undefined,
      email,
      phone: input.phone?.trim() || undefined,
      avatarUrl: input.avatarUrl || undefined,
      password: input.password,
      hasAccess: false, // Requires admin approval before viewing full catalogue
      createdAt: now,
      updatedAt: now,
    };
    setState((prev) => ({
      ...prev,
      buyerUsers: [created, ...prev.buyerUsers],
    }));
    setCurrentBuyerId(created.id);
    try {
      window.localStorage.setItem(BUYER_AUTH_KEY, created.id);
    } catch {
      // ignore
    }
    return { ok: true, user: created };
  };

  const loginBuyer = async (email: string, password: string) => {
    // Integration point for Better Auth signIn.email({ email, password })
    await new Promise((r) => setTimeout(r, 400));
    const normalized = email.trim().toLowerCase();
    const user = state.buyerUsers.find((u) => u.email.toLowerCase() === normalized);
    if (!user || (user.password && user.password !== password)) {
      return { ok: false, error: "Invalid email or password." };
    }
    setCurrentBuyerId(user.id);
    try {
      window.localStorage.setItem(BUYER_AUTH_KEY, user.id);
    } catch {
      // ignore
    }
    return { ok: true, user };
  };

  const logoutBuyer = () => {
    void authClient.signOut().catch(() => {});
    setCurrentBuyerId(null);
    try {
      window.localStorage.removeItem(BUYER_AUTH_KEY);
    } catch {
      // ignore
    }
  };

  const updateBuyerProfile = (
    patch: Partial<
      Pick<
        BuyerUser,
        | "fullName"
        | "organisation"
        | "orgType"
        | "licenseNumber"
        | "role"
        | "phone"
        | "regionName"
        | "avatarUrl"
      >
    >
  ) => {
    if (!currentBuyerId) return;
    setState((prev) => ({
      ...prev,
      buyerUsers: prev.buyerUsers.map((u) =>
        u.id === currentBuyerId
          ? {
              ...u,
              ...patch,
              ...(patch.licenseNumber !== undefined
                ? { licenseNumber: patch.licenseNumber.trim().toUpperCase() }
                : {}),
              updatedAt: new Date().toISOString(),
            }
          : u
      ),
    }));
  };

  const toggleBuyerAccess = (id: string) => {
    setState((prev) => ({
      ...prev,
      buyerUsers: prev.buyerUsers.map((u) => {
        if (u.id !== id) return u;
        const nextAccess = !u.hasAccess;
        return {
          ...u,
          hasAccess: nextAccess,
          verificationStatus: nextAccess ? "verified" : "pending",
          updatedAt: new Date().toISOString(),
        };
      }),
    }));
  };

  const setBuyerVerificationStatus = (
    id: string,
    status: VerificationStatus
  ) => {
    setState((prev) => ({
      ...prev,
      buyerUsers: prev.buyerUsers.map((u) =>
        u.id === id
          ? {
              ...u,
              verificationStatus: status,
              hasAccess: status === "verified",
              updatedAt: new Date().toISOString(),
            }
          : u
      ),
    }));
  };

  const deleteBuyerUser = (id: string) => {
    setState((prev) => ({
      ...prev,
      buyerUsers: prev.buyerUsers.filter((u) => u.id !== id),
    }));
    if (currentBuyerId === id) {
      logoutBuyer();
    }
  };

  const currentBuyer = currentBuyerId
    ? state.buyerUsers.find((u) => u.id === currentBuyerId) ?? null
    : null;

  const hasProductAccess = isAuthenticated || Boolean(currentBuyer?.hasAccess);

  const updateAdminProfile = (patch: Partial<AdminProfile>) => {
    setState((prev) => {
      const nextName = patch.name ?? prev.adminProfile.name;
      const initials = nextName
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((s) => s[0]?.toUpperCase() ?? "")
        .join("");
      return {
        ...prev,
        adminProfile: {
          ...prev.adminProfile,
          ...patch,
          initials: initials || prev.adminProfile.initials,
        },
      };
    });
  };

  const addProduct = (input: Omit<Product, "id" | "createdAt" | "updatedAt">) => {
    const now = new Date().toISOString();
    const created: Product = {
      ...input,
      id: makeId("prod"),
      createdAt: now,
      updatedAt: now,
    };
    setState((prev) => ({ ...prev, products: [created, ...prev.products] }));
    return created;
  };

  const updateProduct = (id: string, patch: Partial<Product>) => {
    setState((prev) => ({
      ...prev,
      products: prev.products.map((p) =>
        p.id === id ? { ...p, ...patch, updatedAt: new Date().toISOString() } : p
      ),
    }));
  };

  const deleteProduct = (id: string) => {
    setState((prev) => ({
      ...prev,
      products: prev.products.filter((p) => p.id !== id),
    }));
  };

  const toggleProductStatus = (id: string) => {
    setState((prev) => ({
      ...prev,
      products: prev.products.map((p) =>
        p.id === id
          ? {
              ...p,
              status: p.status === "published" ? "draft" : "published",
              updatedAt: new Date().toISOString(),
            }
          : p
      ),
    }));
  };

  const toggleProductOutOfStock = (id: string) => {
    setState((prev) => ({
      ...prev,
      products: prev.products.map((p) =>
        p.id === id
          ? {
              ...p,
              outOfStock: !p.outOfStock,
              status: !p.outOfStock ? "draft" : p.status,
              updatedAt: new Date().toISOString(),
            }
          : p
      ),
    }));
  };

  const addCategory = (input: Omit<Category, "id" | "updatedAt">) => {
    const created: Category = {
      ...input,
      id: makeId("cat"),
      updatedAt: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, categories: [...prev.categories, created] }));
    return created;
  };

  const updateCategory = (id: string, patch: Partial<Category>) => {
    setState((prev) => ({
      ...prev,
      categories: prev.categories.map((c) =>
        c.id === id ? { ...c, ...patch, updatedAt: new Date().toISOString() } : c
      ),
    }));
  };

  const deleteCategory = (id: string) => {
    setState((prev) => ({
      ...prev,
      categories: prev.categories.filter((c) => c.id !== id),
    }));
  };

  const toggleCategoryVisibility = (id: string) => {
    setState((prev) => ({
      ...prev,
      categories: prev.categories.map((c) =>
        c.id === id
          ? { ...c, visible: !c.visible, updatedAt: new Date().toISOString() }
          : c
      ),
    }));
  };

  const addCatalogue = (
    input: Omit<Catalogue, "id" | "downloads" | "uploadedAt">
  ) => {
    const created: Catalogue = {
      ...input,
      id: makeId("cat-doc"),
      downloads: 0,
      uploadedAt: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, catalogues: [created, ...prev.catalogues] }));
    return created;
  };

  const updateCatalogue = (id: string, patch: Partial<Catalogue>) => {
    setState((prev) => ({
      ...prev,
      catalogues: prev.catalogues.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  };

  const deleteCatalogue = (id: string) => {
    setState((prev) => ({
      ...prev,
      catalogues: prev.catalogues.filter((c) => c.id !== id),
    }));
  };

  const incrementCatalogueDownload = (id: string) => {
    setState((prev) => ({
      ...prev,
      catalogues: prev.catalogues.map((c) =>
        c.id === id ? { ...c, downloads: c.downloads + 1 } : c
      ),
    }));
  };

  const submitEnquiry = (
    input: Omit<
      Enquiry,
      "id" | "referenceCode" | "status" | "createdAt" | "updatedAt"
    >
  ) => {
    const now = new Date().toISOString();
    const num = 1049 + state.enquiries.length;
    const created: Enquiry = {
      ...input,
      id: makeId("enq"),
      referenceCode: `ENQ-${new Date().getFullYear()}-${num}`,
      status: "new",
      createdAt: now,
      updatedAt: now,
    };
    setState((prev) => ({ ...prev, enquiries: [created, ...prev.enquiries] }));
    return created;
  };

  const updateEnquiryStatus = (
    id: string,
    status: EnquiryStatus,
    notes?: string
  ) => {
    setState((prev) => ({
      ...prev,
      enquiries: prev.enquiries.map((e) =>
        e.id === id
          ? {
              ...e,
              status,
              internalNotes: notes !== undefined ? notes : e.internalNotes,
              updatedAt: new Date().toISOString(),
            }
          : e
      ),
    }));
  };

  const deleteEnquiry = (id: string) => {
    setState((prev) => ({
      ...prev,
      enquiries: prev.enquiries.filter((e) => e.id !== id),
    }));
  };

  const resetDemoData = () => {
    setState(DEFAULT_STATE);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  return (
    <EquiporaContext.Provider
      value={{
        ...state,
        hydrated,
        isAuthenticated,
        currentBuyer,
        hasProductAccess,
        loginAdmin,
        logoutAdmin,
        updateAdminProfile,
        signupBuyer,
        loginBuyer,
        logoutBuyer,
        updateBuyerProfile,
        toggleBuyerAccess,
        setBuyerVerificationStatus,
        deleteBuyerUser,
        addProduct,
        updateProduct,
        deleteProduct,
        toggleProductStatus,
        toggleProductOutOfStock,
        addCategory,
        updateCategory,
        deleteCategory,
        toggleCategoryVisibility,
        addCatalogue,
        updateCatalogue,
        deleteCatalogue,
        incrementCatalogueDownload,
        submitEnquiry,
        updateEnquiryStatus,
        deleteEnquiry,
        resetDemoData,
      }}
    >
      {children}
    </EquiporaContext.Provider>
  );
}

export function useEquipora() {
  const ctx = useContext(EquiporaContext);
  if (!ctx) {
    throw new Error("useEquipora must be used inside <EquiporaDataProvider>");
  }
  return ctx;
}

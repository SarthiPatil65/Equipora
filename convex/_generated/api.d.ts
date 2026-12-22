/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as auth from "../auth.js";
import type * as betterAuth from "../betterAuth.js";
import type * as buyers from "../buyers.js";
import type * as catalogues from "../catalogues.js";
import type * as categories from "../categories.js";
import type * as customers from "../customers.js";
import type * as dashboard from "../dashboard.js";
import type * as enquiries from "../enquiries.js";
import type * as http from "../http.js";
import type * as inventory from "../inventory.js";
import type * as lib_authz from "../lib/authz.js";
import type * as lib_security from "../lib/security.js";
import type * as migrations from "../migrations.js";
import type * as products from "../products.js";
import type * as quotes from "../quotes.js";
import type * as regions from "../regions.js";
import type * as seedCatalog from "../seedCatalog.js";
import type * as users from "../users.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  auth: typeof auth;
  betterAuth: typeof betterAuth;
  buyers: typeof buyers;
  catalogues: typeof catalogues;
  categories: typeof categories;
  customers: typeof customers;
  dashboard: typeof dashboard;
  enquiries: typeof enquiries;
  http: typeof http;
  inventory: typeof inventory;
  "lib/authz": typeof lib_authz;
  "lib/security": typeof lib_security;
  migrations: typeof migrations;
  products: typeof products;
  quotes: typeof quotes;
  regions: typeof regions;
  seedCatalog: typeof seedCatalog;
  users: typeof users;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  betterAuth: import("@convex-dev/better-auth/_generated/component.js").ComponentApi<"betterAuth">;
};

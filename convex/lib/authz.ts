import { ConvexError } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { hashToken } from "./security";

export type AuthUser = Doc<"users">;
export type DbCtx = QueryCtx | MutationCtx;

/**
 * Server-side session resolver.
 * Never trusts client-supplied userId, role, or regionId.
 */
export async function requireSession(
  ctx: DbCtx,
  sessionToken: string
): Promise<{ user: AuthUser; session: Doc<"sessions"> }> {
  if (!sessionToken || sessionToken.trim().length < 16) {
    throw new ConvexError("UNAUTHORIZED: Valid session required.");
  }

  const tokenHash = await hashToken(sessionToken.trim());
  const session = await ctx.db
    .query("sessions")
    .withIndex("by_token_hash", (q) => q.eq("tokenHash", tokenHash))
    .unique();

  if (!session || session.revokedAt !== undefined) {
    throw new ConvexError("UNAUTHORIZED: Session is invalid or revoked.");
  }

  if (session.expiresAt <= Date.now()) {
    throw new ConvexError("UNAUTHORIZED: Session has expired.");
  }

  const user = await ctx.db.get("users", session.userId);
  if (!user || !user.isActive) {
    throw new ConvexError("UNAUTHORIZED: Account is inactive or not found.");
  }

  return { user, session };
}

/**
 * Ensures the authenticated caller has the `super_admin` role.
 */
export async function requireSuperAdmin(
  ctx: DbCtx,
  sessionToken: string
): Promise<{ user: AuthUser; session: Doc<"sessions"> }> {
  const result = await requireSession(ctx, sessionToken);
  if (result.user.role !== "super_admin") {
    throw new ConvexError("FORBIDDEN: Super Admin access required.");
  }
  return result;
}

/**
 * Resolves the authorized region scope for a query.
 * - Super Admin: may optionally filter by `requestedRegionId`, or view all (`undefined`).
 * - Regional Manager: NEVER trusts `requestedRegionId`. Always returns `user.regionId`.
 *   If they explicitly request a different region, throws FORBIDDEN to prevent IDOR.
 */
export function resolveAuthorizedRegionId(
  user: AuthUser,
  requestedRegionId?: Id<"regions">
): Id<"regions"> | undefined {
  if (user.role === "super_admin") {
    return requestedRegionId;
  }

  if (!user.regionId) {
    throw new ConvexError(
      "FORBIDDEN: Regional Manager has no assigned region."
    );
  }

  if (requestedRegionId && requestedRegionId !== user.regionId) {
    throw new ConvexError(
      "FORBIDDEN: Cross-region access is not permitted."
    );
  }

  return user.regionId;
}

/**
 * Verifies a document's region ownership before read/write.
 */
export function assertRegionOwnership(
  user: AuthUser,
  resourceRegionId: Id<"regions"> | undefined
): void {
  if (user.role === "super_admin") return;

  if (!user.regionId || !resourceRegionId || user.regionId !== resourceRegionId) {
    throw new ConvexError(
      "FORBIDDEN: Resource does not belong to your assigned region."
    );
  }
}

/**
 * Appends a structured audit log entry (never pass OTPs, tokens, or secrets in metadata).
 */
export async function writeAuditLog(
  ctx: MutationCtx,
  entry: {
    userId?: Id<"users">;
    action: string;
    resourceType: string;
    resourceId?: string;
    regionId?: Id<"regions">;
    metadata?: Record<string, string | number | boolean | null | undefined>;
  }
): Promise<void> {
  await ctx.db.insert("auditLogs", {
    userId: entry.userId,
    action: entry.action,
    resourceType: entry.resourceType,
    resourceId: entry.resourceId,
    regionId: entry.regionId,
    metadata: entry.metadata ? JSON.stringify(entry.metadata) : undefined,
    timestamp: Date.now(),
  });
}

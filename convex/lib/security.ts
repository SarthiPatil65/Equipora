/**
 * Pure Web-Crypto security utilities for Request Access authentication.
 * Compatible with Convex runtime and Node.js test runner.
 */

export const ACCESS_KEY_MAX_ATTEMPTS = 5;
export const ACCOUNT_LOCKOUT_MS = 15 * 60 * 1000; // 15 minutes
export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export function normalizeUsername(raw: string): string {
  return raw.trim().toUpperCase();
}

export function normalizeMobile(raw: string): string {
  const cleaned = raw.trim().replace(/[\s\-()]/g, "");
  return cleaned.startsWith("+") ? cleaned : `+${cleaned}`;
}

export function isValidMobile(mobile: string): boolean {
  return /^\+[1-9]\d{7,14}$/.test(mobile);
}

export function randomHex(byteLength = 32): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest), (b) =>
    b.toString(16).padStart(2, "0")
  ).join("");
}

export async function hashAccessKey(
  accessKey: string,
  salt: string
): Promise<string> {
  return sha256Hex(`key:${accessKey}:${salt}`);
}

export async function hashToken(token: string): Promise<string> {
  return sha256Hex(`token:${token}`);
}

/**
 * Constant-time string comparison to reduce timing side-channels.
 */
export function timingSafeEqualStr(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

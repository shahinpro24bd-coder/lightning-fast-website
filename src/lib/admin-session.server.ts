/**
 * Server-only helpers for the admin panel's sign-in session.
 *
 * The browser never holds the admin password: the sign-in route checks it once,
 * then hands the browser an httpOnly cookie whose *hash* is what gets stored.
 */
import { publicDb } from "@/lib/public-db.server";

export const ADMIN_COOKIE = "lama_admin_session";
const SESSION_HOURS = 12;

function toHex(bytes: Uint8Array): string {
  let out = "";
  for (const byte of bytes) out += byte.toString(16).padStart(2, "0");
  return out;
}

/** A fresh 256-bit session token (plain text — only its hash is stored). */
export function newSessionToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return toHex(bytes);
}

export async function hashToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return toHex(new Uint8Array(digest));
}

/** Reads one cookie out of a request's Cookie header. */
export function readCookie(request: Request, name = ADMIN_COOKIE): string | null {
  const header = request.headers.get("cookie");
  if (!header) return null;
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return null;
}

/** Builds the Set-Cookie value. `maxAge: 0` tells the browser to drop it. */
export function sessionCookie(token: string, maxAgeSeconds: number, secure: boolean): string {
  const parts = [
    `${ADMIN_COOKIE}=${encodeURIComponent(token)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (secure) parts.push("Secure");
  return parts.join("; ");
}

export function isHttps(request: Request): boolean {
  try {
    return new URL(request.url).protocol === "https:";
  } catch {
    return false;
  }
}

/** Signs in; returns the session token for the cookie, or null on wrong details. */
export async function startAdminSession(username: string, password: string): Promise<string | null> {
  const { data, error } = await publicDb.rpc("admin_login", { p_username: username, p_password: password });
  if (error) {
    console.error("Could not start admin session:", error.message);
    throw new Error("Could not start the admin session.");
  }
  return (data as string | null) || null;
}

export async function endAdminSession(token: string): Promise<void> {
  const { error } = await publicDb.rpc("admin_logout", { p_token: token });
  if (error) console.error("Could not end admin session:", error.message);
}

/** The signed-in admin's username, or null when the cookie is missing/expired. */
export async function adminSessionUsername(request: Request): Promise<string | null> {
  const token = readCookie(request);
  if (!token) return null;
  const { data, error } = await publicDb.rpc("admin_session_user", { p_token: token });
  if (error) {
    console.error("Admin session lookup failed:", error.message);
    return null;
  }
  return (data as string | null) || null;
}

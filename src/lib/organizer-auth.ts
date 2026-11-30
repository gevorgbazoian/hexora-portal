import crypto from "crypto";
import { cookies } from "next/headers";
import { NextRequest } from "next/server";

export const ORGANIZER_COOKIE_NAME = "hexora_organizer_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 14; // 14 օր

function getSessionSecret(): string {
  const explicit = process.env.ADMIN_SESSION_SECRET?.trim();
  if (explicit) return `org:${explicit}`;
  return crypto
    .createHash("sha256")
    .update(
      `hexora-organizer-session:${process.env.ADMIN_ACCESS_PIN || "2026"}:${process.env.SUPABASE_SERVICE_ROLE_KEY || "local"}`
    )
    .digest("hex");
}

import { formatPhoneNumber } from "@/lib/contact-validation";

export function normalizeOrganizerContact(raw: string): string {
  const trimmed = raw.trim().toLowerCase();
  if (trimmed.includes("@")) {
    return trimmed;
  }
  const formattedPhone = formatPhoneNumber(trimmed);
  if (formattedPhone) {
    return formattedPhone.replace(/\s+/g, "");
  }
  return trimmed.replace(/[\s\-()]/g, "");
}

export function hashOrganizerPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 32).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyOrganizerPassword(
  password: string,
  storedHash: string
): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, hexHash] = parts;
  const derived = crypto.scryptSync(password, salt, 32);
  const storedBuf = Buffer.from(hexHash, "hex");
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

export function generateManageToken(): string {
  return crypto.randomBytes(18).toString("base64url");
}

function signPayload(payload: string): string {
  return crypto
    .createHmac("sha256", getSessionSecret())
    .update(payload)
    .digest("hex");
}

export function createOrganizerSessionToken(organizerId: string): string {
  const expiresAt = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const payload = `org.${organizerId}.${expiresAt}`;
  const sig = signPayload(payload);
  return `${payload}.${sig}`;
}

export function verifyOrganizerSessionToken(
  token: string | undefined
): string | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 4) return null;

  const [prefix, organizerId, expStr, providedSig] = parts;
  if (prefix !== "org" || !organizerId) return null;

  const expiresAt = Number(expStr);
  if (!Number.isFinite(expiresAt) || expiresAt < Math.floor(Date.now() / 1000)) {
    return null;
  }

  const expectedSig = signPayload(`${prefix}.${organizerId}.${expStr}`);
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  const providedBuf = Buffer.from(providedSig, "utf8");
  if (expectedBuf.length !== providedBuf.length) return null;
  if (!crypto.timingSafeEqual(expectedBuf, providedBuf)) return null;

  return organizerId;
}

export async function getCurrentOrganizerIdServer(): Promise<string | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ORGANIZER_COOKIE_NAME)?.value;
  return verifyOrganizerSessionToken(token);
}

export function getCurrentOrganizerIdFromRequest(
  req: NextRequest
): string | null {
  const token = req.cookies.get(ORGANIZER_COOKIE_NAME)?.value;
  return verifyOrganizerSessionToken(token);
}

export function getOrganizerCookieOptions() {
  return {
    name: ORGANIZER_COOKIE_NAME,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  };
}

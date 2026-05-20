import { createHash, randomBytes } from "crypto";
import { NextRequest } from "next/server";
import { prisma } from "./db";
import { AUTH } from "@/lib/constants";
import { logger } from "@/lib/utils/logger";
import type { RoleSlug } from "@/generated/prisma";

// ==========================================
// HASHING
// ==========================================

/**
 * SHA-256 hash for OTPs and session tokens.
 */
export function hashValue(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

// ==========================================
// SESSION MANAGEMENT
// ==========================================

/**
 * Generate a cryptographically-random 32-byte hex session token.
 */
export function generateSessionToken(): string {
  return randomBytes(32).toString("hex");
}

/**
 * Create a new session row in the database and return the raw (unhashed) token.
 */
export async function createSession(
  userId: string,
  ipAddress?: string | null,
  userAgent?: string | null
): Promise<string> {
  const token = generateSessionToken();
  const tokenHash = hashValue(token);
  const expiresAt = new Date(Date.now() + AUTH.SESSION_EXPIRY_MS);

  await prisma.session.create({
    data: {
      userId,
      sessionTokenHash: tokenHash,
      status: "active",
      ipAddress: ipAddress ?? null,
      userAgent: userAgent ?? null,
      expiresAt,
    },
  });

  logger.info("Session created", { userId });
  return token;
}

/**
 * Set the session cookie on a Response object (for Route Handlers).
 */
export function setSessionCookieOnResponse(
  response: Response,
  token: string
): void {
  const isProduction = process.env.NODE_ENV === "production";
  const maxAge = AUTH.SESSION_EXPIRY_MS / 1000; // Convert to seconds

  const cookieValue = [
    `${AUTH.SESSION_COOKIE_NAME}=${token}`,
    `Path=/`,
    `HttpOnly`,
    `SameSite=Lax`,
    `Max-Age=${maxAge}`,
    isProduction ? "Secure" : "",
  ]
    .filter(Boolean)
    .join("; ");

  response.headers.append("Set-Cookie", cookieValue);
}

/**
 * Build a Set-Cookie header string that clears the session cookie.
 */
export function clearSessionCookieOnResponse(response: Response): void {
  const cookieValue = [
    `${AUTH.SESSION_COOKIE_NAME}=`,
    `Path=/`,
    `HttpOnly`,
    `SameSite=Lax`,
    `Max-Age=0`,
  ].join("; ");

  response.headers.append("Set-Cookie", cookieValue);
}

// ==========================================
// SESSION LOOKUP
// ==========================================

export interface AuthUser {
  id: string;
  fullName: string;
  phone: string;
  role: RoleSlug;
}

export interface AuthSession {
  sessionId: string;
  userId: string;
}

export interface AuthContext {
  user: AuthUser;
  session: AuthSession;
}

/**
 * Read the session cookie from a NextRequest, look up the session in the database,
 * and return the authenticated user + session context, or null if unauthenticated.
 */
export async function getAuthFromRequest(
  request: NextRequest
): Promise<AuthContext | null> {
  const token = request.cookies.get(AUTH.SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const tokenHash = hashValue(token);

  const session = await prisma.session.findUnique({
    where: { sessionTokenHash: tokenHash },
    include: {
      user: {
        include: { role: true },
      },
    },
  });

  if (!session) return null;

  // Check session validity
  if (session.status !== "active") return null;
  if (session.expiresAt < new Date()) return null;
  if (session.user.status !== "active") return null;

  return {
    user: {
      id: session.user.id,
      fullName: session.user.fullName,
      phone: session.user.phone,
      role: session.user.role.slug as RoleSlug,
    },
    session: {
      sessionId: session.id,
      userId: session.userId,
    },
  };
}

/**
 * Revoke a session by its ID.
 */
export async function revokeSession(sessionId: string): Promise<void> {
  await prisma.session.update({
    where: { id: sessionId },
    data: {
      status: "revoked",
      revokedAt: new Date(),
    },
  });
  logger.info("Session revoked", { sessionId });
}

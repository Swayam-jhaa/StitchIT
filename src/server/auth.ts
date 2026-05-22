import { NextRequest } from "next/server";
import { prisma } from "./db";
import { logger } from "@/lib/utils/logger";
import type { RoleSlug } from "@/generated/prisma";
import { auth, currentUser } from "@clerk/nextjs/server";

// ==========================================
// SESSION LOOKUP
// ==========================================

export interface AuthUser {
  id: string;
  fullName: string;
  phone: string | null;
  role: RoleSlug;
  email: string | null;
  avatarUrl: string | null;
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
 * Read Clerk session/user details, find or create the corresponding user in the database,
 * and return the authenticated user + session context, or null if unauthenticated.
 */
export async function getAuthFromRequest(
  _request?: NextRequest
): Promise<AuthContext | null> {
  try {
    const { userId } = await auth();
    if (!userId) return null;

    // Check if the user already exists in the database by clerkId
    let user = await prisma.user.findUnique({
      where: { clerkId: userId },
      include: { role: true },
    });

    // Lazy sync email and avatarUrl if missing
    if (user && (!user.email || !user.avatarUrl)) {
      try {
        const clerkUser = await currentUser();
        if (clerkUser) {
          const email = clerkUser.emailAddresses[0]?.emailAddress ?? null;
          const avatarUrl = clerkUser.imageUrl ?? null;
          
          user = await prisma.user.update({
            where: { id: user.id },
            data: {
              email: user.email || email,
              avatarUrl: user.avatarUrl || avatarUrl,
            },
            include: { role: true },
          });
          logger.info("Lazy-synced email and avatarUrl from Clerk", { userId: user.id });
        }
      } catch (err) {
        logger.error("Failed to lazy-sync Clerk details", err);
      }
    }

    if (!user) {
      // Fetch details from Clerk
      const clerkUser = await currentUser();
      if (!clerkUser) return null;

      // Extract email, phone number, and full name
      const email = clerkUser.emailAddresses[0]?.emailAddress ?? null;
      const phone = clerkUser.phoneNumbers[0]?.phoneNumber ?? null;
      const fullName = `${clerkUser.firstName ?? ""} ${clerkUser.lastName ?? ""}`.trim() || "Clerk User";

      // Try to find user by email or phone first to link accounts
      if (email || phone) {
        user = await prisma.user.findFirst({
          where: {
            OR: [
              ...(email ? [{ email }] : []),
              ...(phone ? [{ phone }] : []),
            ],
          },
          include: { role: true },
        });
      }

      if (user) {
        // Link clerkId to the existing user
        user = await prisma.user.update({
          where: { id: user.id },
          data: { 
            clerkId: userId,
            avatarUrl: user.avatarUrl || clerkUser.imageUrl || null,
          },
          include: { role: true },
        });
        logger.info("Linked Clerk ID to existing user", { userId, email, phone });
      } else {
        // Create a new user with 'customer' role
        const customerRole = await prisma.role.findFirst({
          where: { slug: "customer" },
        });

        if (!customerRole) {
          logger.error("Customer role not found in database");
          return null;
        }

        user = await prisma.user.create({
          data: {
            clerkId: userId,
            roleId: customerRole.id,
            fullName,
            email,
            phone,
            avatarUrl: clerkUser.imageUrl ?? null,
            status: "active",
            lastLoginAt: new Date(),
          },
          include: { role: true },
        });
        logger.info("Created new database user for Clerk ID", { userId, email, phone });
      }
    }

    if (user.status !== "active") return null;

    // Update lastLoginAt asynchronously
    prisma.user
      .update({
        where: { id: user.id },
        data: { lastLoginAt: new Date() },
      })
      .catch((err) => logger.error("Failed to update lastLoginAt", err));

    return {
      user: {
        id: user.id,
        fullName: user.fullName,
        phone: user.phone,
        role: user.role.slug as RoleSlug,
        email: user.email,
        avatarUrl: user.avatarUrl,
      },
      session: {
        sessionId: userId,
        userId: user.id,
      },
    };
  } catch (error) {
    logger.error("Error in getAuthFromRequest", error);
    return null;
  }
}


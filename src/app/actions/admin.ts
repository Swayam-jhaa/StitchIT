"use server";

import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/server/db";
import { logger } from "@/lib/utils/logger";
import { revalidatePath } from "next/cache";

export async function promoteCurrentUserToAdmin() {
  if (process.env.NODE_ENV !== "development") {
    return { success: false, error: "Only allowed in development mode" };
  }

  try {
    const { userId } = await auth();
    if (!userId) {
      return { success: false, error: "Not authenticated" };
    }

    const superAdminRole = await prisma.role.findFirst({
      where: { slug: "super_admin" },
    });

    if (!superAdminRole) {
      return { success: false, error: "super_admin role not found in database" };
    }

    const user = await prisma.user.findUnique({
      where: { clerkId: userId },
    });

    if (!user) {
      return { success: false, error: "User not found in database" };
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { roleId: superAdminRole.id },
    });

    logger.info("Promoted user to super_admin (Dev Only)", { userId: user.id });

    // Create an activity log for this dev action
    await prisma.activityLog.create({
      data: {
        actorUserId: user.id,
        action: "PROMOTE_DEV_ADMIN",
        entityType: "User",
        entityId: user.id,
        metadataJson: { message: "Promoted to super_admin in development mode" },
      },
    });

    revalidatePath("/admin");
    return { success: true };
  } catch (error: any) {
    logger.error("Error promoting user to admin", error);
    return { success: false, error: error.message || "Failed to promote to admin" };
  }
}

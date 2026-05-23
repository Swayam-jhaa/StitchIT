"use server";

// This server action has been intentionally disabled for security.
// Admin accounts can ONLY be created via the scripts/create-admin.ts CLI tool.
// There is no self-service admin promotion path.

export async function promoteCurrentUserToAdmin() {
  return { success: false, error: "Admin promotion is disabled. Use scripts/create-admin.ts instead." };
}

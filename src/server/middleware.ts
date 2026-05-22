import { NextRequest, NextResponse } from "next/server";
import { getAuthFromRequest, type AuthContext } from "./auth";
import { errorResponse } from "@/lib/utils/api";
import type { RoleSlug } from "@/generated/prisma";

/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * Handler signature with injected auth context.
 * The third argument is the optional Next.js route context (e.g. { params }).
 */
export type AuthenticatedHandler = (
  request: NextRequest,
  context: AuthContext,
  routeContext?: any
) => Promise<NextResponse>;

/**
 * Middleware that validates the session and injects the user context.
 * Returns 401 UNAUTHORIZED if the session is invalid or missing.
 * Passes the Next.js route context (params) as the third arg.
 */
export function withAuth(handler: AuthenticatedHandler) {
  return async (
    request: NextRequest,
    routeContext?: any
  ): Promise<NextResponse> => {
    const auth = await getAuthFromRequest(request);
    if (!auth) {
      return errorResponse("Authentication required", "UNAUTHORIZED", 401);
    }
    return handler(request, auth, routeContext);
  };
}

/**
 * Middleware that validates the session AND checks role authorization.
 * Returns 403 FORBIDDEN if the user's role is not in the allowed list.
 */
export function withRole(
  allowedRoles: RoleSlug[],
  handler: AuthenticatedHandler
) {
  return withAuth(async (request, auth, routeContext) => {
    if (!allowedRoles.includes(auth.user.role)) {
      return errorResponse(
        "You do not have permission to access this resource",
        "FORBIDDEN",
        403
      );
    }
    return handler(request, auth, routeContext);
  });
}

/**
 * Shorthand for withRole(["super_admin"], handler).
 * Protects admin-only routes.
 */
export function withAdmin(handler: AuthenticatedHandler) {
  return withRole(["super_admin" as RoleSlug], handler);
}


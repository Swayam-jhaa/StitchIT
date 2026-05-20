import { NextRequest } from "next/server";
import { withAuth } from "@/server/middleware";
import { successResponse } from "@/lib/utils/api";
import { errorResponse } from "@/lib/utils/api";
import { handleError } from "@/lib/utils/error";

export const GET = withAuth(async (_request, auth) => {
  try {
    return successResponse({
      user: {
        id: auth.user.id,
        fullName: auth.user.fullName,
        phone: auth.user.phone,
        role: auth.user.role,
      },
    });
  } catch (error) {
    const err = handleError(error);
    return errorResponse(err.message, err.code, err.status, err.details);
  }
});

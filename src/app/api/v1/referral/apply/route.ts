import { withAuth } from "@/server/middleware";
import { successResponse, errorResponse } from "@/lib/utils/api";
import { handleError } from "@/lib/utils/error";
import { applyReferralCodeSchema } from "@/lib/validations/api";
import { applyReferralCode, getUserReferralStatus } from "@/server/referral.queries";

/**
 * GET: Check if the user has applied a referral code.
 */
export const GET = withAuth(async (_request, auth) => {
  try {
    const status = await getUserReferralStatus(auth.user.id);
    return successResponse(status);
  } catch (error) {
    const err = handleError(error);
    return errorResponse(err.message, err.code, err.status, err.details);
  }
});

/**
 * POST: Apply a referral code to the authenticated user.
 */
export const POST = withAuth(async (request, auth) => {
  try {
    const body = await request.json();
    const parsed = applyReferralCodeSchema.parse(body);

    const result = await applyReferralCode(auth.user.id, parsed.code);
    return successResponse(result, 200);
  } catch (error) {
    const err = handleError(error);
    return errorResponse(err.message, err.code, err.status, err.details);
  }
});

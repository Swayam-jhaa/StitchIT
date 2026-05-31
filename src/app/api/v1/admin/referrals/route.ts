import { withAdmin } from "@/server/middleware";
import { successResponse, errorResponse } from "@/lib/utils/api";
import { handleError } from "@/lib/utils/error";
import { createReferralCampaignSchema } from "@/lib/validations/api";
import { getReferralCampaigns, createReferralCampaign } from "@/server/referral.queries";

/**
 * GET: Fetch all referral campaigns (Admin Only).
 */
export const GET = withAdmin(async (_request, _auth) => {
  try {
    const campaigns = await getReferralCampaigns();
    return successResponse(campaigns);
  } catch (error) {
    const err = handleError(error);
    return errorResponse(err.message, err.code, err.status, err.details);
  }
});

/**
 * POST: Create a new referral campaign code (Admin Only).
 */
export const POST = withAdmin(async (request, _auth) => {
  try {
    const body = await request.json();
    const parsed = createReferralCampaignSchema.parse(body);

    const campaign = await createReferralCampaign(parsed);
    return successResponse(campaign, 201);
  } catch (error) {
    const err = handleError(error);
    return errorResponse(err.message, err.code, err.status, err.details);
  }
});

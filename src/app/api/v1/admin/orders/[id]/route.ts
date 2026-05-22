import { withAdmin } from "@/server/middleware";
import { successResponse, errorResponse } from "@/lib/utils/api";
import { handleError } from "@/lib/utils/error";
import { updateOrderStatusAdmin, updateAlterationQuoteAdmin } from "@/server/admin.queries";
import { updateOrderStatusSchema, adminQuoteUpdateSchema } from "@/lib/validations/api";

export const PUT = withAdmin(async (request, auth, routeContext) => {
  try {
    const { id } = await routeContext.params;
    const body = await request.json();

    if ("status" in body) {
      // Order status transition
      const validated = updateOrderStatusSchema.parse(body);
      const updated = await updateOrderStatusAdmin(
        id,
        validated.status,
        auth.user.id,
        validated.reason ?? undefined
      );
      return successResponse(updated);
    } else if ("quoteAmount" in body) {
      // Alteration quote sharing
      const validated = adminQuoteUpdateSchema.parse(body);
      const updated = await updateAlterationQuoteAdmin(
        id,
        validated.quoteAmount,
        validated.notes ?? null,
        auth.user.id
      );
      return successResponse(updated);
    } else {
      return errorResponse("Invalid request payload", "VALIDATION_ERROR", 400);
    }
  } catch (error) {
    const err = handleError(error);
    return errorResponse(err.message, err.code, err.status, err.details);
  }
});

import { withAuth } from "@/server/middleware";
import { successResponse, errorResponse } from "@/lib/utils/api";
import { handleError } from "@/lib/utils/error";
import { getOrderDetail } from "@/server/order.queries";

export const GET = withAuth(async (_request, auth, routeContext) => {
  try {
    const { id } = await routeContext.params;
    const order = await getOrderDetail(id, auth.user.id);
    return successResponse(order);
  } catch (error) {
    const err = handleError(error);
    return errorResponse(err.message, err.code, err.status, err.details);
  }
});

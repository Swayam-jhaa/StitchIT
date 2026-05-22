import { withAuth } from "@/server/middleware";
import { successResponse, errorResponse } from "@/lib/utils/api";
import { handleError } from "@/lib/utils/error";
import { listOrdersQuerySchema } from "@/lib/validations/api";
import { getUserOrders } from "@/server/order.queries";

export const GET = withAuth(async (request, auth) => {
  try {
    const url = new URL(request.url);
    const query = listOrdersQuerySchema.parse({
      status: url.searchParams.get("status") || undefined,
      type: url.searchParams.get("type") || undefined,
      page: url.searchParams.get("page") || 1,
      limit: url.searchParams.get("limit") || 20,
    });
    const result = await getUserOrders(auth.user.id, query);
    return successResponse(result);
  } catch (error) {
    const err = handleError(error);
    return errorResponse(err.message, err.code, err.status, err.details);
  }
});

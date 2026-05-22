import { withAuth } from "@/server/middleware";
import { successResponse, errorResponse } from "@/lib/utils/api";
import { handleError } from "@/lib/utils/error";
import { createServiceRequestSchema } from "@/lib/validations/api";
import { createServiceRequestOrder } from "@/server/order.queries";

export const POST = withAuth(async (request, auth) => {
  try {
    const body = await request.json();
    const parsed = createServiceRequestSchema.parse(body);

    const order = await createServiceRequestOrder(
      auth.user.id,
      parsed,
      auth.user.fullName,
      auth.user.phone
    );

    return successResponse(order, 201);
  } catch (error) {
    const err = handleError(error);
    return errorResponse(err.message, err.code, err.status, err.details);
  }
});

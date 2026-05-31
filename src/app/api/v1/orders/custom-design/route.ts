import { withAuth } from "@/server/middleware";
import { successResponse, errorResponse } from "@/lib/utils/api";
import { handleError } from "@/lib/utils/error";
import { createCustomDesignSchema } from "@/lib/validations/api";
import { createCustomDesignOrder } from "@/server/custom-design.queries";

export const POST = withAuth(async (request, auth) => {
  try {
    const body = await request.json();
    const parsed = createCustomDesignSchema.parse(body);

    const order = await createCustomDesignOrder(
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

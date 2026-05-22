import { withAuth } from "@/server/middleware";
import { successResponse, errorResponse } from "@/lib/utils/api";
import { handleError } from "@/lib/utils/error";
import { updateAddressSchema } from "@/lib/validations/api";
import { updateAddress, softDeleteAddress } from "@/server/address.queries";

export const PUT = withAuth(async (request, auth, routeContext) => {
  try {
    const { id } = await routeContext.params;
    const body = await request.json();
    const parsed = updateAddressSchema.parse(body);
    const address = await updateAddress(auth.user.id, id, parsed);
    return successResponse(address);
  } catch (error) {
    const err = handleError(error);
    return errorResponse(err.message, err.code, err.status, err.details);
  }
});

export const DELETE = withAuth(async (_request, auth, routeContext) => {
  try {
    const { id } = await routeContext.params;
    const result = await softDeleteAddress(auth.user.id, id);
    return successResponse(result);
  } catch (error) {
    const err = handleError(error);
    return errorResponse(err.message, err.code, err.status, err.details);
  }
});

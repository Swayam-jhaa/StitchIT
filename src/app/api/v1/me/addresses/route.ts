import { withAuth } from "@/server/middleware";
import { successResponse, errorResponse } from "@/lib/utils/api";
import { handleError } from "@/lib/utils/error";
import { createAddressSchema } from "@/lib/validations/api";
import { getUserAddresses, createAddress } from "@/server/address.queries";

export const GET = withAuth(async (_request, auth) => {
  try {
    const addresses = await getUserAddresses(auth.user.id);
    return successResponse(addresses);
  } catch (error) {
    const err = handleError(error);
    return errorResponse(err.message, err.code, err.status, err.details);
  }
});

export const POST = withAuth(async (request, auth) => {
  try {
    const body = await request.json();
    const parsed = createAddressSchema.parse(body);
    const address = await createAddress(auth.user.id, parsed);
    return successResponse(address, 201);
  } catch (error) {
    const err = handleError(error);
    return errorResponse(err.message, err.code, err.status, err.details);
  }
});

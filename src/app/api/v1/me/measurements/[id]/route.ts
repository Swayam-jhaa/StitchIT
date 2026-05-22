import { withAuth } from "@/server/middleware";
import { successResponse, errorResponse } from "@/lib/utils/api";
import { handleError } from "@/lib/utils/error";
import { updateMeasurementProfileSchema } from "@/lib/validations/api";
import {
  getUserMeasurementProfile,
  updateMeasurementProfile,
  archiveMeasurementProfile,
} from "@/server/measurement.queries";

export const GET = withAuth(async (_request, auth, { params }: { params: Promise<{ id: string }> }) => {
  try {
    const { id } = await params;
    const profile = await getUserMeasurementProfile(auth.user.id, id);
    return successResponse(profile);
  } catch (error) {
    const err = handleError(error);
    return errorResponse(err.message, err.code, err.status, err.details);
  }
});

export const PUT = withAuth(async (request, auth, { params }: { params: Promise<{ id: string }> }) => {
  try {
    const { id } = await params;
    const body = await request.json();
    const parsed = updateMeasurementProfileSchema.parse(body);
    const profile = await updateMeasurementProfile(auth.user.id, id, parsed);
    return successResponse(profile);
  } catch (error) {
    const err = handleError(error);
    return errorResponse(err.message, err.code, err.status, err.details);
  }
});

export const DELETE = withAuth(async (_request, auth, { params }: { params: Promise<{ id: string }> }) => {
  try {
    const { id } = await params;
    const result = await archiveMeasurementProfile(auth.user.id, id);
    return successResponse(result);
  } catch (error) {
    const err = handleError(error);
    return errorResponse(err.message, err.code, err.status, err.details);
  }
});

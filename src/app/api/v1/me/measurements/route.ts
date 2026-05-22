import { NextRequest } from "next/server";
import { withAuth } from "@/server/middleware";
import { successResponse, errorResponse } from "@/lib/utils/api";
import { handleError } from "@/lib/utils/error";
import { createMeasurementProfileSchema } from "@/lib/validations/api";
import {
  getUserMeasurementProfiles,
  createMeasurementProfile,
} from "@/server/measurement.queries";

export const GET = withAuth(async (_request, auth) => {
  try {
    const profiles = await getUserMeasurementProfiles(auth.user.id);
    return successResponse(profiles);
  } catch (error) {
    const err = handleError(error);
    return errorResponse(err.message, err.code, err.status, err.details);
  }
});

export const POST = withAuth(async (request, auth) => {
  try {
    const body = await request.json();
    const parsed = createMeasurementProfileSchema.parse(body);
    const profile = await createMeasurementProfile(auth.user.id, parsed);
    return successResponse(profile, 201);
  } catch (error) {
    const err = handleError(error);
    return errorResponse(err.message, err.code, err.status, err.details);
  }
});

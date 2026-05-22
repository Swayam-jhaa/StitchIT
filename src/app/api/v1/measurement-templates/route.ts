import { NextRequest } from "next/server";
import { successResponse, errorResponse } from "@/lib/utils/api";
import { handleError } from "@/lib/utils/error";
import { getActiveMeasurementTemplates } from "@/server/measurement.queries";

export async function GET(_request: NextRequest) {
  try {
    const templates = await getActiveMeasurementTemplates();
    return successResponse(templates);
  } catch (error) {
    const err = handleError(error);
    return errorResponse(err.message, err.code, err.status, err.details);
  }
}

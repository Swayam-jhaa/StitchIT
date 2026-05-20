import { NextRequest, NextResponse } from "next/server";
import {
  getAuthFromRequest,
  revokeSession,
  clearSessionCookieOnResponse,
} from "@/server/auth";
import { handleError } from "@/lib/utils/error";
import { errorResponse } from "@/lib/utils/api";

export async function POST(request: NextRequest) {
  try {
    const auth = await getAuthFromRequest(request);

    if (auth) {
      await revokeSession(auth.session.sessionId);
    }

    const response = NextResponse.json(
      { success: true, message: "Logged out successfully" },
      { status: 200 }
    );

    clearSessionCookieOnResponse(response);

    return response;
  } catch (error) {
    const err = handleError(error);
    return errorResponse(err.message, err.code, err.status, err.details);
  }
}

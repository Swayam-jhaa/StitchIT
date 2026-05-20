import { NextRequest } from "next/server";
import { prisma } from "@/server/db";
import { hashValue } from "@/server/auth";
import { rateLimit } from "@/server/rate-limit";
import { successResponse, errorResponse } from "@/lib/utils/api";
import { validateSchema } from "@/lib/validations/validate";
import { requestOtpSchema } from "@/lib/validations/api";
import { handleError } from "@/lib/utils/error";
import { AUTH, RATE_LIMIT } from "@/lib/constants";
import { logger } from "@/lib/utils/logger";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { phone } = validateSchema(requestOtpSchema, body);

    // Rate-limit by phone
    const rateLimitResult = rateLimit({
      key: `otp_request:${phone}`,
      limit: RATE_LIMIT.OTP_REQUEST.limit,
      windowMs: RATE_LIMIT.OTP_REQUEST.windowMs,
    });

    if (!rateLimitResult.allowed) {
      return errorResponse(
        "Too many OTP requests. Please try again later.",
        "RATE_LIMITED",
        429
      );
    }

    // Generate OTP (mock for development)
    const otp = AUTH.MOCK_OTP;
    const otpHash = hashValue(otp);

    // Create OTP challenge
    await prisma.authOtp.create({
      data: {
        phone,
        otpHash,
        purpose: "login",
        expiresAt: new Date(Date.now() + AUTH.OTP_EXPIRY_MS),
        maxAttempts: AUTH.OTP_MAX_ATTEMPTS,
      },
    });

    logger.info("OTP requested", { phone });

    // Always return generic success — do not reveal whether the phone exists
    return successResponse({ message: "OTP sent successfully" });
  } catch (error) {
    const err = handleError(error);
    return errorResponse(err.message, err.code, err.status, err.details);
  }
}

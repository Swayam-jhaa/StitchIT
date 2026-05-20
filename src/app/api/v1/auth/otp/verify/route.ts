import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/server/db";
import {
  hashValue,
  createSession,
  setSessionCookieOnResponse,
} from "@/server/auth";
import { rateLimit } from "@/server/rate-limit";
import { errorResponse } from "@/lib/utils/api";
import { validateSchema } from "@/lib/validations/validate";
import { verifyOtpSchema } from "@/lib/validations/api";
import { handleError } from "@/lib/utils/error";
import { RATE_LIMIT } from "@/lib/constants";
import { logger } from "@/lib/utils/logger";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { phone, otp } = validateSchema(verifyOtpSchema, body);

    // Rate-limit by phone
    const rateLimitResult = rateLimit({
      key: `otp_verify:${phone}`,
      limit: RATE_LIMIT.OTP_VERIFY.limit,
      windowMs: RATE_LIMIT.OTP_VERIFY.windowMs,
    });

    if (!rateLimitResult.allowed) {
      return errorResponse(
        "Too many verification attempts. Please try again later.",
        "RATE_LIMITED",
        429
      );
    }

    // Find the latest unexpired, unconsumed OTP for this phone
    const otpRecord = await prisma.authOtp.findFirst({
      where: {
        phone,
        consumedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: "desc" },
    });

    if (!otpRecord) {
      return errorResponse(
        "OTP has expired or does not exist. Please request a new one.",
        "OTP_EXPIRED",
        401
      );
    }

    // Check max attempts
    if (otpRecord.attempts >= otpRecord.maxAttempts) {
      return errorResponse(
        "Maximum verification attempts exceeded. Please request a new OTP.",
        "OTP_INVALID",
        401
      );
    }

    // Increment attempts
    await prisma.authOtp.update({
      where: { id: otpRecord.id },
      data: { attempts: { increment: 1 } },
    });

    // Compare hashed OTP
    const otpHash = hashValue(otp);
    if (otpHash !== otpRecord.otpHash) {
      return errorResponse("Invalid OTP", "OTP_INVALID", 401);
    }

    // Mark OTP as verified and consumed
    await prisma.authOtp.update({
      where: { id: otpRecord.id },
      data: {
        verifiedAt: new Date(),
        consumedAt: new Date(),
      },
    });

    // Find or create user
    let user = await prisma.user.findUnique({
      where: { phone },
      include: { role: true },
    });

    if (!user) {
      // Find the default customer role
      const customerRole = await prisma.role.findFirst({
        where: { slug: "customer" },
      });

      if (!customerRole) {
        logger.error("Customer role not found in database");
        return errorResponse(
          "System configuration error",
          "INTERNAL_SERVER_ERROR",
          500
        );
      }

      user = await prisma.user.create({
        data: {
          roleId: customerRole.id,
          fullName: "",
          phone,
          status: "active",
          lastLoginAt: new Date(),
        },
        include: { role: true },
      });

      logger.info("New user created via OTP", { userId: user.id, phone });
    } else {
      // Update last login
      await prisma.user.update({
        where: { id: user.id },
        data: { lastLoginAt: new Date() },
      });
    }

    // Create session
    const ip = request.headers.get("x-forwarded-for") ?? request.headers.get("x-real-ip");
    const userAgent = request.headers.get("user-agent");
    const sessionToken = await createSession(user.id, ip, userAgent);

    // Build response with session cookie
    const responseData = {
      user: {
        id: user.id,
        fullName: user.fullName,
        phone: user.phone,
        role: user.role.slug,
      },
    };

    const response = NextResponse.json(
      { success: true, data: responseData },
      { status: 200 }
    );

    setSessionCookieOnResponse(response, sessionToken);

    logger.info("OTP verified, session created", { userId: user.id });

    return response;
  } catch (error) {
    const err = handleError(error);
    return errorResponse(err.message, err.code, err.status, err.details);
  }
}

import "server-only";

import { prisma } from "./db";
import type { CreateReferralCampaignInput } from "@/lib/validations/api";
import { AppError } from "@/lib/utils/error";
import { Prisma } from "@/generated/prisma";

/**
 * Apply a referral code to a user.
 */
export async function applyReferralCode(userId: string, code: string) {
  // 1. Check if user already applied a code
  const existingReferral = await prisma.userReferral.findUnique({
    where: { refereeUserId: userId },
  });
  if (existingReferral) {
    throw new AppError("You have already applied a referral code", "VALIDATION_ERROR", 400);
  }

  // 2. Fetch the referral campaign code
  const referralCode = await prisma.referralCode.findUnique({
    where: { code: code.toUpperCase().trim() },
  });
  if (!referralCode) {
    throw new AppError("Invalid referral code", "NOT_FOUND", 404);
  }

  if (!referralCode.isActive) {
    throw new AppError("This referral code is no longer active", "VALIDATION_ERROR", 400);
  }

  if (referralCode.expiresAt && new Date(referralCode.expiresAt) < new Date()) {
    throw new AppError("This referral code has expired", "VALIDATION_ERROR", 400);
  }

  // 3. Create the UserReferral mapping
  const userReferral = await prisma.userReferral.create({
    data: {
      refereeUserId: userId,
      referralCodeId: referralCode.id,
      status: "pending",
    },
    include: {
      referralCode: true,
    },
  });

  return {
    id: userReferral.id,
    code: referralCode.code,
    campaignName: referralCode.campaignName,
    discountPercentage: referralCode.discountPercentage ? Number(referralCode.discountPercentage) : null,
  };
}

/**
 * Check if a user has completed referral onboarding.
 */
export async function getUserReferralStatus(userId: string) {
  const referral = await prisma.userReferral.findUnique({
    where: { refereeUserId: userId },
    include: {
      referralCode: true,
    },
  });

  return referral
    ? {
        hasApplied: true,
        code: referral.referralCode.code,
        campaignName: referral.referralCode.campaignName,
        discountPercentage: referral.referralCode.discountPercentage
          ? Number(referral.referralCode.discountPercentage)
          : null,
      }
    : {
        hasApplied: false,
      };
}

/**
 * Create a new referral campaign code.
 */
export async function createReferralCampaign(data: CreateReferralCampaignInput) {
  const codeFormatted = data.code.toUpperCase().trim();

  // Check uniqueness
  const existing = await prisma.referralCode.findUnique({
    where: { code: codeFormatted },
  });
  if (existing) {
    throw new AppError("Referral campaign code already exists", "VALIDATION_ERROR", 400);
  }

  const referralCode = await prisma.referralCode.create({
    data: {
      code: codeFormatted,
      campaignName: data.campaignName,
      discountPercentage: data.discountPercentage ? new Prisma.Decimal(data.discountPercentage) : null,
      expiresAt: data.expiresAt ? new Date(data.expiresAt) : null,
      metadataJson: data.metadataJson ?? Prisma.DbNull,
    },
  });

  return {
    ...referralCode,
    discountPercentage: referralCode.discountPercentage ? Number(referralCode.discountPercentage) : null,
  };
}

/**
 * Fetch all referral campaigns.
 */
export async function getReferralCampaigns() {
  const campaigns = await prisma.referralCode.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      _count: {
        select: {
          userReferrals: true,
        },
      },
    },
  });

  return campaigns.map((c) => ({
    ...c,
    discountPercentage: c.discountPercentage ? Number(c.discountPercentage) : null,
    refereeCount: c._count.userReferrals,
  }));
}

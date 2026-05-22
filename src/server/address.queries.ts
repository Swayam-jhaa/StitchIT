import "server-only";
import { prisma } from "./db";
import type {
  CreateAddressInput,
  UpdateAddressInput,
} from "@/lib/validations/api";
import { AppError } from "@/lib/utils/error";

/**
 * List user's non-deleted addresses.
 */
export async function getUserAddresses(userId: string) {
  return prisma.address.findMany({
    where: { userId, deletedAt: null },
    orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
  });
}

/**
 * Create a new address.
 */
export async function createAddress(userId: string, data: CreateAddressInput) {
  return prisma.$transaction(async (tx) => {
    if (data.isDefault) {
      await tx.address.updateMany({
        where: { userId, isDefault: true },
        data: { isDefault: false },
      });
    }
    return tx.address.create({
      data: { userId, ...data },
    });
  });
}

/**
 * Update an address.
 */
export async function updateAddress(
  userId: string,
  addressId: string,
  data: UpdateAddressInput
) {
  const addr = await prisma.address.findFirst({
    where: { id: addressId, userId, deletedAt: null },
  });
  if (!addr) {
    throw new AppError("Address not found", "NOT_FOUND", 404);
  }

  return prisma.$transaction(async (tx) => {
    if (data.isDefault) {
      await tx.address.updateMany({
        where: { userId, isDefault: true, id: { not: addressId } },
        data: { isDefault: false },
      });
    }
    return tx.address.update({
      where: { id: addressId },
      data,
    });
  });
}

/**
 * Soft delete an address.
 */
export async function softDeleteAddress(userId: string, addressId: string) {
  const addr = await prisma.address.findFirst({
    where: { id: addressId, userId, deletedAt: null },
  });
  if (!addr) {
    throw new AppError("Address not found", "NOT_FOUND", 404);
  }

  await prisma.address.update({
    where: { id: addressId },
    data: { deletedAt: new Date(), isDefault: false },
  });

  return { id: addressId, deleted: true };
}

import "server-only";

import { prisma } from "./db";
import type { CreateCustomDesignInput } from "@/lib/validations/api";
import { AppError } from "@/lib/utils/error";
import { OrderStatus, OrderType, PaymentStatus } from "@/generated/prisma";
import { generateOrderNumber } from "./order.queries";

/**
 * Create a Custom Design order request.
 */
export async function createCustomDesignOrder(
  userId: string,
  data: CreateCustomDesignInput,
  userName: string,
  userPhone: string | null
) {
  // 1. Fetch address
  const address = await prisma.address.findFirst({
    where: { id: data.addressId, userId, deletedAt: null },
  });
  if (!address) {
    throw new AppError("Address not found", "NOT_FOUND", 404);
  }

  // 2. Verify photos exist and belong to the user
  const photos = await prisma.mediaAsset.findMany({
    where: {
      id: { in: data.photos },
      uploadedBy: userId,
    },
  });
  if (photos.length !== data.photos.length) {
    throw new AppError(
      "One or more uploaded photos were not found or do not belong to you",
      "VALIDATION_ERROR",
      400
    );
  }

  // 3. Verify measurement profile if provided
  if (data.measurementProfileId) {
    const profile = await prisma.userMeasurementProfile.findFirst({
      where: {
        id: data.measurementProfileId,
        userId,
        status: "active",
      },
    });
    if (!profile) {
      throw new AppError(
        "Measurement profile not found or not owned by user",
        "VALIDATION_ERROR",
        400
      );
    }
  }

  const orderNumber = await generateOrderNumber();

  return prisma.$transaction(async (tx) => {
    // Snapshot address
    const addressSnapshot = {
      label: address.label,
      recipientName: address.recipientName,
      phone: address.phone,
      line1: address.line1,
      line2: address.line2,
      landmark: address.landmark,
      city: address.city,
      state: address.state,
      pincode: address.pincode,
    };

    // Create the Order
    const order = await tx.order.create({
      data: {
        orderNumber,
        userId,
        orderType: OrderType.custom_design,
        status: OrderStatus.quote_pending,
        paymentMethod: data.paymentMethod,
        paymentStatus: PaymentStatus.pending,
        addressId: data.addressId,
        customerNameSnapshot: userName,
        customerPhoneSnapshot: userPhone || address.phone,
        customerAddressSnapshot: addressSnapshot,
        subtotalAmount: 0,
        totalAmount: 0,
        currency: "INR",
      },
    });

    // Create the CustomDesignRequest
    const customDesignRequest = await tx.customDesignRequest.create({
      data: {
        orderId: order.id,
        fabricSource: data.fabricSource,
        selectedFabricName: data.selectedFabricName ?? null,
        itemType: data.itemType,
        description: data.description,
        measurementProfileId: data.measurementProfileId ?? null,
      },
    });

    // Create custom design photos and link MediaAssets
    for (const photoId of data.photos) {
      await tx.customDesignRequestPhoto.create({
        data: {
          customDesignRequestId: customDesignRequest.id,
          mediaAssetId: photoId,
        },
      });

      // Update MediaAsset entityId to link to this custom design request
      await tx.mediaAsset.update({
        where: { id: photoId },
        data: {
          entityId: customDesignRequest.id,
        },
      });
    }

    // Create initial status history
    await tx.orderStatusHistory.create({
      data: {
        orderId: order.id,
        previousStatus: null,
        newStatus: OrderStatus.quote_pending,
        changedBy: userId,
      },
    });

    return {
      id: order.id,
      orderNumber: order.orderNumber,
      orderType: order.orderType,
      status: order.status,
    };
  });
}

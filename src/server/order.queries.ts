import "server-only";
import { prisma } from "./db";
import type {
  CreateReadyMadeOrderInput,
  ListOrdersQuery,
  CreateServiceRequestInput,
} from "@/lib/validations/api";
import { AppError } from "@/lib/utils/error";
import { OrderStatus, OrderType, PaymentStatus, Prisma } from "@/generated/prisma";

/**
 * Generate a unique order number: STITCH-XXXXXX
 */
export async function generateOrderNumber(): Promise<string> {
  for (let i = 0; i < 10; i++) {
    const num = Math.floor(100000 + Math.random() * 900000);
    const orderNumber = `STITCH-${num}`;
    const existing = await prisma.order.findUnique({
      where: { orderNumber },
      select: { id: true },
    });
    if (!existing) return orderNumber;
  }
  // Fallback with timestamp
  return `STITCH-${Date.now().toString(36).toUpperCase()}`;
}

/**
 * Create a ready-made order in a single transaction.
 */
export async function createReadyMadeOrder(
  userId: string,
  data: CreateReadyMadeOrderInput,
  userName: string,
  userPhone: string | null
) {
  // Pre-validate: fetch address
  const address = await prisma.address.findFirst({
    where: { id: data.addressId, userId, deletedAt: null },
  });
  if (!address) {
    throw new AppError("Address not found", "NOT_FOUND", 404);
  }

  // Pre-validate: fetch all products
  const productIds = data.items.map((i) => i.productId);
  const products = await prisma.product.findMany({
    where: { id: { in: productIds }, status: "active", deletedAt: null },
    include: {
      variants: true,
      template: { select: { id: true } },
    },
  });

  if (products.length !== productIds.length) {
    throw new AppError(
      "One or more products not found or inactive",
      "VALIDATION_ERROR",
      400
    );
  }

  const productMap = new Map(products.map((p) => [p.id, p]));

  // Validate variants + measurements
  for (const item of data.items) {
    const product = productMap.get(item.productId)!;

    if (item.variantId) {
      const variant = product.variants.find(
        (v) => v.id === item.variantId && v.status === "active"
      );
      if (!variant) {
        throw new AppError(
          `Variant ${item.variantId} not found for product ${product.name}`,
          "VALIDATION_ERROR",
          400
        );
      }
    }

    if (item.measurementProfileId) {
      const profile = await prisma.userMeasurementProfile.findFirst({
        where: {
          id: item.measurementProfileId,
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
  }

  const orderNumber = await generateOrderNumber();

  return prisma.$transaction(async (tx) => {
    // Calculate prices
    let subtotal = 0;
    const itemsData = [];

    for (const item of data.items) {
      const product = productMap.get(item.productId)!;
      const variant = item.variantId
        ? product.variants.find((v) => v.id === item.variantId)
        : null;

      const basePrice = product.basePrice ? Number(product.basePrice) : 0;
      const extraPrice = variant ? Number(variant.extraPrice) : 0;
      const unitPrice = basePrice + extraPrice;
      const lineTotal = unitPrice * (item.quantity || 1);
      subtotal += lineTotal;

      const variantSnapshot = variant
        ? {
            id: variant.id,
            name: variant.name,
            sku: variant.sku,
            colorName: variant.colorName,
            colorHex: variant.colorHex,
            extraPrice: Number(variant.extraPrice),
            imageUrl: variant.imageUrl,
            status: variant.status,
          }
        : Prisma.DbNull;

      itemsData.push({
        productId: item.productId,
        variantId: item.variantId ?? null,
        templateId: product.template?.id ?? null,
        quantity: item.quantity || 1,
        unitPrice,
        lineTotal,
        selectedColorSnapshot: variant?.colorName ?? null,
        selectedVariantSnapshot: variantSnapshot,
        measurementProfileId: item.measurementProfileId ?? null,
      });
    }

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

    // Create order
    const order = await tx.order.create({
      data: {
        orderNumber,
        userId,
        orderType: OrderType.ready_made,
        status: OrderStatus.placed,
        paymentMethod: data.paymentMethod,
        paymentStatus: PaymentStatus.pending,
        addressId: data.addressId,
        customerNameSnapshot: userName,
        customerPhoneSnapshot: userPhone || address.phone,
        customerAddressSnapshot: addressSnapshot,
        subtotalAmount: subtotal,
        totalAmount: subtotal, // No tax/shipping in MVP
        currency: "INR",
      },
    });

    // Create order items + measurement values
    for (const itemData of itemsData) {
      const { measurementProfileId, ...orderItemFields } = itemData;

      const orderItem = await tx.orderItem.create({
        data: {
          orderId: order.id,
          ...orderItemFields,
        },
      });

      // Copy measurement values from profile to order item
      if (measurementProfileId) {
        const profileValues =
          await tx.userMeasurementProfileValue.findMany({
            where: { profileId: measurementProfileId },
          });

        if (profileValues.length > 0) {
          await tx.orderItemMeasurementValue.createMany({
            data: profileValues.map((v) => ({
              orderItemId: orderItem.id,
              fieldKey: v.fieldKey,
              fieldLabel: v.fieldLabel,
              valueText: v.valueText,
              valueNumber: v.valueNumber,
              unit: v.unit,
              sourceProfileId: measurementProfileId,
            })),
          });
        }
      }
    }

    // Create initial status history
    await tx.orderStatusHistory.create({
      data: {
        orderId: order.id,
        previousStatus: null,
        newStatus: OrderStatus.placed,
        changedBy: userId,
      },
    });

    return {
      id: order.id,
      orderNumber: order.orderNumber,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      totalAmount: Number(order.totalAmount),
    };
  });
}

/**
 * List user's orders with pagination.
 */
export async function getUserOrders(userId: string, params: ListOrdersQuery) {
  const where: Record<string, unknown> = { userId };
  if (params.status) where.status = params.status;
  if (params.type) where.orderType = params.type;

  const [items, total] = await Promise.all([
    prisma.order.findMany({
      where,
      include: {
        items: {
          include: {
            product: { select: { name: true, slug: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      skip: ((params.page || 1) - 1) * (params.limit || 20),
      take: params.limit || 20,
    }),
    prisma.order.count({ where }),
  ]);

  return {
    items: items.map((o) => ({
      ...o,
      subtotalAmount: Number(o.subtotalAmount),
      discountAmount: Number(o.discountAmount),
      shippingAmount: Number(o.shippingAmount),
      taxAmount: Number(o.taxAmount),
      totalAmount: Number(o.totalAmount),
      items: o.items.map((i) => ({
        ...i,
        unitPrice: Number(i.unitPrice),
        lineTotal: Number(i.lineTotal),
      })),
    })),
    pagination: {
      page: params.page || 1,
      limit: params.limit || 20,
      total,
      totalPages: Math.ceil(total / (params.limit || 20)),
    },
  };
}

/**
 * Get full order detail.
 */
export async function getOrderDetail(orderId: string, userId?: string) {
  const where: Record<string, unknown> = { id: orderId };
  if (userId) where.userId = userId;

  const order = await prisma.order.findFirst({
    where,
    include: {
      items: {
        include: {
          product: { select: { name: true, slug: true } },
          variant: { select: { name: true, colorName: true, colorHex: true } },
          measurementValues: { orderBy: { fieldKey: "asc" } },
        },
      },
      statusHistory: { orderBy: { createdAt: "asc" } },
      payments: { orderBy: { createdAt: "desc" } },
      serviceRequest: {
        include: {
          photos: {
            include: {
              mediaAsset: true,
            },
          },
        },
      },
      customDesignRequest: {
        include: {
          measurementProfile: {
            include: {
              values: true,
            },
          },
          photos: {
            include: {
              mediaAsset: true,
            },
          },
        },
      },
    },
  });

  if (!order) {
    throw new AppError("Order not found", "NOT_FOUND", 404);
  }

  return {
    ...order,
    subtotalAmount: Number(order.subtotalAmount),
    discountAmount: Number(order.discountAmount),
    shippingAmount: Number(order.shippingAmount),
    taxAmount: Number(order.taxAmount),
    totalAmount: Number(order.totalAmount),
    items: order.items.map((i) => ({
      ...i,
      unitPrice: Number(i.unitPrice),
      lineTotal: Number(i.lineTotal),
      measurementValues: i.measurementValues.map((v) => ({
        ...v,
        valueNumber: v.valueNumber ? Number(v.valueNumber) : null,
      })),
    })),
    payments: order.payments.map((p) => ({
      ...p,
      amount: Number(p.amount),
    })),
    serviceRequest: order.serviceRequest
      ? {
          ...order.serviceRequest,
          clientQuoteAmount: order.serviceRequest.clientQuoteAmount
            ? Number(order.serviceRequest.clientQuoteAmount)
            : null,
          photos: order.serviceRequest.photos.map((p) => ({
            ...p,
            mediaAsset: p.mediaAsset
              ? {
                  ...p.mediaAsset,
                }
              : null,
          })),
        }
      : null,
    customDesignRequest: order.customDesignRequest
      ? {
          ...order.customDesignRequest,
          clientQuoteAmount: order.customDesignRequest.clientQuoteAmount
            ? Number(order.customDesignRequest.clientQuoteAmount)
            : null,
          measurementProfile: order.customDesignRequest.measurementProfile
            ? {
                ...order.customDesignRequest.measurementProfile,
                values: order.customDesignRequest.measurementProfile.values.map((v) => ({
                  ...v,
                  valueNumber: v.valueNumber ? Number(v.valueNumber) : null,
                })),
              }
            : null,
          photos: order.customDesignRequest.photos.map((p) => ({
            ...p,
            mediaAsset: p.mediaAsset
              ? {
                  ...p.mediaAsset,
                }
              : null,
          })),
        }
      : null,
  };
}

/**
 * Create an alteration/repair service request order.
 */
export async function createServiceRequestOrder(
  userId: string,
  data: CreateServiceRequestInput,
  userName: string,
  userPhone: string | null
) {
  // Pre-validate: fetch address
  const address = await prisma.address.findFirst({
    where: { id: data.addressId, userId, deletedAt: null },
  });
  if (!address) {
    throw new AppError("Address not found", "NOT_FOUND", 404);
  }

  // Pre-validate: verify that all photos exist and belong to the user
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

    // Create the order
    const order = await tx.order.create({
      data: {
        orderNumber,
        userId,
        orderType: data.serviceType, // alteration or repair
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

    // Create the service request
    const serviceRequest = await tx.orderServiceRequest.create({
      data: {
        orderId: order.id,
        serviceType: data.serviceType,
        itemType: data.itemType,
        issueType: data.issueType,
        description: data.description,
      },
    });

    // Create the service request photos and update the MediaAsset entityId
    for (const photoId of data.photos) {
      await tx.orderServiceRequestPhoto.create({
        data: {
          serviceRequestId: serviceRequest.id,
          mediaAssetId: photoId,
        },
      });

      // Update MediaAsset entityId to link to this service request
      await tx.mediaAsset.update({
        where: { id: photoId },
        data: {
          entityId: serviceRequest.id,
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
      serviceType: order.orderType,
      status: order.status,
    };
  });
}


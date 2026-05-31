import "server-only";

import { prisma } from "./db";
import { OrderStatus, PaymentStatus, Prisma } from "@/generated/prisma";
import { AppError } from "@/lib/utils/error";

// Helper helper to convert Prisma.Decimal to number
function toNum(val: Prisma.Decimal | null | undefined): number | null {
  if (val === null || val === undefined) return null;
  return Number(val);
}

export async function getAdminOrders() {
  const orders = await prisma.order.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      user: {
        select: {
          id: true,
          fullName: true,
          email: true,
          phone: true,
        },
      },
      items: {
        include: {
          product: {
            select: {
              id: true,
              name: true,
              slug: true,
            },
          },
          variant: {
            select: {
              id: true,
              name: true,
              colorName: true,
              colorHex: true,
            },
          },
          measurementValues: {
            orderBy: { fieldKey: "asc" },
          },
        },
      },
      serviceRequest: {
        include: {
          photos: {
            include: {
              mediaAsset: {
                select: {
                  id: true,
                  publicUrl: true,
                },
              },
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
              mediaAsset: {
                select: {
                  id: true,
                  publicUrl: true,
                },
              },
            },
          },
        },
      },
      payments: {
        orderBy: { createdAt: "desc" },
      },
      statusHistory: {
        orderBy: { createdAt: "desc" },
        include: {
          changedByUser: {
            select: {
              id: true,
              fullName: true,
            },
          },
        },
      },
    },
  });

  // Convert decimal values to standard numbers
  return orders.map((o) => ({
    ...o,
    subtotalAmount: toNum(o.subtotalAmount) ?? 0,
    discountAmount: toNum(o.discountAmount) ?? 0,
    shippingAmount: toNum(o.shippingAmount) ?? 0,
    taxAmount: toNum(o.taxAmount) ?? 0,
    totalAmount: toNum(o.totalAmount) ?? 0,
    items: o.items.map((i) => ({
      ...i,
      unitPrice: toNum(i.unitPrice) ?? 0,
      lineTotal: toNum(i.lineTotal) ?? 0,
      measurementValues: i.measurementValues.map((mv) => ({
        ...mv,
        valueNumber: toNum(mv.valueNumber),
      })),
    })),
    serviceRequest: o.serviceRequest
      ? {
          ...o.serviceRequest,
          clientQuoteAmount: toNum(o.serviceRequest.clientQuoteAmount),
          photos: o.serviceRequest.photos.map((p) => ({
            ...p,
            mediaAsset: p.mediaAsset,
          })),
        }
      : null,
    customDesignRequest: o.customDesignRequest
      ? {
          ...o.customDesignRequest,
          measurementProfile: o.customDesignRequest.measurementProfile
            ? {
                ...o.customDesignRequest.measurementProfile,
                values: o.customDesignRequest.measurementProfile.values.map((v) => ({
                  ...v,
                  valueNumber: toNum(v.valueNumber),
                })),
              }
            : null,
          photos: o.customDesignRequest.photos.map((p) => ({
            ...p,
            mediaAsset: p.mediaAsset,
          })),
        }
      : null,
    payments: o.payments.map((p) => ({
      ...p,
      amount: toNum(p.amount) ?? 0,
    })),
  }));
}

export async function updateOrderStatusAdmin(
  orderId: string,
  newStatus: OrderStatus,
  changedByUserId: string,
  reason?: string
) {
  return prisma.$transaction(async (tx) => {
    // 1. Fetch current order
    const order = await tx.order.findUnique({
      where: { id: orderId },
      select: { id: true, status: true, orderNumber: true },
    });

    if (!order) {
      throw new AppError("Order not found", "NOT_FOUND", 404);
    }

    if (order.status === newStatus) {
      return order;
    }

    // 2. Prepare dynamic timestamp updates based on status
    const data: Prisma.OrderUpdateInput = { status: newStatus };
    const now = new Date();

    if (newStatus === OrderStatus.pickup_scheduled) {
      data.pickupScheduledAt = now;
    } else if (newStatus === OrderStatus.under_stitching) {
      data.stitchingStartedAt = now;
    } else if (newStatus === OrderStatus.out_for_delivery) {
      data.outForDeliveryAt = now;
    } else if (newStatus === OrderStatus.delivered) {
      data.deliveredAt = now;
      // Mark COD payments as paid upon delivery
      await tx.payment.updateMany({
        where: { orderId, method: "cod", status: "pending" },
        data: { status: PaymentStatus.paid, paidAt: now },
      });
      // Update order's paymentStatus to paid
      data.paymentStatus = PaymentStatus.paid;
    } else if (newStatus === OrderStatus.cancelled) {
      data.cancelledAt = now;
      data.cancellationReason = reason || "Cancelled by admin";
    }

    // 3. Update Order
    const updatedOrder = await tx.order.update({
      where: { id: orderId },
      data,
    });

    // 4. Create OrderStatusHistory record
    await tx.orderStatusHistory.create({
      data: {
        orderId,
        previousStatus: order.status,
        newStatus,
        changedBy: changedByUserId,
        changeReason: reason || `Status updated to ${newStatus}`,
      },
    });

    // 5. Create ActivityLog record
    await tx.activityLog.create({
      data: {
        actorUserId: changedByUserId,
        action: `UPDATE_ORDER_STATUS`,
        entityType: "Order",
        entityId: orderId,
        metadataJson: {
          orderNumber: order.orderNumber,
          previousStatus: order.status,
          newStatus,
          reason,
        },
      },
    });

    return updatedOrder;
  });
}

export async function updateAlterationQuoteAdmin(
  orderId: string,
  quoteAmount: number,
  notes: string | null,
  changedByUserId: string
) {
  return prisma.$transaction(async (tx) => {
    // 1. Fetch current order & its serviceRequest
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: { serviceRequest: true },
    });

    if (!order) {
      throw new AppError("Order not found", "NOT_FOUND", 404);
    }

    if (!order.serviceRequest) {
      throw new AppError(
        "Order does not have a linked alteration/repair request",
        "VALIDATION_ERROR",
        400
      );
    }

    const previousStatus = order.status;
    const newStatus = OrderStatus.quote_shared;

    // 2. Update service request details
    await tx.orderServiceRequest.update({
      where: { id: order.serviceRequest.id },
      data: {
        clientQuoteAmount: new Prisma.Decimal(quoteAmount),
        clientQuoteNotes: notes,
        quoteSharedAt: new Date(),
      },
    });

    // 3. Update order status to quote_shared, and update order totalAmount / subtotalAmount to quoteAmount
    const updatedOrder = await tx.order.update({
      where: { id: orderId },
      data: {
        status: newStatus,
        subtotalAmount: new Prisma.Decimal(quoteAmount),
        totalAmount: new Prisma.Decimal(quoteAmount),
      },
    });

    // 4. Update the order item's unitPrice and lineTotal as well (for consistency)
    const orderItem = await tx.orderItem.findFirst({
      where: { orderId },
    });
    if (orderItem) {
      await tx.orderItem.update({
        where: { id: orderItem.id },
        data: {
          unitPrice: new Prisma.Decimal(quoteAmount),
          lineTotal: new Prisma.Decimal(quoteAmount),
        },
      });
    }

    // 5. Create OrderStatusHistory record
    await tx.orderStatusHistory.create({
      data: {
        orderId,
        previousStatus,
        newStatus,
        changedBy: changedByUserId,
        changeReason: `Alteration quote shared: INR ${quoteAmount}`,
      },
    });

    // 6. Create ActivityLog record
    await tx.activityLog.create({
      data: {
        actorUserId: changedByUserId,
        action: `SHARE_ALTERATION_QUOTE`,
        entityType: "Order",
        entityId: orderId,
        metadataJson: {
          orderNumber: order.orderNumber,
          quoteAmount,
          notes,
        },
      },
    });

    return updatedOrder;
  });
}

export async function rejectAlterationQuoteAdmin(
  orderId: string,
  reason: string,
  changedByUserId: string
) {
  return prisma.$transaction(async (tx) => {
    // 1. Fetch current order & its serviceRequest
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: { serviceRequest: true },
    });

    if (!order) {
      throw new AppError("Order not found", "NOT_FOUND", 404);
    }

    if (!order.serviceRequest) {
      throw new AppError(
        "Order does not have a linked alteration/repair request",
        "VALIDATION_ERROR",
        400
      );
    }

    const previousStatus = order.status;
    const newStatus = OrderStatus.quote_rejected;

    // 2. Update service request details
    await tx.orderServiceRequest.update({
      where: { id: order.serviceRequest.id },
      data: {
        quoteRejectedAt: new Date(),
      },
    });

    // 3. Update order status
    const updatedOrder = await tx.order.update({
      where: { id: orderId },
      data: {
        status: newStatus,
      },
    });

    // 4. Create OrderStatusHistory record
    await tx.orderStatusHistory.create({
      data: {
        orderId,
        previousStatus,
        newStatus,
        changedBy: changedByUserId,
        changeReason: reason || "Alteration quote rejected",
      },
    });

    // 5. Create ActivityLog record
    await tx.activityLog.create({
      data: {
        actorUserId: changedByUserId,
        action: `REJECT_ALTERATION_QUOTE`,
        entityType: "Order",
        entityId: orderId,
        metadataJson: {
          orderNumber: order.orderNumber,
          reason,
        },
      },
    });

    return updatedOrder;
  });
}

export async function updateCustomDesignQuoteAdmin(
  orderId: string,
  quoteAmount: number,
  notes: string | null,
  changedByUserId: string
) {
  return prisma.$transaction(async (tx) => {
    // 1. Fetch current order & its customDesignRequest
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: { customDesignRequest: true },
    });

    if (!order) {
      throw new AppError("Order not found", "NOT_FOUND", 404);
    }

    if (!order.customDesignRequest) {
      throw new AppError(
        "Order does not have a linked custom design request",
        "VALIDATION_ERROR",
        400
      );
    }

    const previousStatus = order.status;
    const newStatus = OrderStatus.quote_shared;

    // 2. Update custom design request details
    await tx.customDesignRequest.update({
      where: { id: order.customDesignRequest.id },
      data: {
        clientQuoteAmount: new Prisma.Decimal(quoteAmount),
        clientQuoteNotes: notes,
        quoteSharedAt: new Date(),
      },
    });

    // 3. Update order status to quote_shared, and update order totalAmount / subtotalAmount to quoteAmount
    const updatedOrder = await tx.order.update({
      where: { id: orderId },
      data: {
        status: newStatus,
        subtotalAmount: new Prisma.Decimal(quoteAmount),
        totalAmount: new Prisma.Decimal(quoteAmount),
      },
    });

    // 4. Create OrderStatusHistory record
    await tx.orderStatusHistory.create({
      data: {
        orderId,
        previousStatus,
        newStatus,
        changedBy: changedByUserId,
        changeReason: `Custom design quote shared: INR ${quoteAmount}`,
      },
    });

    // 5. Create ActivityLog record
    await tx.activityLog.create({
      data: {
        actorUserId: changedByUserId,
        action: `SHARE_CUSTOM_DESIGN_QUOTE`,
        entityType: "Order",
        entityId: orderId,
        metadataJson: {
          orderNumber: order.orderNumber,
          quoteAmount,
          notes,
        },
      },
    });

    return updatedOrder;
  });
}

export async function rejectCustomDesignQuoteAdmin(
  orderId: string,
  reason: string,
  changedByUserId: string
) {
  return prisma.$transaction(async (tx) => {
    // 1. Fetch current order & its customDesignRequest
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: { customDesignRequest: true },
    });

    if (!order) {
      throw new AppError("Order not found", "NOT_FOUND", 404);
    }

    if (!order.customDesignRequest) {
      throw new AppError(
        "Order does not have a linked custom design request",
        "VALIDATION_ERROR",
        400
      );
    }

    const previousStatus = order.status;
    const newStatus = OrderStatus.quote_rejected;

    // 2. Update custom design request details
    await tx.customDesignRequest.update({
      where: { id: order.customDesignRequest.id },
      data: {
        quoteRejectedAt: new Date(),
      },
    });

    // 3. Update order status
    const updatedOrder = await tx.order.update({
      where: { id: orderId },
      data: {
        status: newStatus,
      },
    });

    // 4. Create OrderStatusHistory record
    await tx.orderStatusHistory.create({
      data: {
        orderId,
        previousStatus,
        newStatus,
        changedBy: changedByUserId,
        changeReason: reason || "Custom design quote rejected",
      },
    });

    // 5. Create ActivityLog record
    await tx.activityLog.create({
      data: {
        actorUserId: changedByUserId,
        action: `REJECT_CUSTOM_DESIGN_QUOTE`,
        entityType: "Order",
        entityId: orderId,
        metadataJson: {
          orderNumber: order.orderNumber,
          reason,
        },
      },
    });

    return updatedOrder;
  });
}

export async function getAdminProducts() {
  const products = await prisma.product.findMany({
    where: { deletedAt: null },
    orderBy: { sortOrder: "asc" },
    include: {
      category: {
        select: {
          id: true,
          name: true,
        },
      },
      template: {
        select: {
          id: true,
          name: true,
        },
      },
      images: {
        orderBy: { sortOrder: "asc" },
      },
      _count: {
        select: { variants: true },
      },
    },
  });

  return products.map((p) => ({
    ...p,
    basePrice: toNum(p.basePrice),
    minPrice: toNum(p.minPrice),
    maxPrice: toNum(p.maxPrice),
    budgetMin: toNum(p.budgetMin),
    budgetMax: toNum(p.budgetMax),
    variantCount: p._count.variants,
  }));
}

export async function getAdminMeasurementTemplates() {
  return prisma.measurementTemplate.findMany({
    where: { deletedAt: null },
    orderBy: { createdAt: "desc" },
    include: {
      category: {
        select: {
          id: true,
          name: true,
        },
      },
      fields: {
        orderBy: { sortOrder: "asc" },
      },
    },
  });
}

export async function getAdminActivityLogs() {
  return prisma.activityLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      actorUser: {
        select: {
          fullName: true,
          email: true,
        },
      },
    },
  });
}

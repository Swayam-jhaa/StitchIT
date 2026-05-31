import { withAuth } from "@/server/middleware";
import { successResponse, errorResponse } from "@/lib/utils/api";
import { handleError } from "@/lib/utils/error";
import { prisma } from "@/server/db";
import { verifyPaymentSignature } from "@/server/razorpay";
import { PaymentMethod, PaymentStatus, OrderStatus, OrderType } from "@/generated/prisma";
import { z } from "zod";
import { AppError } from "@/lib/utils/error";

const verifyPaymentSchema = z.object({
  orderId: z.string().uuid(),
  razorpayOrderId: z.string(),
  razorpayPaymentId: z.string(),
  razorpaySignature: z.string(),
});

export const POST = withAuth(async (request, auth) => {
  try {
    const body = await request.json();
    const parsed = verifyPaymentSchema.parse(body);

    // 1. Verify Razorpay Payment Signature
    const isValid = verifyPaymentSignature(
      parsed.razorpayOrderId,
      parsed.razorpayPaymentId,
      parsed.razorpaySignature
    );

    if (!isValid) {
      throw new AppError("Invalid payment signature", "VALIDATION_ERROR", 400);
    }

    // 2. Perform payment completion in a single database transaction
    const result = await prisma.$transaction(async (tx) => {
      // Check if payment was already recorded (idempotency check)
      const existingPayment = await tx.payment.findFirst({
        where: {
          provider: "razorpay",
          providerReference: parsed.razorpayPaymentId,
        },
      });

      if (existingPayment) {
        // Fetch order to return its current status
        const order = await tx.order.findUnique({
          where: { id: parsed.orderId },
        });
        return {
          orderId: parsed.orderId,
          paymentId: existingPayment.id,
          paymentStatus: existingPayment.status,
          orderStatus: order?.status || OrderStatus.placed,
        };
      }

      // Fetch order and ensure it belongs to the authenticated user
      const order = await tx.order.findFirst({
        where: {
          id: parsed.orderId,
          userId: auth.user.id,
        },
        include: {
          serviceRequest: true,
          customDesignRequest: true,
        },
      });

      if (!order) {
        throw new AppError("Order not found or not owned by user", "NOT_FOUND", 404);
      }

      const totalAmount = Number(order.totalAmount);

      // Create Payment record
      const payment = await tx.payment.create({
        data: {
          orderId: order.id,
          method: PaymentMethod.razorpay,
          provider: "razorpay",
          providerReference: parsed.razorpayPaymentId,
          amount: totalAmount,
          currency: "INR",
          status: PaymentStatus.paid,
          paidAt: new Date(),
          rawResponseJson: {
            razorpayOrderId: parsed.razorpayOrderId,
            razorpayPaymentId: parsed.razorpayPaymentId,
            razorpaySignature: parsed.razorpaySignature,
          },
        },
      });

      const isQuoteRequired =
        order.orderType === OrderType.alteration ||
        order.orderType === OrderType.repair ||
        order.orderType === OrderType.custom_design;
      const shouldApproveQuote =
        isQuoteRequired && order.status === OrderStatus.quote_shared;

      // Update Order payment status and optionally transition status
      const updatedOrder = await tx.order.update({
        where: { id: order.id },
        data: {
          paymentStatus: PaymentStatus.paid,
          ...(shouldApproveQuote ? { status: OrderStatus.quote_approved } : {}),
        },
      });

      // Update OrderServiceRequest or CustomDesignRequest if needed
      if (shouldApproveQuote) {
        if (order.customDesignRequest) {
          await tx.customDesignRequest.update({
            where: { id: order.customDesignRequest.id },
            data: {
              quoteApprovedAt: new Date(),
            },
          });
        } else if (order.serviceRequest) {
          await tx.orderServiceRequest.update({
            where: { id: order.serviceRequest.id },
            data: {
              clientAccepted: true,
              quoteApprovedAt: new Date(),
            },
          });
        }

        // Log Order Status History
        await tx.orderStatusHistory.create({
          data: {
            orderId: order.id,
            previousStatus: OrderStatus.quote_shared,
            newStatus: OrderStatus.quote_approved,
            changedBy: auth.user.id,
          },
        });
      }

      // Log Activity
      await tx.activityLog.create({
        data: {
          actorUserId: auth.user.id,
          action: "payment_verified",
          entityType: "order",
          entityId: order.id,
          metadataJson: {
            razorpayOrderId: parsed.razorpayOrderId,
            razorpayPaymentId: parsed.razorpayPaymentId,
          },
        },
      });

      return {
        orderId: order.id,
        paymentId: payment.id,
        paymentStatus: payment.status,
        orderStatus: updatedOrder.status,
      };
    });

    return successResponse(result);
  } catch (error) {
    const err = handleError(error);
    return errorResponse(err.message, err.code, err.status, err.details);
  }
});

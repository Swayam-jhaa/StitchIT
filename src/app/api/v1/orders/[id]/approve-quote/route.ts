import { withAuth } from "@/server/middleware";
import { successResponse, errorResponse } from "@/lib/utils/api";
import { handleError } from "@/lib/utils/error";
import { prisma } from "@/server/db";
import { createRazorpayOrder } from "@/server/razorpay";
import { PaymentMethod, OrderStatus, PaymentStatus } from "@/generated/prisma";
import { z } from "zod";
import { AppError } from "@/lib/utils/error";

const approveQuoteSchema = z.object({
  paymentMethod: z.enum(["cod", "razorpay"]),
});

export const POST = withAuth(async (request, auth, routeContext) => {
  try {
    const { id } = await routeContext.params;
    const body = await request.json();
    const parsed = approveQuoteSchema.parse(body);

    // Fetch the order and verify ownership + status
    const order = await prisma.order.findFirst({
      where: {
        id,
        userId: auth.user.id,
      },
      include: {
        serviceRequest: true,
        customDesignRequest: true,
      },
    });

    if (!order) {
      throw new AppError("Order not found", "NOT_FOUND", 404);
    }

    if (!order.serviceRequest && !order.customDesignRequest) {
      throw new AppError("Order is not a quote-based request", "VALIDATION_ERROR", 400);
    }

    if (order.status !== OrderStatus.quote_shared) {
      throw new AppError(
        `Order is in ${order.status} state. Quote can only be approved when in quote_shared status.`,
        "VALIDATION_ERROR",
        400
      );
    }

    const totalAmount = Number(order.totalAmount);

    if (parsed.paymentMethod === "cod") {
      const updatedOrder = await prisma.$transaction(async (tx) => {
        // Update service request or custom design request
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

        // Update order status & method
        const orderUpdated = await tx.order.update({
          where: { id },
          data: {
            status: OrderStatus.quote_approved,
            paymentMethod: PaymentMethod.cod,
            paymentStatus: PaymentStatus.pending,
          },
        });

        // Add to history
        await tx.orderStatusHistory.create({
          data: {
            orderId: id,
            previousStatus: OrderStatus.quote_shared,
            newStatus: OrderStatus.quote_approved,
            changedBy: auth.user.id,
          },
        });

        return orderUpdated;
      });

      return successResponse({
        orderId: updatedOrder.id,
        orderNumber: updatedOrder.orderNumber,
        status: updatedOrder.status,
        paymentMethod: updatedOrder.paymentMethod,
        paymentStatus: updatedOrder.paymentStatus,
      });
    } else {
      // paymentMethod === "razorpay"
      await prisma.$transaction(async (tx) => {
        // Just update payment method on order. Don't approve status until payment is verified.
        return tx.order.update({
          where: { id },
          data: {
            paymentMethod: PaymentMethod.razorpay,
          },
        });
      });

      // Create Razorpay order
      const rzpOrder = await createRazorpayOrder(
        order.id,
        totalAmount,
        "INR",
        order.orderNumber
      );

      return successResponse({
        orderId: order.id,
        orderNumber: order.orderNumber,
        status: order.status,
        paymentMethod: PaymentMethod.razorpay,
        razorpayOrderId: rzpOrder.razorpayOrderId,
        amount: rzpOrder.amount,
        currency: rzpOrder.currency,
        keyId: rzpOrder.keyId,
        customerDetails: {
          name: auth.user.fullName,
          phone: auth.user.phone || "",
          email: auth.user.email || "",
        },
      });
    }
  } catch (error) {
    const err = handleError(error);
    return errorResponse(err.message, err.code, err.status, err.details);
  }
});

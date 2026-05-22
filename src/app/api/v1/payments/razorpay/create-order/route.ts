import { withAuth } from "@/server/middleware";
import { successResponse, errorResponse } from "@/lib/utils/api";
import { handleError } from "@/lib/utils/error";
import { prisma } from "@/server/db";
import { createRazorpayOrder } from "@/server/razorpay";
import { PaymentMethod, PaymentStatus } from "@/generated/prisma";
import { z } from "zod";
import { AppError } from "@/lib/utils/error";

const createOrderSchema = z.object({
  orderId: z.string().uuid(),
});

export const POST = withAuth(async (request, auth) => {
  try {
    const body = await request.json();
    const parsed = createOrderSchema.parse(body);

    const order = await prisma.order.findFirst({
      where: {
        id: parsed.orderId,
        userId: auth.user.id,
      },
    });

    if (!order) {
      throw new AppError("Order not found", "NOT_FOUND", 404);
    }

    if (order.paymentStatus === PaymentStatus.paid) {
      throw new AppError("Order is already paid", "VALIDATION_ERROR", 400);
    }

    if (order.paymentMethod !== PaymentMethod.razorpay) {
      throw new AppError(
        "Order payment method is not Razorpay",
        "VALIDATION_ERROR",
        400
      );
    }

    const totalAmount = Number(order.totalAmount);
    if (totalAmount <= 0) {
      throw new AppError(
        "Order total amount must be greater than zero to pay",
        "VALIDATION_ERROR",
        400
      );
    }

    const rzpOrder = await createRazorpayOrder(
      order.id,
      totalAmount,
      "INR",
      order.orderNumber
    );

    return successResponse({
      orderId: order.id,
      orderNumber: order.orderNumber,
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
  } catch (error) {
    const err = handleError(error);
    return errorResponse(err.message, err.code, err.status, err.details);
  }
});

import { withAuth } from "@/server/middleware";
import { successResponse, errorResponse } from "@/lib/utils/api";
import { handleError } from "@/lib/utils/error";
import { createReadyMadeOrderSchema } from "@/lib/validations/api";
import { createReadyMadeOrder } from "@/server/order.queries";
import { createRazorpayOrder } from "@/server/razorpay";

export const POST = withAuth(async (request, auth) => {
  try {
    const body = await request.json();
    const parsed = createReadyMadeOrderSchema.parse(body);

    const order = await createReadyMadeOrder(
      auth.user.id,
      parsed,
      auth.user.fullName,
      auth.user.phone
    );

    // If Razorpay payment, create order in Razorpay
    if (order.paymentMethod === "razorpay") {
      const rzpOrder = await createRazorpayOrder(
        order.id,
        order.totalAmount,
        "INR",
        order.orderNumber
      );
      return successResponse(
        {
          ...order,
          razorpayOrderId: rzpOrder.razorpayOrderId,
          amount: rzpOrder.amount,
          currency: rzpOrder.currency,
          keyId: rzpOrder.keyId,
          customerDetails: {
            name: auth.user.fullName,
            phone: auth.user.phone || "",
            email: auth.user.email || "",
          },
        },
        201
      );
    }

    // COD — return order directly
    return successResponse(order, 201);
  } catch (error) {
    const err = handleError(error);
    return errorResponse(err.message, err.code, err.status, err.details);
  }
});

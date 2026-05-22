import { withAuth } from "@/server/middleware";
import { successResponse, errorResponse } from "@/lib/utils/api";
import { handleError } from "@/lib/utils/error";
import { createReadyMadeOrderSchema } from "@/lib/validations/api";
import { createReadyMadeOrder } from "@/server/order.queries";
import { createCheckoutSession } from "@/server/stripe";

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

    // If Stripe payment, create checkout session
    if (order.paymentMethod === "stripe") {
      const sessionUrl = await createCheckoutSession(
        order.id,
        order.orderNumber,
        order.totalAmount,
        "INR"
      );
      return successResponse(
        { ...order, stripeSessionUrl: sessionUrl },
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

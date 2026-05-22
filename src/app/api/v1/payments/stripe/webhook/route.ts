import { NextRequest } from "next/server";
import { successResponse, errorResponse } from "@/lib/utils/api";
import { handleError } from "@/lib/utils/error";
import { verifyWebhookSignature } from "@/server/stripe";
import { prisma } from "@/server/db";
import { PaymentStatus, PaymentMethod } from "@/generated/prisma";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = await request.text();
    const signature = request.headers.get("stripe-signature");

    if (!signature) {
      return errorResponse("Missing stripe-signature header", "BAD_REQUEST", 400);
    }

    const event = verifyWebhookSignature(body, signature);

    // Only handle checkout.session.completed
    if (event.type !== "checkout.session.completed") {
      return successResponse({ received: true });
    }

    // Check for duplicate event
    const existing = await prisma.stripeWebhookEvent.findUnique({
      where: { stripeEventId: event.id },
    });
    if (existing) {
      return successResponse({ received: true, duplicate: true });
    }

    const session = event.data.object as {
      id: string;
      metadata?: { orderId?: string; orderNumber?: string };
      amount_total?: number;
    };

    const orderId = session.metadata?.orderId;
    if (!orderId) {
      return errorResponse("Missing orderId in session metadata", "BAD_REQUEST", 400);
    }

    // Process payment in a transaction
    await prisma.$transaction(async (tx) => {
      // Create payment record
      await tx.payment.create({
        data: {
          orderId,
          method: PaymentMethod.stripe,
          provider: "stripe",
          providerReference: session.id,
          amount: (session.amount_total || 0) / 100,
          currency: "INR",
          status: PaymentStatus.paid,
          paidAt: new Date(),
          rawResponseJson: event.data.object as object,
        },
      });

      // Update order payment status
      await tx.order.update({
        where: { id: orderId },
        data: { paymentStatus: PaymentStatus.paid },
      });

      // Record webhook event
      await tx.stripeWebhookEvent.create({
        data: {
          stripeEventId: event.id,
          eventType: event.type,
          relatedOrderId: orderId,
          payloadJson: event as object,
          processingStatus: "processed",
          processedAt: new Date(),
        },
      });
    });

    return successResponse({ received: true, processed: true });
  } catch (error) {
    const err = handleError(error);
    return errorResponse(err.message, err.code, err.status, err.details);
  }
}

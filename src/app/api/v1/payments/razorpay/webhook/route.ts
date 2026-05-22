import { NextRequest } from "next/server";
import { successResponse, errorResponse } from "@/lib/utils/api";
import { handleError } from "@/lib/utils/error";
import { verifyWebhookSignature } from "@/server/razorpay";
import { prisma } from "@/server/db";
import { PaymentMethod, PaymentStatus, OrderStatus, OrderType } from "@/generated/prisma";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const bodyText = await request.text();
  const signature = request.headers.get("x-razorpay-signature");
  const eventId =
    request.headers.get("x-razorpay-event-id") ||
    `evt_fallback_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

  try {
    // 1. Verify Webhook Signature (bypass if webhook secret is placeholder or not set)
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
    const shouldVerify = secret && secret !== "whsec_placeholder";

    if (shouldVerify) {
      if (!signature) {
        return errorResponse("Missing x-razorpay-signature header", "BAD_REQUEST", 400);
      }
      const isValid = verifyWebhookSignature(bodyText, signature);
      if (!isValid) {
        return errorResponse("Invalid webhook signature", "UNAUTHORIZED", 400);
      }
    } else {
      console.log(
        "Razorpay Webhook: Signature verification skipped because webhook secret is placeholder or empty."
      );
    }

    // Parse the payload JSON
    const payload = JSON.parse(bodyText);
    const eventType = payload.event;

    // Check for duplicate webhook events (idempotency check)
    const existingEvent = await prisma.razorpayWebhookEvent.findUnique({
      where: { razorpayEventId: eventId },
    });

    if (existingEvent) {
      return successResponse({ received: true, duplicate: true });
    }

    // Only process order.paid events
    if (eventType !== "order.paid") {
      // Record other webhook events as skipped/processed
      await prisma.razorpayWebhookEvent.create({
        data: {
          razorpayEventId: eventId,
          eventType,
          payloadJson: payload as any,
          processingStatus: "skipped",
          processedAt: new Date(),
        },
      });
      return successResponse({ received: true, processed: false, reason: "event type skipped" });
    }

    // Extract Order and Payment entities from the payload
    const rzpOrderEntity = payload.payload?.order?.entity;
    const rzpPaymentEntity = payload.payload?.payment?.entity;

    if (!rzpOrderEntity || !rzpPaymentEntity) {
      return errorResponse("Missing order or payment entity in payload", "BAD_REQUEST", 400);
    }

    const razorpayOrderId = rzpOrderEntity.id;
    const razorpayPaymentId = rzpPaymentEntity.id;
    const amountInPaise = rzpPaymentEntity.amount || rzpOrderEntity.amount || 0;
    const amount = amountInPaise / 100;

    // Retrieve the order ID from notes or fallback to receipt (orderNumber)
    const orderIdFromNotes = rzpOrderEntity.notes?.orderId || rzpPaymentEntity.notes?.orderId;
    const orderNumberFromNotes = rzpOrderEntity.notes?.orderNumber || rzpPaymentEntity.notes?.orderNumber;
    const orderNumberFromReceipt = rzpOrderEntity.receipt;

    // Find the order in our database
    const order = await prisma.order.findFirst({
      where: {
        OR: [
          ...(orderIdFromNotes ? [{ id: orderIdFromNotes }] : []),
          ...(orderNumberFromNotes ? [{ orderNumber: orderNumberFromNotes }] : []),
          ...(orderNumberFromReceipt ? [{ orderNumber: orderNumberFromReceipt }] : []),
          { orderNumber: razorpayOrderId }, // final safety fallback
        ],
      },
      include: {
        serviceRequest: true,
      },
    });

    if (!order) {
      // Log event as failed due to missing order reference
      await prisma.razorpayWebhookEvent.create({
        data: {
          razorpayEventId: eventId,
          eventType,
          payloadJson: payload as any,
          processingStatus: "failed",
          errorMessage: "Associated Order not found in database",
        },
      });
      return errorResponse("Associated order not found", "NOT_FOUND", 404);
    }

    // If order is already paid, we register the event as processed and finish
    if (order.paymentStatus === PaymentStatus.paid) {
      await prisma.razorpayWebhookEvent.create({
        data: {
          razorpayEventId: eventId,
          eventType,
          relatedOrderId: order.id,
          payloadJson: payload as any,
          processingStatus: "processed",
          processedAt: new Date(),
        },
      });
      return successResponse({ received: true, processed: true, note: "order already paid" });
    }

    // Process payment updates inside a database transaction
    await prisma.$transaction(async (tx) => {
      // Create Payment record
      const payment = await tx.payment.create({
        data: {
          orderId: order.id,
          method: PaymentMethod.razorpay,
          provider: "razorpay",
          providerReference: razorpayPaymentId,
          amount: amount > 0 ? amount : Number(order.totalAmount),
          currency: "INR",
          status: PaymentStatus.paid,
          paidAt: new Date(),
          rawResponseJson: payload as any,
        },
      });

      const isServiceRequest =
        order.orderType === OrderType.alteration || order.orderType === OrderType.repair;
      const shouldApproveQuote =
        isServiceRequest && order.status === OrderStatus.quote_shared;

      // Update order status
      await tx.order.update({
        where: { id: order.id },
        data: {
          paymentStatus: PaymentStatus.paid,
          ...(shouldApproveQuote ? { status: OrderStatus.quote_approved } : {}),
        },
      });

      // Update Service Request if needed
      if (shouldApproveQuote && order.serviceRequest) {
        await tx.orderServiceRequest.update({
          where: { id: order.serviceRequest.id },
          data: {
            clientAccepted: true,
            quoteApprovedAt: new Date(),
          },
        });

        // Add history log
        await tx.orderStatusHistory.create({
          data: {
            orderId: order.id,
            previousStatus: OrderStatus.quote_shared,
            newStatus: OrderStatus.quote_approved,
            changedBy: order.userId, // Customer accepted
          },
        });
      }

      // Log event
      await tx.razorpayWebhookEvent.create({
        data: {
          razorpayEventId: eventId,
          eventType,
          relatedOrderId: order.id,
          relatedPaymentId: payment.id,
          payloadJson: payload as any,
          processingStatus: "processed",
          processedAt: new Date(),
        },
      });

      // Log activity
      await tx.activityLog.create({
        data: {
          actorUserId: order.userId,
          action: "payment_webhook_processed",
          entityType: "order",
          entityId: order.id,
          metadataJson: {
            razorpayOrderId,
            razorpayPaymentId,
            razorpayEventId: eventId,
          },
        },
      });
    });

    return successResponse({ received: true, processed: true });
  } catch (error) {
    const err = handleError(error);

    // Try to log the failure in DB for debugging webhooks
    try {
      await prisma.razorpayWebhookEvent.create({
        data: {
          razorpayEventId: eventId,
          eventType: "order.paid",
          payloadJson: JSON.parse(bodyText) as any,
          processingStatus: "failed",
          errorMessage: err.message,
        },
      });
    } catch (_) {}

    return errorResponse(err.message, err.code, err.status, err.details);
  }
}

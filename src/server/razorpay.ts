import "server-only";
import Razorpay from "razorpay";
import crypto from "crypto";

export const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID || "rzp_test_placeholder",
  key_secret: process.env.RAZORPAY_KEY_SECRET || "key_secret_placeholder",
});

/**
 * Create a Razorpay Order.
 */
export async function createRazorpayOrder(
  orderId: string,
  amount: number,
  currency: string = "INR",
  orderNumber: string
) {
  // Razorpay expects amount in paise (integers)
  const amountInPaise = Math.round(amount * 100);

  const response = await razorpay.orders.create({
    amount: amountInPaise,
    currency: currency,
    receipt: orderNumber, // Using our human-readable order number
    notes: {
      orderId: orderId,
      orderNumber: orderNumber,
    },
  });

  return {
    razorpayOrderId: response.id,
    amount: response.amount,
    currency: response.currency,
    keyId: process.env.RAZORPAY_KEY_ID,
  };
}

/**
 * Verify Razorpay payment signature.
 */
export function verifyPaymentSignature(
  razorpayOrderId: string,
  razorpayPaymentId: string,
  razorpaySignature: string
): boolean {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) {
    throw new Error("RAZORPAY_KEY_SECRET is not configured");
  }

  const generatedSignature = crypto
    .createHmac("sha256", secret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest("hex");

  return generatedSignature === razorpaySignature;
}

/**
 * Verify Razorpay Webhook signature.
 */
export function verifyWebhookSignature(
  bodyText: string,
  signature: string
): boolean {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) {
    throw new Error("RAZORPAY_WEBHOOK_SECRET is not configured");
  }

  const generatedSignature = crypto
    .createHmac("sha256", secret)
    .update(bodyText)
    .digest("hex");

  return generatedSignature === signature;
}

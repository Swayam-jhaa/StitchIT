import "server-only";
import Stripe from "stripe";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "sk_test_placeholder", {
  apiVersion: "2026-04-22.dahlia",
});

/**
 * Create a Stripe Checkout Session for an order.
 */
export async function createCheckoutSession(
  orderId: string,
  orderNumber: string,
  amount: number,
  currency: string
) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    payment_method_types: ["card"],
    line_items: [
      {
        price_data: {
          currency: currency.toLowerCase(),
          product_data: {
            name: `StitchIT Order ${orderNumber}`,
            description: `Order ${orderNumber} — Premium Tailoring`,
          },
          unit_amount: Math.round(amount * 100), // Stripe expects paise/cents
        },
        quantity: 1,
      },
    ],
    metadata: { orderId, orderNumber },
    success_url: `${appUrl}/checkout/success?orderId=${orderId}&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${appUrl}/checkout?cancelled=true`,
  });

  return session.url;
}

/**
 * Verify Stripe webhook signature.
 */
export function verifyWebhookSignature(body: string, signature: string) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET || "";
  return stripe.webhooks.constructEvent(body, signature, secret);
}

export { stripe };

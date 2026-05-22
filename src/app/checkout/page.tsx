import type { Metadata } from "next";
import { CheckoutClient } from "./CheckoutClient";

export const metadata: Metadata = {
  title: "Checkout — StitchIT",
  description: "Complete your order and choose your payment method.",
};

export default function CheckoutPage() {
  return <CheckoutClient />;
}

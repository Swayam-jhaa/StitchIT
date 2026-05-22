import type { Metadata } from "next";
import { OrderSuccessClient } from "./OrderSuccessClient";

export const metadata: Metadata = {
  title: "Order Confirmed — StitchIT",
  description: "Your order has been placed successfully!",
};

export default function SuccessPage() {
  return <OrderSuccessClient />;
}

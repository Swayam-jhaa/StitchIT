import type { Metadata } from "next";
import { OrderDetailClient } from "./OrderDetailClient";

export const metadata: Metadata = {
  title: "Order Detail — StitchIT",
  description: "View your order details and tracking information.",
};

export default function OrderDetailPage() {
  return <OrderDetailClient />;
}

import type { Metadata } from "next";
import { OrdersClient } from "./OrdersClient";

export const metadata: Metadata = {
  title: "My Orders — StitchIT",
  description: "Track and manage your StitchIT orders.",
};

export default function OrdersPage() {
  return <OrdersClient />;
}

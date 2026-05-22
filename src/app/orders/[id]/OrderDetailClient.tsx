"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/components/providers/AuthProvider";
import { SiteShell } from "@/components/layout/SiteShell";
import { toast } from "sonner";

interface MeasurementValue {
  fieldKey: string;
  fieldLabel: string;
  valueNumber: number | null;
  valueText: string | null;
  unit: string | null;
}

interface OrderItemDetail {
  id: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  selectedColorSnapshot: string | null;
  product: { name: string; slug: string };
  variant: { name: string; colorName: string | null; colorHex: string | null } | null;
  measurementValues: MeasurementValue[];
}

interface StatusHistoryEntry {
  id: string;
  previousStatus: string | null;
  newStatus: string;
  changeReason: string | null;
  createdAt: string;
}

interface PaymentEntry {
  id: string;
  method: string;
  provider: string;
  amount: number;
  status: string;
  paidAt: string | null;
}

interface OrderDetail {
  id: string;
  orderNumber: string;
  orderType: string;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  totalAmount: number;
  subtotalAmount: number;
  currency: string;
  customerNameSnapshot: string;
  customerPhoneSnapshot: string;
  customerAddressSnapshot: {
    label: string;
    recipientName: string;
    line1: string;
    line2?: string;
    city: string;
    state: string;
    pincode: string;
  } | null;
  createdAt: string;
  items: OrderItemDetail[];
  statusHistory: StatusHistoryEntry[];
  payments: PaymentEntry[];
}

const statusLabels: Record<string, string> = {
  placed: "Placed",
  confirmed: "Confirmed",
  in_progress: "In Progress",
  stitching: "Stitching",
  quality_check: "Quality Check",
  out_for_delivery: "Out for Delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export function OrderDetailClient() {
  const params = useParams();
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push("/login");
      return;
    }
    if (isAuthenticated && params.id) {
      fetchOrder();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, authLoading, params.id]);

  async function fetchOrder() {
    setLoading(true);
    try {
      const res = await fetch(`/api/v1/orders/${params.id}`, {
        credentials: "include",
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success) setOrder(data.data);
      } else {
        toast.error("Order not found");
        router.push("/orders");
      }
    } catch {
      toast.error("Failed to load order");
    } finally {
      setLoading(false);
    }
  }

  if (authLoading || loading) {
    return (
      <SiteShell>
        <div className="px-8 md:px-16 py-20 max-w-[1000px] mx-auto animate-pulse">
          <div className="h-8 w-48 bg-stitch-cream rounded mb-4" />
          <div className="h-64 bg-stitch-cream rounded-[20px]" />
        </div>
      </SiteShell>
    );
  }

  if (!order) return null;

  return (
    <SiteShell>
      <div className="px-6 md:px-16 pt-12 pb-20 max-w-[1000px] mx-auto">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-sm text-stitch-muted mb-8">
          <Link href="/orders" className="hover:text-stitch-ink transition-colors">
            My Orders
          </Link>
          <span>/</span>
          <span className="text-stitch-ink font-medium">
            {order.orderNumber}
          </span>
        </div>

        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between gap-4 mb-10">
          <div>
            <h1 className="font-heading text-3xl md:text-4xl font-light tracking-tight mb-1">
              Order {order.orderNumber}
            </h1>
            <p className="text-sm text-stitch-muted">
              Placed on{" "}
              {new Date(order.createdAt).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </p>
          </div>
          <div className="text-right">
            <div className="font-heading text-3xl font-semibold text-stitch-gold-dark">
              ₹{order.totalAmount.toLocaleString("en-IN")}
            </div>
            <div className="text-xs text-stitch-muted mt-1">
              {order.paymentMethod === "cod"
                ? "Cash on Delivery"
                : order.paymentStatus === "paid"
                  ? "✓ Paid Online"
                  : "Payment Pending"}
            </div>
          </div>
        </div>

        {/* Status timeline */}
        <div className="bg-white border border-stitch-border rounded-[20px] p-6 md:p-8 mb-8">
          <h2 className="font-heading text-lg font-medium mb-6">
            Order Timeline
          </h2>
          <div className="space-y-4">
            {order.statusHistory.map((entry, idx) => (
              <div key={entry.id} className="flex gap-4">
                <div className="flex flex-col items-center">
                  <div
                    className={`w-3 h-3 rounded-full ${
                      idx === order.statusHistory.length - 1
                        ? "bg-stitch-gold"
                        : "bg-stitch-border"
                    }`}
                  />
                  {idx < order.statusHistory.length - 1 && (
                    <div className="w-px flex-1 bg-stitch-border mt-1" />
                  )}
                </div>
                <div className="pb-4">
                  <div className="text-sm font-medium">
                    {statusLabels[entry.newStatus] || entry.newStatus}
                  </div>
                  <div className="text-xs text-stitch-muted">
                    {new Date(entry.createdAt).toLocaleString("en-IN", {
                      day: "numeric",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                    {entry.changeReason && ` — ${entry.changeReason}`}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Order items */}
        <div className="bg-white border border-stitch-border rounded-[20px] p-6 md:p-8 mb-8">
          <h2 className="font-heading text-lg font-medium mb-6">
            Items ({order.items.length})
          </h2>
          <div className="space-y-5">
            {order.items.map((item) => (
              <div
                key={item.id}
                className="pb-5 border-b border-stitch-border last:border-0 last:pb-0"
              >
                <div className="flex gap-4">
                  <div className="w-16 h-16 bg-stitch-cream rounded-xl flex items-center justify-center text-2xl shrink-0">
                    👗
                  </div>
                  <div className="flex-1">
                    <div className="flex justify-between items-start">
                      <div>
                        <Link
                          href={`/products/${item.product.slug}`}
                          className="text-sm font-medium hover:text-stitch-gold-dark transition-colors"
                        >
                          {item.product.name}
                        </Link>
                        {item.variant && (
                          <div className="text-xs text-stitch-muted mt-0.5">
                            {item.variant.name}
                            {item.variant.colorName
                              ? ` · ${item.variant.colorName}`
                              : ""}
                          </div>
                        )}
                      </div>
                      <span className="text-sm font-semibold">
                        ₹{item.lineTotal.toLocaleString("en-IN")}
                      </span>
                    </div>
                    <div className="text-xs text-stitch-muted mt-1">
                      ₹{item.unitPrice.toLocaleString("en-IN")} × {item.quantity}
                    </div>

                    {/* Measurements */}
                    {item.measurementValues.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {item.measurementValues.map((v) => (
                          <span
                            key={v.fieldKey}
                            className="inline-flex items-center bg-stitch-cream border border-stitch-border rounded-full px-2.5 py-1 text-[11px] text-stitch-ink2"
                          >
                            {v.fieldLabel}: {v.valueNumber ?? v.valueText}
                            {v.unit ? ` ${v.unit}` : ""}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Delivery address */}
        {order.customerAddressSnapshot && (
          <div className="bg-white border border-stitch-border rounded-[20px] p-6 md:p-8">
            <h2 className="font-heading text-lg font-medium mb-4">
              Delivery Address
            </h2>
            <div className="text-sm text-stitch-ink">
              <p className="font-medium">{order.customerNameSnapshot}</p>
              <p className="text-stitch-muted">{order.customerPhoneSnapshot}</p>
              <p className="text-stitch-muted mt-1">
                {order.customerAddressSnapshot.line1}
                {order.customerAddressSnapshot.line2
                  ? `, ${order.customerAddressSnapshot.line2}`
                  : ""}
              </p>
              <p className="text-stitch-muted">
                {order.customerAddressSnapshot.city},{" "}
                {order.customerAddressSnapshot.state} —{" "}
                {order.customerAddressSnapshot.pincode}
              </p>
            </div>
          </div>
        )}
      </div>
    </SiteShell>
  );
}

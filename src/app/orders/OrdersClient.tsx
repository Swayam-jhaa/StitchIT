"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/components/providers/AuthProvider";
import { SiteShell } from "@/components/layout/SiteShell";
import { toast } from "sonner";
import { animate, stagger } from "animejs";

interface OrderItem {
  id: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  product: { name: string; slug: string };
}

interface Order {
  id: string;
  orderNumber: string;
  orderType: string;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  totalAmount: number;
  currency: string;
  createdAt: string;
  items: OrderItem[];
}

const statusColors: Record<string, string> = {
  placed: "bg-blue-50 text-blue-700 border-blue-200",
  confirmed: "bg-teal-50 text-teal-700 border-teal-200",
  in_progress: "bg-amber-50 text-amber-700 border-amber-200",
  stitching: "bg-purple-50 text-purple-700 border-purple-200",
  quality_check: "bg-indigo-50 text-indigo-700 border-indigo-200",
  out_for_delivery: "bg-sky-50 text-sky-700 border-sky-200",
  delivered: "bg-green-50 text-green-700 border-green-200",
  cancelled: "bg-red-50 text-red-700 border-red-200",
  quote_pending: "bg-orange-50 text-orange-700 border-orange-200",
  quote_shared: "bg-stitch-gold/10 text-stitch-gold-dark border-stitch-gold/30",
  quote_approved: "bg-emerald-50 text-emerald-700 border-emerald-200",
  quote_rejected: "bg-rose-50 text-rose-700 border-rose-200",
};

const statusLabels: Record<string, string> = {
  placed: "Placed",
  confirmed: "Confirmed",
  in_progress: "In Progress",
  stitching: "Stitching",
  quality_check: "Quality Check",
  out_for_delivery: "Out for Delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
  quote_pending: "Quote Pending",
  quote_shared: "Quote Shared (Action Required)",
  quote_approved: "Quote Approved",
  quote_rejected: "Quote Rejected",
};

export function OrdersClient() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("");
  const listRef = useRef<HTMLDivElement>(null);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const url = new URL("/api/v1/me/orders", window.location.origin);
      if (statusFilter) url.searchParams.set("status", statusFilter);
      const res = await fetch(url.toString(), { credentials: "include" });
      if (res.ok) {
        const data = await res.json();
        if (data.success) setOrders(data.data.items);
      }
    } catch {
      toast.error("Failed to load orders");
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push("/login");
      return;
    }
    if (isAuthenticated) fetchOrders();
  }, [isAuthenticated, authLoading, router, fetchOrders]);

  useEffect(() => {
    if (!loading && orders.length > 0 && listRef.current) {
      animate('.order-card', {
        translateY: [20, 0],
        opacity: [0, 1],
        duration: 800,
        delay: stagger(100),
        easing: 'easeOutQuint'
      });
    }
  }, [loading, orders]);

  if (authLoading) {
    return (
      <SiteShell>
        <div className="px-8 md:px-16 py-20 max-w-[1000px] mx-auto animate-pulse">
          <div className="h-8 w-48 bg-stitch-cream rounded mb-4" />
          <div className="space-y-4 mt-12">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-32 bg-stitch-cream rounded-[20px]" />
            ))}
          </div>
        </div>
      </SiteShell>
    );
  }

  return (
    <SiteShell>
      <div className="px-6 md:px-16 pt-12 pb-20 max-w-[1000px] mx-auto">
        {/* Header */}
        <div className="mb-10">
          <div className="text-[11px] font-semibold text-stitch-gold-dark uppercase tracking-[2px] mb-4">
            Order History
          </div>
          <h1 className="font-heading text-4xl md:text-5xl font-light tracking-tight mb-2">
            My Orders
          </h1>
          <p className="text-base text-stitch-muted">
            Track your orders and view their status.
          </p>
        </div>

        {/* Status filter */}
        <div className="flex flex-wrap gap-2 mb-8">
          {[
            { value: "", label: "All" },
            { value: "placed", label: "Placed" },
            { value: "in_progress", label: "In Progress" },
            { value: "delivered", label: "Delivered" },
            { value: "cancelled", label: "Cancelled" },
          ].map((f) => (
            <button
              key={f.value}
              onClick={() => setStatusFilter(f.value)}
              className={`rounded-full px-4 py-2 text-sm font-medium transition-all cursor-pointer ${
                statusFilter === f.value
                  ? "bg-stitch-ink-dark text-white"
                  : "bg-stitch-cream text-stitch-ink2 border border-stitch-border hover:border-stitch-ink-dark"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Orders list */}
        {loading ? (
          <div className="space-y-4 animate-pulse">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-32 bg-stitch-cream rounded-[20px]" />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <div className="text-center py-20 bg-stitch-cream border border-stitch-border rounded-[20px]">
            <div className="text-5xl mb-4">📦</div>
            <h3 className="font-heading text-xl font-medium mb-2">
              No Orders Yet
            </h3>
            <p className="text-sm text-stitch-muted mb-6">
              Start shopping to see your orders here.
            </p>
            <Link
              href="/products"
              className="inline-flex items-center gap-2 rounded-full bg-stitch-ink-dark text-white px-6 py-3 text-sm font-medium"
            >
              Browse Collection
            </Link>
          </div>
        ) : (
          <div className="space-y-4" ref={listRef}>
            {orders.map((order) => (
              <Link
                key={order.id}
                href={`/orders/${order.id}`}
                className="order-card block bg-white border border-stitch-border rounded-[20px] p-6 transition-all hover:-translate-y-0.5 hover:shadow-[0_20px_40px_rgba(0,0,0,0.06)] group opacity-0"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 bg-stitch-cream rounded-xl flex items-center justify-center text-2xl shrink-0">
                      {order.status === "delivered" ? "✅" : "👗"}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-mono text-sm font-bold text-stitch-ink">
                          {order.orderNumber}
                        </span>
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${
                            statusColors[order.status] ||
                            "bg-gray-50 text-gray-700 border-gray-200"
                          }`}
                        >
                          {statusLabels[order.status] || order.status}
                        </span>
                      </div>
                      {order.orderType === "ready_made" ? (
                        <div className="text-sm text-stitch-muted">
                          {order.items.length} item
                          {order.items.length > 1 ? "s" : ""} ·{" "}
                          {order.items
                            .map((i) => i.product.name)
                            .join(", ")
                            .slice(0, 60)}
                        </div>
                      ) : (
                        <div className="text-sm font-medium text-stitch-ink">
                          {order.orderType === "alteration" ? "🧵 Alteration Service" : "🔧 Repair Service"}
                        </div>
                      )}
                      <div className="text-xs text-stitch-muted mt-0.5">
                        {new Date(order.createdAt).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}{" "}
                        · {order.paymentMethod === "cod" ? "Cash on Delivery" : "Paid Online"}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    {order.status === "quote_shared" ? (
                      <div className="bg-stitch-gold text-white text-xs font-semibold px-4 py-2 rounded-full whitespace-nowrap group-hover:bg-stitch-gold-dark transition-colors shadow-sm">
                        View & Pay Quote
                      </div>
                    ) : (
                      <>
                        <span className="font-heading text-xl font-semibold text-stitch-ink">
                          ₹{order.totalAmount.toLocaleString("en-IN")}
                        </span>
                        <span className="text-stitch-muted group-hover:text-stitch-ink transition-colors text-lg">
                          →
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </SiteShell>
  );
}

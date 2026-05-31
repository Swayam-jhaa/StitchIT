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

interface ServiceRequestPhoto {
  id: string;
  mediaAsset: {
    id: string;
    publicUrl: string;
    mimeType: string;
  } | null;
}

interface OrderServiceRequestDetail {
  id: string;
  serviceType: string;
  itemType: string;
  issueType: string;
  description: string;
  clientAccepted: boolean;
  clientQuoteAmount: number | null;
  clientQuoteNotes: string | null;
  quoteSharedAt: string | null;
  quoteApprovedAt: string | null;
  whatsappThreadUrl: string | null;
  photos: ServiceRequestPhoto[];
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
  serviceRequest: OrderServiceRequestDetail | null;
  customDesignRequest: {
    id: string;
    fabricSource: string;
    selectedFabricName: string | null;
    itemType: string;
    description: string;
    clientAccepted: boolean;
    clientQuoteAmount: number | null;
    clientQuoteNotes: string | null;
    quoteSharedAt: string | null;
    quoteApprovedAt: string | null;
    photos: { id: string; mediaAsset: { id: string; publicUrl: string; mimeType: string } | null }[];
    measurementProfile: {
      profileName: string;
      values: { fieldLabel: string; valueNumber: number | null; valueText: string | null; unit: string | null }[];
    } | null;
  } | null;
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
  pickup_scheduled: "Pickup Scheduled",
  under_stitching: "Under Stitching",
  refund_requested: "Refund Requested",
  quote_pending: "Quote Pending",
  quote_shared: "Quote Shared",
  quote_approved: "Quote Approved",
  quote_rejected: "Quote Rejected",
};

const ECOMMERCE_STAGES = [
  { id: "placed", label: "Order Placed" },
  { id: "processing", label: "Processing" },
  { id: "shipped", label: "Shipped" },
  { id: "delivered", label: "Delivered" },
];

function getStageIndex(status: string) {
  if (["placed"].includes(status)) return 0;
  if (["confirmed", "in_progress", "stitching", "quality_check"].includes(status)) return 1;
  if (["out_for_delivery"].includes(status)) return 2;
  if (["delivered"].includes(status)) return 3;
  return -1; // For cancelled or service requests
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window !== "undefined" && (window as any).Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function OrderDetailClient() {
  const params = useParams();
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState<"cod" | "razorpay">("razorpay");
  const [submitting, setSubmitting] = useState(false);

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

  async function handleApproveQuote() {
    if (!order) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/v1/orders/${order.id}/approve-quote`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ paymentMethod }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        if (paymentMethod === "razorpay") {
          const scriptLoaded = await loadRazorpayScript();
          if (!scriptLoaded) {
            toast.error("Failed to load Razorpay SDK. Please check your connection.");
            setSubmitting(false);
            return;
          }

          const options = {
            key: data.data.keyId,
            amount: data.data.amount,
            currency: data.data.currency,
            name: "StitchIT",
            description: `Quote Approval for Order ${data.data.orderNumber}`,
            order_id: data.data.razorpayOrderId,
            handler: async function (response: any) {
              setSubmitting(true);
              try {
                const verifyRes = await fetch("/api/v1/payments/razorpay/verify", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  credentials: "include",
                  body: JSON.stringify({
                    orderId: order.id,
                    razorpayOrderId: response.razorpay_order_id,
                    razorpayPaymentId: response.razorpay_payment_id,
                    razorpaySignature: response.razorpay_signature,
                  }),
                });

                const verifyData = await verifyRes.json();

                if (verifyRes.ok && verifyData.success) {
                  toast.success("Quote approved and payment completed!");
                  fetchOrder();
                } else {
                  toast.error(verifyData.error?.message || "Payment verification failed.");
                }
              } catch {
                toast.error("Error verifying payment signature.");
              } finally {
                setSubmitting(false);
              }
            },
            prefill: {
              name: data.data.customerDetails?.name || "",
              email: data.data.customerDetails?.email || "",
              contact: data.data.customerDetails?.phone || "",
            },
            theme: {
              color: "#D4AF37",
            },
            modal: {
              ondismiss: function () {
                toast.info("Payment cancelled. You can approve and pay later.");
                fetchOrder();
              },
            },
          };

          const rzp = new (window as any).Razorpay(options);
          rzp.open();
        } else {
          toast.success("Quote approved! Payment will be collected on delivery.");
          fetchOrder();
        }
      } else {
        toast.error(data.error?.message || "Failed to approve quote.");
      }
    } catch {
      toast.error("Failed to approve quote.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handlePayOnline() {
    if (!order) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/v1/payments/razorpay/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ orderId: order.id }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        const scriptLoaded = await loadRazorpayScript();
        if (!scriptLoaded) {
          toast.error("Failed to load Razorpay SDK. Please check your connection.");
          setSubmitting(false);
          return;
        }

        const options = {
          key: data.data.keyId,
          amount: data.data.amount,
          currency: data.data.currency,
          name: "StitchIT",
          description: `Payment for Order ${data.data.orderNumber}`,
          order_id: data.data.razorpayOrderId,
          handler: async function (response: any) {
            setSubmitting(true);
            try {
              const verifyRes = await fetch("/api/v1/payments/razorpay/verify", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({
                  orderId: order.id,
                  razorpayOrderId: response.razorpay_order_id,
                  razorpayPaymentId: response.razorpay_payment_id,
                  razorpaySignature: response.razorpay_signature,
                }),
              });

              const verifyData = await verifyRes.json();

              if (verifyRes.ok && verifyData.success) {
                toast.success("Payment successful!");
                fetchOrder();
              } else {
                toast.error(verifyData.error?.message || "Payment verification failed.");
              }
            } catch {
              toast.error("Error verifying signature.");
            } finally {
              setSubmitting(false);
            }
          },
          prefill: {
            name: data.data.customerDetails?.name || "",
            email: data.data.customerDetails?.email || "",
            contact: data.data.customerDetails?.phone || "",
          },
          theme: {
            color: "#D4AF37",
          },
          modal: {
            ondismiss: function () {
              toast.info("Payment cancelled.");
            },
          },
        };

        const rzp = new (window as any).Razorpay(options);
        rzp.open();
      } else {
        toast.error(data.error?.message || "Failed to initialize payment.");
      }
    } catch {
      toast.error("Failed to initialize payment.");
    } finally {
      setSubmitting(false);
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

        {/* Visual Progress Bar for Ready Made Orders */}
        {order.orderType === "ready_made" && order.status !== "cancelled" && (
          <div className="bg-white border border-stitch-border rounded-[20px] p-6 md:p-8 mb-8">
            <div className="relative">
              {/* Background Track */}
              <div className="absolute top-4 left-0 w-full h-1 bg-stitch-cream rounded-full"></div>
              
              {/* Progress Track */}
              <div 
                className="absolute top-4 left-0 h-1 bg-stitch-gold transition-all duration-1000 ease-in-out rounded-full"
                style={{ 
                  width: `${Math.max(0, (getStageIndex(order.status) / (ECOMMERCE_STAGES.length - 1)) * 100)}%` 
                }}
              ></div>

              {/* Stages */}
              <div className="relative flex justify-between">
                {ECOMMERCE_STAGES.map((stage, idx) => {
                  const currentStageIdx = getStageIndex(order.status);
                  const isCompleted = idx <= currentStageIdx;
                  const isCurrent = idx === currentStageIdx;
                  
                  return (
                    <div key={stage.id} className="flex flex-col items-center group">
                      <div 
                        className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-semibold mb-3 z-10 transition-all duration-500 shadow-sm
                          ${isCompleted 
                            ? "bg-stitch-gold text-white" 
                            : "bg-white border-2 border-stitch-cream text-stitch-muted"
                          }
                          ${isCurrent ? "ring-4 ring-stitch-gold/20 scale-110" : ""}
                        `}
                      >
                        {isCompleted ? "✓" : idx + 1}
                      </div>
                      <div 
                        className={`text-xs md:text-sm font-medium transition-colors duration-300
                          ${isCompleted ? "text-stitch-ink" : "text-stitch-muted"}
                          ${isCurrent ? "font-semibold" : ""}
                        `}
                      >
                        {stage.label}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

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

        {/* Quote pending info block */}
        {order.status === "quote_pending" && (order.serviceRequest || order.customDesignRequest) && (
          <div className="bg-stitch-cream/35 border border-stitch-border rounded-[20px] p-6 md:p-8 mb-8">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-full bg-stitch-gold/10 text-stitch-gold-dark flex items-center justify-center shrink-0 text-lg">
                ⏳
              </div>
              <div>
                <h3 className="font-heading text-lg font-medium text-stitch-ink mb-1">
                  Awaiting Quote from Tailor
                </h3>
                <p className="text-sm text-stitch-muted mb-3">
                  Our tailors are currently reviewing your description, sketches, and fabric choices to prepare an accurate cost estimate. We will notify you once the quote is shared.
                </p>
                {(order.serviceRequest?.description || order.customDesignRequest?.description) && (
                  <div className="p-3.5 bg-white border border-stitch-border/80 rounded-xl text-xs text-stitch-muted max-w-xl">
                    <p className="font-medium text-stitch-ink mb-1">Your Request Notes:</p>
                    <p className="leading-relaxed">&ldquo;{order.serviceRequest?.description || order.customDesignRequest?.description}&rdquo;</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Quote shared card */}
        {order.status === "quote_shared" && (order.serviceRequest || order.customDesignRequest) && (
          <div className="bg-gradient-to-br from-white to-stitch-cream/10 border-2 border-stitch-gold/30 rounded-[20px] p-6 md:p-8 mb-8 shadow-sm">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex-1">
                <div className="inline-flex items-center gap-1.5 bg-stitch-gold/10 text-stitch-gold-dark text-xs font-semibold px-3 py-1 rounded-full mb-3">
                  ✨ Quote Shared
                </div>
                <h2 className="font-heading text-xl font-medium text-stitch-ink mb-2">
                  Tailor Quote Details
                </h2>
                <div className="space-y-1.5 text-sm text-stitch-muted mb-4">
                  <p>
                    <strong>Estimated Cost:</strong>{" "}
                    <span className="text-stitch-ink font-semibold text-base">
                      ₹{(order.serviceRequest?.clientQuoteAmount || order.customDesignRequest?.clientQuoteAmount)?.toLocaleString("en-IN")}
                    </span>
                  </p>
                  {(order.serviceRequest?.clientQuoteNotes || order.customDesignRequest?.clientQuoteNotes) && (
                    <p className="italic">
                      &ldquo;{order.serviceRequest?.clientQuoteNotes || order.customDesignRequest?.clientQuoteNotes}&rdquo;
                    </p>
                  )}
                </div>

                {/* Payment Selection */}
                <div className="space-y-3 mb-6">
                  <p className="text-xs font-medium text-stitch-muted uppercase tracking-wider">
                    Select Payment Method
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label
                      className={`flex items-center gap-3 border rounded-xl p-3 cursor-pointer transition-all ${
                        paymentMethod === "razorpay"
                          ? "border-stitch-gold bg-stitch-gold/5"
                          : "border-stitch-border bg-white hover:bg-stitch-cream/5"
                      }`}
                    >
                      <input
                        type="radio"
                        name="quotePaymentMethod"
                        value="razorpay"
                        checked={paymentMethod === "razorpay"}
                        onChange={() => setPaymentMethod("razorpay")}
                        className="accent-stitch-gold"
                      />
                      <div>
                        <div className="text-sm font-medium text-stitch-ink">
                          💳 Pay Online
                        </div>
                        <div className="text-xs text-stitch-muted">
                          Razorpay (UPI, Cards, NetBanking)
                        </div>
                      </div>
                    </label>
                    <label
                      className={`flex items-center gap-3 border rounded-xl p-3 cursor-pointer transition-all ${
                        paymentMethod === "cod"
                          ? "border-stitch-gold bg-stitch-gold/5"
                          : "border-stitch-border bg-white hover:bg-stitch-cream/5"
                      }`}
                    >
                      <input
                        type="radio"
                        name="quotePaymentMethod"
                        value="cod"
                        checked={paymentMethod === "cod"}
                        onChange={() => setPaymentMethod("cod")}
                        className="accent-stitch-gold"
                      />
                      <div>
                        <div className="text-sm font-medium text-stitch-ink">
                          💵 Cash on Delivery
                        </div>
                        <div className="text-xs text-stitch-muted">
                          Pay when service is completed
                        </div>
                      </div>
                    </label>
                  </div>
                </div>
              </div>
              
              <div className="flex flex-col sm:flex-row md:flex-col gap-3 shrink-0">
                <button
                  onClick={handleApproveQuote}
                  disabled={submitting}
                  className="bg-stitch-gold hover:bg-stitch-gold-dark text-white text-sm font-medium px-8 py-3 rounded-full shadow transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shrink-0 text-center"
                >
                  {submitting
                    ? "Processing..."
                    : paymentMethod === "razorpay"
                      ? "Approve & Pay"
                      : "Approve Quote"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Payment Pending Banner */}
        {order.status !== "quote_shared" &&
          order.status !== "cancelled" &&
          order.paymentStatus === "pending" &&
          order.paymentMethod === "razorpay" && (
            <div className="bg-amber-50 border border-amber-200 rounded-[20px] p-6 mb-8 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center shrink-0 text-lg">
                  💳
                </div>
                <div className="flex-1">
                  <h3 className="text-sm font-semibold text-amber-900">
                    Payment is Pending
                  </h3>
                  <p className="text-xs text-amber-700 mt-0.5">
                    Your payment for this order was not completed. Please click Pay Online to complete it now.
                  </p>
                </div>
              </div>
              <button
                onClick={handlePayOnline}
                disabled={submitting}
                className="bg-stitch-gold hover:bg-stitch-gold-dark text-white text-xs font-semibold px-6 py-2.5 rounded-full shadow transition-all duration-200 disabled:opacity-50 shrink-0"
              >
                {submitting ? "Processing..." : "Pay Online Now"}
              </button>
            </div>
          )}

        {/* Two Column Layout for Timeline and Delivery Info */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
          {/* Status timeline */}
          <div className="bg-white border border-stitch-border rounded-[20px] p-6 md:p-8">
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

          {/* Delivery address */}
          {order.customerAddressSnapshot && (
            <div className="bg-white border border-stitch-border rounded-[20px] p-6 md:p-8 h-fit">
              <h2 className="font-heading text-lg font-medium mb-4 flex items-center gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-stitch-gold" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.243-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                Delivery Address
              </h2>
              <div className="bg-stitch-cream/30 rounded-xl p-5 border border-stitch-border/50">
                <p className="font-semibold text-stitch-ink mb-1">{order.customerNameSnapshot}</p>
                <p className="text-stitch-muted text-sm mb-3 flex items-center gap-2">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                  </svg>
                  {order.customerPhoneSnapshot}
                </p>
                <div className="text-sm text-stitch-muted leading-relaxed">
                  <p>
                    {order.customerAddressSnapshot.line1}
                    {order.customerAddressSnapshot.line2
                      ? `, ${order.customerAddressSnapshot.line2}`
                      : ""}
                  </p>
                  <p>
                    {order.customerAddressSnapshot.city},{" "}
                    {order.customerAddressSnapshot.state} —{" "}
                    {order.customerAddressSnapshot.pincode}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Order items or Service Request Details */}
        <div className="bg-white border border-stitch-border rounded-[20px] p-6 md:p-8 mb-8">
          {order.orderType === "ready_made" ? (
            <>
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
            </>
          ) : order.orderType === "custom_design" ? (
            <>
              <h2 className="font-heading text-lg font-medium mb-6">
                Custom Design Details
              </h2>
              {order.customDesignRequest ? (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pb-6 border-b border-stitch-border">
                    <div>
                      <span className="block text-xs text-stitch-muted uppercase tracking-wider mb-1">
                        Garment Type
                      </span>
                      <span className="text-sm font-medium capitalize text-stitch-ink">
                        {order.customDesignRequest.itemType}
                      </span>
                    </div>
                    <div>
                      <span className="block text-xs text-stitch-muted uppercase tracking-wider mb-1">
                        Fabric Source
                      </span>
                      <span className="text-sm font-medium capitalize text-stitch-ink">
                        {order.customDesignRequest.fabricSource === "STITCHIT"
                          ? `StitchIT Fabric (${order.customDesignRequest.selectedFabricName})`
                          : "Customer Provided Fabric"}
                      </span>
                    </div>
                    {order.customDesignRequest.measurementProfile && (
                      <div>
                        <span className="block text-xs text-stitch-muted uppercase tracking-wider mb-1">
                          Fit Profile
                        </span>
                        <span className="text-sm font-medium capitalize text-stitch-ink">
                          {order.customDesignRequest.measurementProfile.profileName}
                        </span>
                      </div>
                    )}
                  </div>

                  <div>
                    <span className="block text-xs text-stitch-muted uppercase tracking-wider mb-2">
                      Description & Customization Details
                    </span>
                    <p className="text-sm text-stitch-ink bg-stitch-cream/20 border border-stitch-border/60 rounded-xl p-4 leading-relaxed whitespace-pre-wrap">
                      {order.customDesignRequest.description}
                    </p>
                  </div>

                  {order.customDesignRequest.measurementProfile?.values && (
                    <div>
                      <span className="block text-xs text-stitch-muted uppercase tracking-wider mb-3">
                        Submitted Sizes
                      </span>
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 bg-stitch-cream/5 p-4 border border-stitch-border rounded-xl">
                        {order.customDesignRequest.measurementProfile.values.map((v: any) => (
                          <div key={v.fieldKey} className="text-xs">
                            <span className="text-stitch-muted block mb-0.5">{v.fieldLabel}</span>
                            <span className="font-semibold text-stitch-ink">
                              {v.valueNumber !== null ? `${v.valueNumber} ${v.unit || ""}` : v.valueText || "N/A"}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {order.customDesignRequest.photos && order.customDesignRequest.photos.length > 0 && (
                    <div>
                      <span className="block text-xs text-stitch-muted uppercase tracking-wider mb-3">
                        Reference sketches & photos ({order.customDesignRequest.photos.length})
                      </span>
                      <div className="flex flex-wrap gap-4">
                        {order.customDesignRequest.photos.map((p) => (
                          <a
                            key={p.id}
                            href={p.mediaAsset?.publicUrl || "#"}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="group block relative w-24 h-24 bg-stitch-cream border border-stitch-border rounded-xl overflow-hidden shadow-sm hover:border-stitch-gold transition-colors shrink-0"
                          >
                            {p.mediaAsset?.publicUrl ? (
                              <img
                                src={p.mediaAsset.publicUrl}
                                alt="Custom Design sketch"
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                              />
                            ) : (
                              <span className="absolute inset-0 flex items-center justify-center text-xs text-stitch-muted">
                                No Image
                              </span>
                            )}
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                              <span className="text-[10px] text-white font-medium px-2 py-1 bg-black/60 rounded">
                                View
                              </span>
                            </div>
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-sm text-stitch-muted">
                  No custom design request details found.
                </p>
              )}
            </>
          ) : (
            <>
              <h2 className="font-heading text-lg font-medium mb-6">
                Service Request Details
              </h2>
              {order.serviceRequest ? (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pb-6 border-b border-stitch-border">
                    <div>
                      <span className="block text-xs text-stitch-muted uppercase tracking-wider mb-1">
                        Service Type
                      </span>
                      <span className="text-sm font-medium capitalize text-stitch-ink">
                        {order.serviceRequest.serviceType}
                      </span>
                    </div>
                    <div>
                      <span className="block text-xs text-stitch-muted uppercase tracking-wider mb-1">
                        Item Type
                      </span>
                      <span className="text-sm font-medium capitalize text-stitch-ink">
                        {order.serviceRequest.itemType}
                      </span>
                    </div>
                    <div>
                      <span className="block text-xs text-stitch-muted uppercase tracking-wider mb-1">
                        Issue / Alteration
                      </span>
                      <span className="text-sm font-medium capitalize text-stitch-ink">
                        {order.serviceRequest.issueType}
                      </span>
                    </div>
                  </div>

                  <div>
                    <span className="block text-xs text-stitch-muted uppercase tracking-wider mb-2">
                      Description & Instructions
                    </span>
                    <p className="text-sm text-stitch-ink bg-stitch-cream/20 border border-stitch-border/60 rounded-xl p-4 leading-relaxed whitespace-pre-wrap">
                      {order.serviceRequest.description}
                    </p>
                  </div>

                  {order.serviceRequest.photos && order.serviceRequest.photos.length > 0 && (
                    <div>
                      <span className="block text-xs text-stitch-muted uppercase tracking-wider mb-3">
                        Uploaded Photos ({order.serviceRequest.photos.length})
                      </span>
                      <div className="flex flex-wrap gap-4">
                        {order.serviceRequest.photos.map((p) => (
                          <a
                            key={p.id}
                            href={p.mediaAsset?.publicUrl || "#"}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="group block relative w-24 h-24 bg-stitch-cream border border-stitch-border rounded-xl overflow-hidden shadow-sm hover:border-stitch-gold transition-colors shrink-0"
                          >
                            {p.mediaAsset?.publicUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={p.mediaAsset.publicUrl}
                                alt="Service Request Upload"
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                              />
                            ) : (
                              <span className="absolute inset-0 flex items-center justify-center text-xs text-stitch-muted">
                                No Image
                              </span>
                            )}
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                              <span className="text-[10px] text-white font-medium px-2 py-1 bg-black/60 rounded">
                                View
                              </span>
                            </div>
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  {order.serviceRequest.whatsappThreadUrl && (
                    <div className="pt-4">
                      <a
                        href={order.serviceRequest.whatsappThreadUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 bg-[#25D366] hover:bg-[#20BA56] text-white text-xs font-semibold px-4 py-2.5 rounded-full shadow transition-all duration-200"
                      >
                        💬 Chat with Tailor on WhatsApp
                      </a>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-sm text-stitch-muted">
                  No service request details found.
                </p>
              )}
            </>
          )}
        </div>


      </div>
    </SiteShell>
  );
}

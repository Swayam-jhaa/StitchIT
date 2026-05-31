"use client";

import { useState } from "react";
import { toast } from "sonner";
import { AdminOrder } from "./AdminDashboardClient";
import { OrderStatus } from "@/generated/prisma";

interface AdminCustomDesignsTabProps {
  orders: AdminOrder[];
  onUpdateOrder: (updatedOrder: AdminOrder) => void;
}

export default function AdminCustomDesignsTab({ orders, onUpdateOrder }: AdminCustomDesignsTabProps) {
  const [selectedOrder, setSelectedOrder] = useState<any | null>(null);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  // Quote forms state
  const [quoteAmount, setQuoteAmount] = useState<number | "">("");
  const [quoteNotes, setQuoteNotes] = useState("");
  const [submittingQuote, setSubmittingQuote] = useState(false);

  const [rejectReason, setRejectReason] = useState("");
  const [rejectingQuote, setRejectingQuote] = useState(false);

  // Filter only custom design requests
  const customDesignOrders = orders.filter((o) => o.customDesignRequest !== null);

  const getStatusBadgeStyle = (status: OrderStatus) => {
    switch (status) {
      case OrderStatus.quote_pending:
        return "bg-amber-500/10 text-amber-400 border border-amber-500/20";
      case OrderStatus.quote_shared:
        return "bg-neutral-500/10 text-neutral-400 border border-neutral-800";
      case OrderStatus.quote_rejected:
        return "bg-rose-500/10 text-rose-400 border border-rose-500/20";
      case OrderStatus.quote_approved:
        return "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20";
      default:
        return "bg-neutral-800 text-neutral-400 border-neutral-700";
    }
  };

  const handleShareQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder || !quoteAmount || Number(quoteAmount) <= 0) {
      toast.error("Please enter a valid quote amount");
      return;
    }
    setSubmittingQuote(true);
    try {
      const res = await fetch(`/api/v1/admin/orders/${selectedOrder.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          quoteAmount: Number(quoteAmount),
          notes: quoteNotes || null,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success("Custom design quote shared successfully!");
        
        // Update local state
        const updated = {
          ...selectedOrder,
          status: OrderStatus.quote_shared,
          subtotalAmount: Number(quoteAmount),
          totalAmount: Number(quoteAmount),
          customDesignRequest: {
            ...selectedOrder.customDesignRequest!,
            clientQuoteAmount: Number(quoteAmount),
            clientQuoteNotes: quoteNotes,
            quoteSharedAt: new Date().toISOString(),
          },
          statusHistory: [
            {
              id: Math.random().toString(),
              previousStatus: selectedOrder.status,
              newStatus: OrderStatus.quote_shared,
              changeReason: `Custom design quote shared: INR ${quoteAmount}`,
              createdAt: new Date().toISOString(),
              changedByUser: { id: "admin", fullName: "You (Admin)" },
            },
            ...selectedOrder.statusHistory,
          ],
        };
        setSelectedOrder(updated);
        onUpdateOrder(updated);
        setQuoteAmount("");
        setQuoteNotes("");
      } else {
        toast.error(data.error?.message || "Failed to submit quote");
      }
    } catch {
      toast.error("Network error sharing quote");
    } finally {
      setSubmittingQuote(false);
    }
  };

  const handleRejectQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder || !rejectReason.trim()) {
      toast.error("Please enter a rejection reason");
      return;
    }
    setRejectingQuote(true);
    try {
      const res = await fetch(`/api/v1/admin/orders/${selectedOrder.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rejectQuote: true,
          reason: rejectReason,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success("Quote rejected successfully!");
        
        // Update local state
        const updated = {
          ...selectedOrder,
          status: OrderStatus.quote_rejected,
          customDesignRequest: {
            ...selectedOrder.customDesignRequest!,
            quoteRejectedAt: new Date().toISOString(),
          },
          statusHistory: [
            {
              id: Math.random().toString(),
              previousStatus: selectedOrder.status,
              newStatus: OrderStatus.quote_rejected,
              changeReason: rejectReason,
              createdAt: new Date().toISOString(),
              changedByUser: { id: "admin", fullName: "You (Admin)" },
            },
            ...selectedOrder.statusHistory,
          ],
        };
        setSelectedOrder(updated);
        onUpdateOrder(updated);
        setRejectReason("");
      } else {
        toast.error(data.error?.message || "Failed to reject quote");
      }
    } catch {
      toast.error("Network error rejecting quote");
    } finally {
      setRejectingQuote(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold text-neutral-200">Custom Design Requests</h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {customDesignOrders.map((order) => (
          <div
            key={order.id}
            className="bg-neutral-900 border border-neutral-800 rounded-lg p-5 hover:border-neutral-700 transition-colors cursor-pointer"
            onClick={() => setSelectedOrder(order)}
          >
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="font-semibold text-neutral-200">Request #{order.orderNumber}</h3>
                <p className="text-sm text-neutral-400 mt-1">{new Date(order.createdAt).toLocaleDateString()}</p>
              </div>
              <span className={`px-2 py-1 text-xs rounded-full font-medium ${getStatusBadgeStyle(order.status)}`}>
                {order.status.replace(/_/g, " ").toUpperCase()}
              </span>
            </div>

            <div className="space-y-2 mb-4">
              <p className="text-sm">
                <span className="text-neutral-500">Customer:</span>{" "}
                <span className="text-neutral-300">{order.customerNameSnapshot}</span>
              </p>
              <p className="text-sm">
                <span className="text-neutral-500">Item:</span>{" "}
                <span className="text-neutral-300">{order.customDesignRequest?.itemType}</span>
              </p>
              <p className="text-sm">
                <span className="text-neutral-500">Fabric Source:</span>{" "}
                <span className="text-neutral-300">
                  {order.customDesignRequest?.fabricSource === "STITCHIT"
                    ? `StitchIT (${order.customDesignRequest.selectedFabricName})`
                    : "Customer Provided"}
                </span>
              </p>
            </div>

            {order.customDesignRequest?.clientQuoteAmount && (
              <div className="pt-4 border-t border-neutral-800">
                <p className="text-sm font-medium text-amber-400">
                  Quoted: {order.currency} {order.customDesignRequest.clientQuoteAmount.toLocaleString()}
                </p>
              </div>
            )}
          </div>
        ))}
        {customDesignOrders.length === 0 && (
          <div className="col-span-full text-center py-12 bg-neutral-900 border border-neutral-800 rounded-lg">
            <p className="text-neutral-500">No custom design requests found.</p>
          </div>
        )}
      </div>

      {/* Order Details Drawer */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setSelectedOrder(null)} />
          <div className="relative w-full max-w-xl bg-neutral-900 border-l border-neutral-800 h-full overflow-y-auto flex flex-col">
            <div className="p-6 border-b border-neutral-800 flex justify-between items-center sticky top-0 bg-neutral-900/95 backdrop-blur z-10">
              <div>
                <h2 className="text-xl font-bold text-neutral-100">Order #{selectedOrder.orderNumber}</h2>
                <p className="text-sm text-neutral-400 mt-1">Custom Design Details</p>
              </div>
              <button
                onClick={() => setSelectedOrder(null)}
                className="p-2 text-neutral-400 hover:text-white bg-neutral-800 hover:bg-neutral-700 rounded-lg transition-colors"
              >
                ✕
              </button>
            </div>

            <div className="p-6 flex-1 space-y-8">
              {/* Request Info */}
              <section className="space-y-4">
                <h3 className="text-sm font-semibold text-neutral-500 uppercase tracking-wider">Design Information</h3>
                <div className="bg-neutral-950 p-4 rounded-lg border border-neutral-800 space-y-3">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-neutral-500 mb-1">Item Type</p>
                      <p className="text-sm text-neutral-200">{selectedOrder.customDesignRequest?.itemType}</p>
                    </div>
                    <div>
                      <p className="text-xs text-neutral-500 mb-1">Fabric Source</p>
                      <p className="text-sm text-neutral-200 capitalize">
                        {selectedOrder.customDesignRequest?.fabricSource === "STITCHIT"
                          ? `StitchIT (${selectedOrder.customDesignRequest?.selectedFabricName})`
                          : "Customer Provided"}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-neutral-500 mb-1">Status</p>
                      <span className={`px-2 py-0.5 text-xs rounded-full font-medium inline-block ${getStatusBadgeStyle(selectedOrder.status)}`}>
                        {selectedOrder.status.replace(/_/g, " ").toUpperCase()}
                      </span>
                    </div>
                  </div>
                  <div className="pt-2 border-t border-neutral-800/50">
                    <p className="text-xs text-neutral-500 mb-1">Styling Specifications</p>
                    <p className="text-sm text-neutral-300">{selectedOrder.customDesignRequest?.description}</p>
                  </div>
                </div>
              </section>

              {/* Photos */}
              {selectedOrder.customDesignRequest?.photos && selectedOrder.customDesignRequest.photos.length > 0 && (
                <section className="space-y-4">
                  <h3 className="text-sm font-semibold text-neutral-500 uppercase tracking-wider">Inspiration Photos & Sketches</h3>
                  <div className="grid grid-cols-3 gap-4">
                    {selectedOrder.customDesignRequest.photos.map((photo: any) => (
                      <div
                        key={photo.id}
                        className="aspect-square bg-neutral-950 rounded-lg border border-neutral-800 overflow-hidden cursor-pointer hover:border-amber-500/50 transition-colors"
                        onClick={() => setLightboxImage(photo.mediaAsset.url)}
                      >
                        <img
                          src={photo.mediaAsset.url}
                          alt="Custom design sketch"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Measurements */}
              {selectedOrder.customDesignRequest?.measurementProfile && (
                <section className="space-y-4">
                  <h3 className="text-sm font-semibold text-neutral-500 uppercase tracking-wider">
                    Customer Measurements ({selectedOrder.customDesignRequest.measurementProfile.profileName})
                  </h3>
                  <div className="bg-neutral-950 p-4 rounded-lg border border-neutral-800">
                    <div className="grid grid-cols-2 gap-x-6 gap-y-3">
                      {selectedOrder.customDesignRequest.measurementProfile.values.map((v: any) => (
                        <div key={v.fieldKey} className="flex justify-between border-b border-neutral-900 pb-1 text-sm">
                          <span className="text-neutral-500">{v.fieldLabel}</span>
                          <span className="font-semibold text-neutral-300">
                            {v.valueNumber !== null ? `${v.valueNumber} ${v.unit || ""}` : v.valueText || "N/A"}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </section>
              )}

              {/* Quote Form */}
              {(selectedOrder.status === OrderStatus.quote_pending || selectedOrder.status === OrderStatus.quote_shared) && (
                <section className="space-y-4">
                  <h3 className="text-sm font-semibold text-neutral-500 uppercase tracking-wider">Issue Custom Quote</h3>
                  <form onSubmit={handleShareQuote} className="bg-neutral-950 p-5 rounded-lg border border-neutral-800 space-y-4">
                    <div>
                      <label className="block text-xs text-neutral-400 mb-2">Quote Amount (INR) *</label>
                      <input
                        type="number"
                        required
                        min="1"
                        value={quoteAmount}
                        onChange={(e) => setQuoteAmount(e.target.value === "" ? "" : Number(e.target.value))}
                        className="w-full bg-neutral-900 border border-neutral-700 rounded-lg px-4 py-2 text-sm text-white focus:outline-none focus:border-amber-500 transition-colors"
                        placeholder="e.g. 2500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-neutral-400 mb-2">Quote & Fabrication Notes</label>
                      <textarea
                        value={quoteNotes}
                        onChange={(e) => setQuoteNotes(e.target.value)}
                        className="w-full bg-neutral-900 border border-neutral-700 rounded-lg px-4 py-2 text-sm text-white focus:outline-none focus:border-amber-500 transition-colors"
                        placeholder="Explain material costs, stitch difficulty, and delivery timelines..."
                        rows={3}
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={submittingQuote || !quoteAmount}
                      className="w-full bg-amber-500 hover:bg-amber-600 text-neutral-950 font-bold py-2.5 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {submittingQuote ? "Sharing Quote..." : "Send Custom Design Quote"}
                    </button>
                  </form>
                </section>
              )}

              {/* Reject Quote Form */}
              {(selectedOrder.status === OrderStatus.quote_shared || selectedOrder.status === OrderStatus.quote_pending) && (
                <section className="space-y-4">
                  <h3 className="text-sm font-semibold text-neutral-500 uppercase tracking-wider">Reject Request</h3>
                  <form onSubmit={handleRejectQuote} className="bg-neutral-950 p-4 rounded-lg border border-neutral-800 space-y-4">
                    <div>
                      <label className="block text-xs text-neutral-400 mb-2">Rejection Reason</label>
                      <textarea
                        required
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        className="w-full bg-neutral-900 border border-neutral-700 rounded-lg px-4 py-2 text-sm text-white focus:outline-none focus:border-rose-500 transition-colors"
                        placeholder="Why is this design request being rejected?"
                        rows={3}
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={rejectingQuote || !rejectReason.trim()}
                      className="w-full bg-rose-600 hover:bg-rose-700 text-white font-medium py-2 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {rejectingQuote ? "Rejecting..." : "Reject Design Quote"}
                    </button>
                  </form>
                </section>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Image Lightbox */}
      {lightboxImage && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/90 backdrop-blur-sm" onClick={() => setLightboxImage(null)}>
          <button
            className="absolute top-6 right-6 p-2 text-neutral-400 hover:text-white bg-neutral-800 rounded-full transition-colors"
            onClick={() => setLightboxImage(null)}
          >
            ✕
          </button>
          <img
            src={lightboxImage}
            alt="Enlarged view"
            className="max-w-full max-h-[90vh] object-contain rounded-lg border border-neutral-800 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}

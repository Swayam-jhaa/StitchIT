"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/components/providers/AuthProvider";
import { useCart } from "@/components/providers/CartProvider";
import { SiteShell } from "@/components/layout/SiteShell";
import { AddressForm } from "@/components/checkout/AddressForm";
import { AnimatedContainer } from "@/components/ui/AnimatedContainer";
import { animate } from "animejs";
import { toast } from "sonner";
import { SafeImage } from "@/components/ui/SafeImage";
import { MeasurementForm } from "@/components/measurements/MeasurementForm";
import { Scissors } from "lucide-react";


interface Address {
  id: string;
  label: string;
  recipientName: string;
  phone: string;
  line1: string;
  line2?: string | null;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
}

type PaymentMethodType = "cod" | "razorpay";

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


export function CheckoutClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { cart, removeFromCart, cartTotal, clearCart, updateMeasurementProfile } = useCart();

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddress, setSelectedAddress] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodType>("cod");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showAddressForm, setShowAddressForm] = useState(false);

  // States for measurements
  const [profiles, setProfiles] = useState<any[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [templateForModal, setTemplateForModal] = useState<{ id: string; name: string; unit: string; slug: string } | null>(null);
  const [activeCartItemForModal, setActiveCartItemForModal] = useState<{ productId: string; variantId: string | null | undefined } | null>(null);

  const handlePaymentMethodChange = (method: PaymentMethodType) => {
    setPaymentMethod(method);
    animate(`.payment-option-${method}`, {
      scale: [0.97, 1.02, 1],
      duration: 400,
      easing: "easeOutBack",
    });
  };

  const handleAddressChange = (id: string) => {
    setSelectedAddress(id);
    // Use a small timeout to let the DOM classes update before animation runs
    setTimeout(() => {
      animate(`.address-option-${id}`, {
        scale: [0.98, 1.01, 1],
        duration: 350,
        easing: "easeOutBack",
      });
    }, 10);
  };

  // Detect if returning from cancelled Stripe checkout
  const cancelled = searchParams.get("cancelled");

  // Load addresses
  const fetchAddresses = useCallback(async () => {
    try {
      const res = await fetch("/api/v1/me/addresses", {
        credentials: "include",
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success) {
          setAddresses(data.data);
          // Auto-select default
          const defaultAddr = data.data.find(
            (a: Address) => a.isDefault
          );
          if (defaultAddr && !selectedAddress) {
            setSelectedAddress(defaultAddr.id);
          }
        }
      }
    } catch {
      toast.error("Failed to load addresses");
    } finally {
      setLoading(false);
    }
  }, [selectedAddress]);

  const fetchProfiles = useCallback(async () => {
    try {
      const res = await fetch("/api/v1/me/measurements", {
        credentials: "include",
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success) {
          setProfiles(data.data || []);
        }
      }
    } catch {
      console.error("Failed to load measurement profiles");
    }
  }, []);

  const handleCreateProfileClick = (item: any) => {
    setTemplateForModal({
      id: item.templateId,
      name: item.templateName || "Garment",
      unit: "inch",
      slug: "",
    });
    setActiveCartItemForModal({
      productId: item.productId,
      variantId: item.variantId,
    });
    setIsModalOpen(true);
  };

  const handleModalSuccess = async (newProfileId: string) => {
    setIsModalOpen(false);
    await fetchProfiles();
    if (activeCartItemForModal) {
      updateMeasurementProfile(
        activeCartItemForModal.productId,
        activeCartItemForModal.variantId,
        newProfileId
      );
    }
    setActiveCartItemForModal(null);
    setTemplateForModal(null);
  };

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push("/login");
      return;
    }
    if (isAuthenticated) {
      fetchAddresses();
      fetchProfiles();
    }
  }, [isAuthenticated, authLoading, router, fetchAddresses, fetchProfiles]);

  useEffect(() => {
    if (cancelled) {
      toast.error("Payment was cancelled. You can try again.");
    }
  }, [cancelled]);

  async function handlePlaceOrder() {
    if (!selectedAddress) {
      toast.error("Please select a delivery address");
      return;
    }
    if (cart.length === 0) {
      toast.error("Your cart is empty");
      return;
    }

    // Validate measurements
    const missingMeasurements = cart.some(
      (item) => item.templateId && !item.measurementProfileId
    );
    if (missingMeasurements) {
      toast.error("Please select a measurement profile for all custom garments");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/v1/orders/ready-made", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          items: cart.map((item) => ({
            productId: item.productId,
            variantId: item.variantId || null,
            quantity: item.quantity,
            measurementProfileId: item.measurementProfileId || null,
          })),
          addressId: selectedAddress,
          paymentMethod,
        }),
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
            description: `Order ${data.data.orderNumber}`,
            order_id: data.data.razorpayOrderId,
            handler: async function (response: any) {
              setSubmitting(true);
              try {
                const verifyRes = await fetch("/api/v1/payments/razorpay/verify", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  credentials: "include",
                  body: JSON.stringify({
                    orderId: data.data.id,
                    razorpayOrderId: response.razorpay_order_id,
                    razorpayPaymentId: response.razorpay_payment_id,
                    razorpaySignature: response.razorpay_signature,
                  }),
                });

                const verifyData = await verifyRes.json();

                if (verifyRes.ok && verifyData.success) {
                  // Clear global cart
                  clearCart();
                  toast.success("Payment successful!");
                  router.push(
                    `/checkout/success?orderId=${data.data.id}&orderNumber=${data.data.orderNumber}`
                  );
                } else {
                  toast.error(verifyData.error?.message || "Payment verification failed.");
                  router.push(`/orders/${data.data.id}`);
                }
              } catch {
                toast.error("Error verifying signature. Please contact support.");
                router.push(`/orders/${data.data.id}`);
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
                toast.info("Payment cancelled. You can complete it from your Orders page.");
                router.push(`/orders/${data.data.id}`);
              },
            },
          };

          const rzp = new (window as any).Razorpay(options);
          rzp.open();
        } else {
          // COD — clear cart and go to success page
          clearCart();
          router.push(
            `/checkout/success?orderId=${data.data.id}&orderNumber=${data.data.orderNumber}`
          );
        }
      } else {
        toast.error(data.error?.message || "Failed to place order");
      }
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  function handleAddressCreated() {
    setShowAddressForm(false);
    fetchAddresses();
  }

  if (authLoading) {
    return (
      <SiteShell>
        <div className="px-8 md:px-16 py-20 max-w-[1000px] mx-auto animate-pulse">
          <div className="h-8 w-48 bg-stitch-cream rounded mb-4" />
          <div className="h-64 bg-stitch-cream rounded-[20px]" />
        </div>
      </SiteShell>
    );
  }

  return (
    <SiteShell>
      <div className="px-6 md:px-16 pt-12 pb-20 max-w-[1200px] mx-auto">
        {/* Header */}
        <AnimatedContainer type="fade-up" delay={50} triggerOnScroll={false} className="mb-10">
          <div className="text-[11px] font-semibold text-stitch-gold-dark uppercase tracking-[2px] mb-4">
            Checkout
          </div>
          <h1 className="font-heading text-4xl md:text-5xl font-light tracking-tight">
            Complete Your Order
          </h1>
        </AnimatedContainer>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-10">
          {/* Left — form sections */}
          <AnimatedContainer type="fade-up" delay={150} triggerOnScroll={false} className="lg:col-span-3 space-y-8">
            {/* 1. DELIVERY ADDRESS */}
            <section className="bg-white border border-stitch-border rounded-[20px] p-6 md:p-8">
              <h2 className="font-heading text-xl font-medium mb-6 flex items-center gap-2">
                <span className="w-7 h-7 rounded-full bg-stitch-ink-dark text-white text-xs flex items-center justify-center font-bold">
                  1
                </span>
                Delivery Address
              </h2>

              {loading ? (
                <div className="space-y-3 animate-pulse">
                  {[1, 2].map((i) => (
                    <div key={i} className="h-20 bg-stitch-cream rounded-xl" />
                  ))}
                </div>
              ) : addresses.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-sm text-stitch-muted mb-4">
                    No saved addresses. Add one to continue.
                  </p>
                  <button
                    onClick={() => setShowAddressForm(true)}
                    className="inline-flex items-center gap-2 rounded-full bg-stitch-ink-dark text-white px-6 py-3 text-sm font-medium cursor-pointer"
                  >
                    + Add Address
                  </button>
                </div>
              ) : (
                <>
                  <div className="space-y-3">
                    {addresses.map((addr) => (
                      <label
                        key={addr.id}
                        className={`address-option-${addr.id} flex items-start gap-3 p-4 border rounded-xl cursor-pointer transition-all duration-300 ${
                          selectedAddress === addr.id
                            ? "border-stitch-gold bg-stitch-cream/50 shadow-xs"
                            : "border-stitch-border hover:border-stitch-gold/50"
                        }`}
                      >
                        <input
                          type="radio"
                          name="address"
                          value={addr.id}
                          checked={selectedAddress === addr.id}
                          onChange={() => handleAddressChange(addr.id)}
                          className="mt-1 text-stitch-gold focus:ring-stitch-gold/30"
                        />
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-sm font-medium">
                              {addr.label}
                            </span>
                            {addr.isDefault && (
                              <span className="inline-flex items-center bg-stitch-cream border border-stitch-gold-light rounded-full px-2 py-0.5 text-[10px] font-medium text-stitch-gold-dark">
                                Default
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-stitch-muted">
                            {addr.recipientName} · {addr.phone}
                          </p>
                          <p className="text-sm text-stitch-muted">
                            {addr.line1}
                            {addr.line2 ? `, ${addr.line2}` : ""},{" "}
                            {addr.city}, {addr.state} — {addr.pincode}
                          </p>
                        </div>
                      </label>
                    ))}
                  </div>
                  <button
                    onClick={() => setShowAddressForm(true)}
                    className="mt-4 text-sm font-medium text-stitch-gold-dark hover:text-stitch-ink transition-colors cursor-pointer"
                  >
                    + Add New Address
                  </button>
                </>
              )}

              {showAddressForm && (
                <div className="mt-6 border-t border-stitch-border pt-6">
                  <AddressForm
                    onSuccess={handleAddressCreated}
                    onCancel={() => setShowAddressForm(false)}
                  />
                </div>
              )}
            </section>

            {/* 2. PAYMENT METHOD */}
            <section className="bg-white border border-stitch-border rounded-[20px] p-6 md:p-8">
              <h2 className="font-heading text-xl font-medium mb-6 flex items-center gap-2">
                <span className="w-7 h-7 rounded-full bg-stitch-ink-dark text-white text-xs flex items-center justify-center font-bold">
                  2
                </span>
                Payment Method
              </h2>

              <div className="space-y-3">
                <label
                  className={`payment-option-cod flex items-center gap-4 p-4 border rounded-xl cursor-pointer transition-all duration-300 ${
                    paymentMethod === "cod"
                      ? "border-stitch-gold bg-stitch-cream/50 shadow-xs"
                      : "border-stitch-border hover:border-stitch-gold/50"
                  }`}
                >
                  <input
                    type="radio"
                    name="payment"
                    value="cod"
                    checked={paymentMethod === "cod"}
                    onChange={() => handlePaymentMethodChange("cod")}
                    className="text-stitch-gold focus:ring-stitch-gold/30"
                  />
                  <div className="flex-1">
                    <span className="text-sm font-medium">
                      💵 Cash on Delivery
                    </span>
                    <p className="text-xs text-stitch-muted mt-0.5">
                      Pay after you receive and inspect your garment
                    </p>
                  </div>
                  <span className="text-[11px] font-medium text-stitch-sage bg-stitch-sage/10 px-2.5 py-1 rounded-full">
                    Recommended
                  </span>
                </label>

                <label
                  className={`payment-option-razorpay flex items-center gap-4 p-4 border rounded-xl cursor-pointer transition-all duration-300 ${
                    paymentMethod === "razorpay"
                      ? "border-stitch-gold bg-stitch-cream/50 shadow-xs"
                      : "border-stitch-border hover:border-stitch-gold/50"
                  }`}
                >
                  <input
                    type="radio"
                    name="payment"
                    value="razorpay"
                    checked={paymentMethod === "razorpay"}
                    onChange={() => handlePaymentMethodChange("razorpay")}
                    className="text-stitch-gold focus:ring-stitch-gold/30"
                  />
                  <div className="flex-1">
                    <span className="text-sm font-medium">
                      💳 Pay Online (Razorpay)
                    </span>
                    <p className="text-xs text-stitch-muted mt-0.5">
                      Pay securely via cards, UPI, netbanking or wallets
                    </p>
                  </div>
                </label>
              </div>
            </section>
          </AnimatedContainer>

          {/* Right — order summary */}
          <AnimatedContainer type="fade-up" delay={250} triggerOnScroll={false} className="lg:col-span-2">
            <div className="bg-white border border-stitch-border rounded-[20px] p-6 md:p-8 sticky top-[84px]">
              <h2 className="font-heading text-xl font-medium mb-6">
                Order Summary
              </h2>

              {cart.length === 0 ? (
                <div className="text-center py-8">
                  <div className="text-4xl mb-3">🛒</div>
                  <p className="text-sm text-stitch-muted">Your cart is empty</p>
                </div>
              ) : (
                <>
                  <div className="space-y-4 mb-6">
                    {cart.map((item) => (
                      <div
                        key={item.productId}
                        className="flex gap-3 pb-4 border-b border-stitch-border last:border-0"
                      >
                        <div className="w-16 h-16 bg-stitch-cream dark:bg-stitch-cream/10 rounded-xl flex items-center justify-center shrink-0 relative overflow-hidden border border-stitch-border/30">
                          {item.image ? (
                            <SafeImage src={item.image} alt={item.name} fill className="object-cover" />
                          ) : (
                            <div className="w-full h-full bg-stitch-gold/5 flex items-center justify-center text-stitch-gold">
                              <Scissors className="w-6 h-6 animate-pulse" />
                            </div>
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium truncate">
                            {item.name}
                          </div>
                          {item.variantName && (
                            <div className="text-xs text-stitch-muted">
                              {item.variantName}
                              {item.colorName ? ` · ${item.colorName}` : ""}
                            </div>
                          )}
                          
                          {/* If item requires measurements */}
                          {item.templateId && (
                            <div className="mt-2 mb-1.5 p-2.5 bg-stitch-cream/50 border border-stitch-border rounded-xl">
                              {item.measurementProfileId ? (
                                <div className="text-xs text-stitch-ink">
                                  <div className="flex items-center gap-1.5 font-semibold text-stitch-gold-dark">
                                    <span>📐 Fitted:</span>
                                    <select
                                      value={item.measurementProfileId}
                                      onChange={(e) =>
                                        updateMeasurementProfile(
                                          item.productId,
                                          item.variantId,
                                          e.target.value || null
                                        )
                                      }
                                      className="bg-transparent border-0 border-b border-dashed border-stitch-gold-dark text-stitch-gold-dark font-semibold py-0 focus:outline-none cursor-pointer text-xs"
                                    >
                                      <option value="">Select profile...</option>
                                      {profiles
                                        .filter((p) => p.templateId === item.templateId)
                                        .map((p) => (
                                          <option key={p.id} value={p.id} className="text-stitch-ink bg-white">
                                            {p.profileName} {p.isDefault ? "(Default)" : ""}
                                          </option>
                                        ))}
                                    </select>
                                  </div>
                                </div>
                              ) : (
                                <div className="text-xs text-stitch-ink">
                                  <div className="text-red-500 font-semibold flex items-center gap-1">
                                    <span>⚠️ Missing measurements</span>
                                  </div>
                                  <div className="mt-1.5 flex items-center gap-2">
                                    <select
                                      value=""
                                      onChange={(e) =>
                                        updateMeasurementProfile(
                                          item.productId,
                                          item.variantId,
                                          e.target.value || null
                                        )
                                      }
                                      className="rounded border border-red-200 bg-red-50/50 px-2 py-1 text-[11px] text-red-700 focus:outline-none cursor-pointer w-full max-w-[140px]"
                                    >
                                      <option value="">Select profile...</option>
                                      {profiles
                                        .filter((p) => p.templateId === item.templateId)
                                        .map((p) => (
                                          <option key={p.id} value={p.id} className="text-stitch-ink bg-white">
                                            {p.profileName} {p.isDefault ? "(Default)" : ""}
                                          </option>
                                        ))}
                                    </select>
                                    <button
                                      type="button"
                                      onClick={() => handleCreateProfileClick(item)}
                                      className="text-[11px] font-semibold text-stitch-gold-dark hover:text-stitch-ink hover:underline cursor-pointer"
                                    >
                                      + Create
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          )}

                          <div className="flex justify-between items-end mt-1">
                            <span className="text-xs text-stitch-muted">
                              Qty: {item.quantity}
                            </span>
                            <span className="text-sm font-semibold">
                              ₹
                              {(item.unitPrice * item.quantity).toLocaleString(
                                "en-IN"
                              )}
                            </span>
                          </div>
                        </div>
                        <button
                          onClick={() => removeFromCart(item.productId)}
                          className="text-stitch-muted hover:text-stitch-rose text-xs cursor-pointer shrink-0 self-start"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-2 text-sm border-t border-stitch-border pt-4 mb-6">
                    <div className="flex justify-between">
                      <span className="text-stitch-muted">Subtotal</span>
                      <span>₹{cartTotal.toLocaleString("en-IN")}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stitch-muted">Shipping</span>
                      <span className="text-stitch-sage font-medium">FREE</span>
                    </div>
                    <div className="flex justify-between pt-3 border-t border-stitch-border text-base font-semibold">
                      <span>Total</span>
                      <span className="text-stitch-gold-dark">
                        ₹{cartTotal.toLocaleString("en-IN")}
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={handlePlaceOrder}
                    disabled={submitting || !selectedAddress || cart.length === 0}
                    className="w-full rounded-full bg-stitch-ink-dark text-white py-4 text-sm font-medium transition-all hover:bg-stitch-gold-dark hover:-translate-y-0.5 hover:shadow-lg disabled:opacity-50 disabled:translate-y-0 cursor-pointer"
                  >
                    {submitting ? (
                      <span className="flex items-center justify-center gap-2">
                        <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Placing Order...
                      </span>
                    ) : paymentMethod === "razorpay" ? (
                      "Pay ₹" +
                      cartTotal.toLocaleString("en-IN") +
                      " with Razorpay"
                    ) : (
                      "Place Order — Cash on Delivery"
                    )}
                  </button>

                  <p className="text-[11px] text-stitch-muted text-center mt-3">
                    🛡️ Your payment is secure and encrypted
                  </p>
                </>
              )}
            </div>
          </AnimatedContainer>
        </div>
      </div>
      {/* Inline Measurement Modal */}
      {isModalOpen && templateForModal && (
        <MeasurementModal
          template={templateForModal}
          onClose={() => {
            setIsModalOpen(false);
            setTemplateForModal(null);
            setActiveCartItemForModal(null);
          }}
          onSuccess={handleModalSuccess}
        />
      )}
    </SiteShell>
  );
}

function MeasurementModal({
  template,
  onClose,
  onSuccess,
}: {
  template: { id: string; name: string; unit: string; slug: string };
  onClose: () => void;
  onSuccess: (id: string) => void;
}) {
  const backdropRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (backdropRef.current && panelRef.current) {
      // Fade in backdrop
      animate(backdropRef.current, {
        opacity: [0, 1],
        duration: 300,
        easing: "easeOutQuad",
      });
      // Slide up/fade/scale in panel
      animate(panelRef.current, {
        opacity: [0, 1],
        scale: [0.95, 1],
        translateY: [20, 0],
        duration: 400,
        easing: "easeOutExpo",
      });
    }
  }, []);

  const handleClose = () => {
    if (backdropRef.current && panelRef.current) {
      animate(backdropRef.current, {
        opacity: [1, 0],
        duration: 200,
        easing: "easeInQuad",
      });
      animate(panelRef.current, {
        opacity: [1, 0],
        scale: [1, 0.95],
        translateY: [0, 15],
        duration: 200,
        easing: "easeInQuad",
        onComplete: () => {
          onClose();
        },
      });
    } else {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        ref={backdropRef}
        onClick={handleClose}
        className="absolute inset-0 bg-black/60 backdrop-blur-md opacity-0"
      />
      {/* Modal Panel */}
      <div
        ref={panelRef}
        className="relative bg-stitch-surface border border-stitch-border rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto z-10 flex flex-col p-6 opacity-0 text-left"
      >
        <div className="flex justify-between items-center pb-4 border-b border-stitch-border mb-6">
          <div>
            <h3 className="font-heading text-lg font-semibold text-stitch-ink">
              New Measurement Profile
            </h3>
            <p className="text-xs text-stitch-muted mt-0.5">
              Creating custom measurements for {template.name}
            </p>
          </div>
          <button
            onClick={handleClose}
            className="text-stitch-muted hover:text-stitch-ink p-2 cursor-pointer transition-colors"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <MeasurementForm
          templates={[template]}
          preselectedTemplateId={template.id}
          onSuccess={(id) => onSuccess(id ?? "")}
          onCancel={handleClose}
        />
      </div>
    </div>
  );
}

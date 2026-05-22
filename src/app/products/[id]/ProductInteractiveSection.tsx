"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/providers/AuthProvider";
import { toast } from "sonner";
import Link from "next/link";
import { MeasurementForm } from "@/components/measurements/MeasurementForm";
import { animate } from "animejs";

interface Variant {
  id: string;
  name: string;
  sku: string | null;
  colorName: string | null;
  colorHex: string | null;
  extraPrice: number;
  imageUrl: string | null;
}

interface Product {
  id: string;
  name: string;
  slug: string;
  pricingType: string;
  basePrice: number | null;
  images: { url: string; altText: string | null }[];
  variants: Variant[];
  template: {
    id: string;
    name: string;
    slug: string;
    unit: string;
  } | null;
}

interface MeasurementProfile {
  id: string;
  profileName: string;
  templateId: string;
  isDefault: boolean;
  template: {
    id: string;
    name: string;
    slug: string;
    unit: string;
  };
}

interface Props {
  product: Product;
}

export function ProductInteractiveSection({ product }: Props) {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  
  const [selectedVariant, setSelectedVariant] = useState<Variant | null>(
    product.variants[0] ?? null
  );
  const [profiles, setProfiles] = useState<MeasurementProfile[]>([]);
  const [selectedProfileId, setSelectedProfileId] = useState<string>("");
  const [quantity, setQuantity] = useState<number>(1);
  const [loadingProfiles, setLoadingProfiles] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Fetch user measurement profiles if logged in and template exists
  async function fetchProfiles(autoSelectId?: string) {
    if (!isAuthenticated || !product.template) return;
    setLoadingProfiles(true);
    try {
      const res = await fetch("/api/v1/me/measurements", {
        credentials: "include",
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success) {
          // Filter profiles that match the product's template
          const matchingProfiles = (data.data || []).filter(
            (p: MeasurementProfile) => p.templateId === product.template?.id
          );
          setProfiles(matchingProfiles);
          
          // Auto-select default profile or the first matching profile
          if (autoSelectId) {
            setSelectedProfileId(autoSelectId);
          } else {
            const defaultProfile = matchingProfiles.find((p: MeasurementProfile) => p.isDefault);
            if (defaultProfile) {
              setSelectedProfileId(defaultProfile.id);
            } else if (matchingProfiles.length > 0) {
              setSelectedProfileId(matchingProfiles[0].id);
            } else {
              setSelectedProfileId("");
            }
          }
        }
      }
    } catch {
      toast.error("Failed to load your measurement profiles");
    } finally {
      setLoadingProfiles(false);
    }
  }

  useEffect(() => {
    fetchProfiles();
  }, [isAuthenticated, product.template]);

  const basePrice = product.basePrice ? Number(product.basePrice) : 0;
  const extraPrice = selectedVariant ? Number(selectedVariant.extraPrice) : 0;
  const unitPrice = basePrice + extraPrice;
  const totalPrice = unitPrice * quantity;

  function handleCheckout() {
    if (!isAuthenticated) {
      router.push(`/login?redirect=/products/${product.slug}`);
      return;
    }

    // If template exists, measurement profile is required
    if (product.template && !selectedProfileId) {
      toast.error("Please select a measurement profile");
      return;
    }

    const cartItem = {
      productId: product.id,
      name: product.name,
      slug: product.slug,
      image: selectedVariant?.imageUrl || product.images[0]?.url || undefined,
      variantId: selectedVariant?.id || null,
      variantName: selectedVariant?.name || undefined,
      colorName: selectedVariant?.colorName || undefined,
      quantity,
      unitPrice,
      measurementProfileId: selectedProfileId || null,
    };

    // Store in cart (overwrite since checkout is single-item checkout for simplicity)
    localStorage.setItem("stitchit_cart", JSON.stringify([cartItem]));
    
    // Redirect to checkout
    router.push("/checkout");
  }

  return (
    <div className="space-y-6">
      {/* Color variants selector if any */}
      {product.variants.length > 0 && (
        <div className="border-t border-stitch-border pt-6">
          <div className="text-sm font-medium text-stitch-ink mb-3">
            Select Color / Variant
          </div>
          <div className="flex flex-wrap gap-3">
            {product.variants.map((variant) => {
              const isSelected = selectedVariant?.id === variant.id;
              return (
                <button
                  key={variant.id}
                  type="button"
                  onClick={(e) => {
                    setSelectedVariant(variant);
                    const swatch = e.currentTarget.querySelector('.swatch-circle');
                    if (swatch) {
                      animate(swatch, {
                        scale: [1, 1.15, 1],
                        duration: 300,
                        easing: "easeOutBack",
                      });
                    }
                  }}
                  className={`group flex flex-col items-center gap-1.5 focus:outline-none cursor-pointer`}
                >
                  {variant.colorHex ? (
                    <div
                      className={`swatch-circle w-10 h-10 rounded-full border-2 transition-all duration-200 group-hover:scale-105 ${
                        isSelected
                          ? "border-stitch-gold scale-110 shadow-md ring-2 ring-stitch-gold/20"
                          : "border-stitch-border hover:border-stitch-gold/50"
                      }`}
                      style={{ backgroundColor: variant.colorHex }}
                    />
                  ) : (
                    <div
                      className={`swatch-circle w-10 h-10 rounded-full border-2 bg-stitch-cream flex items-center justify-center text-xs font-semibold text-stitch-muted transition-all duration-200 group-hover:scale-105 ${
                        isSelected
                          ? "border-stitch-gold scale-110 shadow-md ring-2 ring-stitch-gold/20 text-stitch-gold-dark"
                          : "border-stitch-border hover:border-stitch-gold/50"
                      }`}
                    >
                      {variant.name.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <span
                    className={`text-[10px] text-center max-w-16 truncate transition-colors ${
                      isSelected ? "text-stitch-ink font-semibold" : "text-stitch-muted"
                    }`}
                  >
                    {variant.colorName || variant.name}
                  </span>
                </button>
              );
            })}
          </div>
          {selectedVariant && selectedVariant.extraPrice > 0 && (
            <p className="text-xs text-stitch-gold-dark font-medium mt-2">
              + ₹{selectedVariant.extraPrice.toLocaleString("en-IN")} extra for this variant
            </p>
          )}
        </div>
      )}

      {/* Measurement Selection (if required) */}
      {product.template && (
        <div className="border-t border-stitch-border pt-6">
          <div className="flex justify-between items-center mb-3">
            <label className="text-sm font-medium text-stitch-ink">
              Garment Measurements ({product.template.name})
            </label>
            {isAuthenticated && profiles.length > 0 && (
              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="text-xs font-medium text-stitch-gold-dark hover:text-stitch-ink transition-colors cursor-pointer"
              >
                + Add Profile
              </button>
            )}
          </div>

          {!isAuthenticated ? (
            <div className="rounded-xl bg-stitch-cream/50 border border-stitch-border p-4 text-center">
              <p className="text-xs text-stitch-muted mb-3">
                You need to log in to select or save your measurements for custom fitting.
              </p>
              <Link
                href={`/login?redirect=/products/${product.slug}`}
                className="inline-flex rounded-full bg-stitch-ink text-white px-5 py-2 text-xs font-medium transition-colors hover:bg-stitch-gold-dark"
              >
                Login to Continue
              </Link>
            </div>
          ) : loadingProfiles ? (
            <div className="h-12 rounded-xl bg-stitch-cream animate-pulse" />
          ) : profiles.length === 0 ? (
            <div className="rounded-xl bg-stitch-cream/50 border border-stitch-border p-4 text-center">
              <p className="text-xs text-stitch-muted mb-3">
                No measurement profiles found for {product.template.name}.
              </p>
              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="inline-flex rounded-full bg-stitch-gold-dark text-white px-5 py-2.5 text-xs font-medium transition-all hover:bg-stitch-ink cursor-pointer"
              >
                Create Measurement Profile
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <select
                value={selectedProfileId}
                onChange={(e) => setSelectedProfileId(e.target.value)}
                className="w-full rounded-xl border border-stitch-border bg-white px-4 py-3 text-sm text-stitch-ink focus:outline-none focus:ring-2 focus:ring-stitch-gold/40 focus:border-stitch-gold transition-all"
              >
                <option value="">Select a measurement profile...</option>
                {profiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.profileName} {p.isDefault ? " (Default)" : ""}
                  </option>
                ))}
              </select>
              <p className="text-[10px] text-stitch-muted">
                Your order will be custom-tailored to these measurements.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Quantity & Buy Panel */}
      <div className="border-t border-stitch-border pt-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="text-sm font-medium text-stitch-ink">Quantity</div>
          <div className="flex items-center border border-stitch-border rounded-full overflow-hidden bg-white">
            <button
              type="button"
              onClick={(e) => {
                setQuantity(Math.max(1, quantity - 1));
                const label = e.currentTarget.parentNode?.querySelector('.quantity-label');
                if (label) {
                  animate(label, {
                    scale: [1, 1.15, 1],
                    duration: 200,
                    easing: "easeOutQuad"
                  });
                }
              }}
              className="px-3.5 py-1.5 text-stitch-ink hover:bg-stitch-cream transition-colors text-sm font-medium cursor-pointer"
            >
              −
            </button>
            <span className="quantity-label px-4 py-1 text-sm font-semibold text-stitch-ink inline-block">
              {quantity}
            </span>
            <button
              type="button"
              onClick={(e) => {
                setQuantity(quantity + 1);
                const label = e.currentTarget.parentNode?.querySelector('.quantity-label');
                if (label) {
                  animate(label, {
                    scale: [1, 1.15, 1],
                    duration: 200,
                    easing: "easeOutQuad"
                  });
                }
              }}
              className="px-3.5 py-1.5 text-stitch-ink hover:bg-stitch-cream transition-colors text-sm font-medium cursor-pointer"
            >
              +
            </button>
          </div>
        </div>

        {/* Price Breakdown */}
        <div className="bg-stitch-cream rounded-xl p-4 text-sm space-y-1.5">
          <div className="flex justify-between text-stitch-muted text-xs">
            <span>Unit Price</span>
            <span>₹{unitPrice.toLocaleString("en-IN")}</span>
          </div>
          <div className="flex justify-between text-stitch-muted text-xs">
            <span>Quantity</span>
            <span>{quantity}</span>
          </div>
          <div className="flex justify-between pt-2 border-t border-stitch-border/60 text-base font-semibold text-stitch-ink">
            <span>Total</span>
            <span className="text-stitch-gold-dark">
              ₹{totalPrice.toLocaleString("en-IN")}
            </span>
          </div>
        </div>

        {/* Submit Button */}
        <button
          type="button"
          onClick={handleCheckout}
          disabled={authLoading || (product.template !== null && !selectedProfileId && isAuthenticated)}
          className="w-full rounded-full bg-stitch-ink text-white py-4 text-sm font-medium transition-all hover:bg-stitch-gold-dark hover:-translate-y-0.5 hover:shadow-lg disabled:opacity-50 disabled:-translate-y-0 cursor-pointer"
        >
          {!isAuthenticated
            ? "Log In to Order"
            : product.template && !selectedProfileId
              ? "Select Measurements First"
              : `Order Now · ₹${totalPrice.toLocaleString("en-IN")}`}
        </button>
      </div>

      {/* Inline Measurement Modal */}
      {isModalOpen && product.template && (
        <MeasurementModal
          template={product.template}
          onClose={() => setIsModalOpen(false)}
          onSuccess={async (newProfileId) => {
            setIsModalOpen(false);
            await fetchProfiles(newProfileId);
          }}
        />
      )}
    </div>
  );
}

function MeasurementModal({
  template,
  onClose,
  onSuccess,
}: {
  template: NonNullable<Product["template"]>;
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
        className="relative bg-stitch-surface border border-stitch-border rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto z-10 flex flex-col p-6 opacity-0"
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

"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/providers/AuthProvider";
import { SiteShell } from "@/components/layout/SiteShell";
import { AddressForm } from "@/components/checkout/AddressForm";
import { toast } from "sonner";
import { animate } from "animejs";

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

interface MeasurementProfile {
  id: string;
  profileName: string;
  isDefault: boolean;
  template: { name: string; unit: string };
}

interface UploadedFile {
  tempId: string;
  file: File;
  name: string;
  status: "uploading" | "success" | "error";
  publicUrl?: string;
  mediaId?: string;
  previewUrl: string;
}

interface FabricOption {
  id: string;
  name: string;
  description: string;
  pricePerMeter: number;
  specifications: string;
  colorName: string;
  colorHex: string;
}

const PREDEFINED_FABRICS: FabricOption[] = [
  {
    id: "fabric-1",
    name: "Organic Handloom Cotton",
    description: "Breathable, pure hand-loomed Indian cotton. Perfect for daily luxury wear.",
    pricePerMeter: 350,
    specifications: "100% Cotton, 120 GSM, Soft Ivory",
    colorName: "Soft Ivory",
    colorHex: "#FDFBF7",
  },
  {
    id: "fabric-2",
    name: "Belgian Flax Linen",
    description: "Premium European flax fibers. Beautiful slub texture and cool wearability.",
    pricePerMeter: 600,
    specifications: "100% Linen, 180 GSM, Sage Green",
    colorName: "Sage Green",
    colorHex: "#8F9779",
  },
  {
    id: "fabric-3",
    name: "Banarasi Brocade Silk",
    description: "Ornate traditional silk woven with fine gold zari threads. Elegant & heavy drape.",
    pricePerMeter: 950,
    specifications: "Pure Silk & Zari, 220 GSM, Ruby Gold",
    colorName: "Ruby Gold",
    colorHex: "#A11C2E",
  },
  {
    id: "fabric-4",
    name: "Premium Pashmina Wool",
    description: "Ultra-fine Himalayan cashmere wool blend. Extremely soft, lightweight warmth.",
    pricePerMeter: 1400,
    specifications: "70% Pashmina 30% Silk, Camel Brown",
    colorName: "Camel Brown",
    colorHex: "#C19A6B",
  },
  {
    id: "fabric-5",
    name: "Soft Chanderi Silk-Cotton",
    description: "Chanderi weave blending sheer cotton comfort with luxury silk lustre.",
    pricePerMeter: 450,
    specifications: "60% Silk 40% Cotton, Lavender Mist",
    colorName: "Lavender Mist",
    colorHex: "#E6E6FA",
  },
];

function FilePreviewCard({
  file,
  index,
  onRemove,
}: {
  file: UploadedFile;
  index: number;
  onRemove: (tempId: string) => void;
}) {
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (cardRef.current) {
      animate(cardRef.current, {
        scale: [0.8, 1],
        opacity: [0, 1],
        duration: 500,
        delay: index * 60,
        easing: "easeOutBack",
      });
    }
  }, [index]);

  return (
    <div
      ref={cardRef}
      className="relative aspect-square rounded-lg border border-stitch-border overflow-hidden bg-stitch-cream/20 group opacity-0"
    >
      <img src={file.previewUrl} alt={file.name} className="w-full h-full object-cover" />
      {file.status === "uploading" && (
        <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center">
          <div className="w-6 h-6 border-2 border-stitch-gold border-t-transparent rounded-full animate-spin mb-1" />
          <span className="text-[10px] text-white font-medium">Uploading</span>
        </div>
      )}
      {file.status === "error" && (
        <div className="absolute inset-0 bg-red-500/20 flex flex-col items-center justify-center p-2 text-center">
          <span className="text-xs text-red-600 font-bold bg-white/90 rounded px-1.5 py-0.5">Fail</span>
        </div>
      )}
      <button
        type="button"
        onClick={() => onRemove(file.tempId)}
        className="absolute top-1.5 right-1.5 bg-black/60 text-white rounded-full p-1 hover:bg-black transition-colors opacity-80 group-hover:opacity-100 cursor-pointer"
        title="Remove photo"
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
          <path
            fillRule="evenodd"
            d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
            clipRule="evenodd"
          />
        </svg>
      </button>
    </div>
  );
}

export function CustomDesignsClient() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading } = useAuth();

  // Form Steps: 1 = Inspiration, 2 = Fabric, 3 = Fit & Address
  const [step, setStep] = useState(1);

  // Form Data State
  const [itemType, setItemType] = useState("");
  const [description, setDescription] = useState("");
  const [fabricSource, setFabricSource] = useState<"CUSTOMER" | "STITCHIT">("STITCHIT");
  const [selectedFabric, setSelectedFabric] = useState<string>("fabric-1");

  // Fetch States
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddress, setSelectedAddress] = useState<string | null>(null);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [addressesLoading, setAddressesLoading] = useState(true);

  const [measurementProfiles, setMeasurementProfiles] = useState<MeasurementProfile[]>([]);
  const [selectedProfile, setSelectedProfile] = useState<string | null>(null);
  const [profilesLoading, setProfilesLoading] = useState(true);

  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);

  const fetchAddresses = useCallback(async () => {
    setAddressesLoading(true);
    try {
      const res = await fetch("/api/v1/me/addresses", { credentials: "include" });
      if (res.ok) {
        const data = await res.json();
        if (data.success) {
          setAddresses(data.data);
          setSelectedAddress((prev) => {
            if (prev) return prev;
            const defaultAddr = data.data.find((a: Address) => a.isDefault);
            if (defaultAddr) return defaultAddr.id;
            if (data.data.length > 0) return data.data[0].id;
            return null;
          });
        }
      }
    } catch {
      toast.error("Failed to load saved addresses");
    } finally {
      setAddressesLoading(false);
    }
  }, []);

  const fetchMeasurementProfiles = useCallback(async () => {
    setProfilesLoading(true);
    try {
      const res = await fetch("/api/v1/me/measurements", { credentials: "include" });
      if (res.ok) {
        const data = await res.json();
        if (data.success) {
          setMeasurementProfiles(data.data);
          setSelectedProfile((prev) => {
            if (prev) return prev;
            const defaultProf = data.data.find((p: MeasurementProfile) => p.isDefault);
            if (defaultProf) return defaultProf.id;
            if (data.data.length > 0) return data.data[0].id;
            return null;
          });
        }
      }
    } catch {
      toast.error("Failed to load measurement profiles");
    } finally {
      setProfilesLoading(false);
    }
  }, []);

  const hasFetched = useRef(false);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push(`/login?redirect=/custom-designs`);
      return;
    }
    if (isAuthenticated && !hasFetched.current) {
      hasFetched.current = true;
      fetchAddresses();
      fetchMeasurementProfiles();
    }
  }, [isAuthenticated, authLoading, router, fetchAddresses, fetchMeasurementProfiles]);

  // File uploading handler
  const uploadFile = async (tempId: string, file: File) => {
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/v1/upload", {
        method: "POST",
        body: formData,
      });
      const result = await res.json();

      if (res.ok && result.success) {
        setUploadedFiles((prev) =>
          prev.map((f) =>
            f.tempId === tempId
              ? {
                  ...f,
                  status: "success",
                  mediaId: result.data.id,
                  publicUrl: result.data.publicUrl,
                }
              : f
          )
        );
      } else {
        setUploadedFiles((prev) =>
          prev.map((f) => (f.tempId === tempId ? { ...f, status: "error" } : f))
        );
        toast.error(result.error?.message || `Failed to upload ${file.name}`);
      }
    } catch {
      setUploadedFiles((prev) =>
        prev.map((f) => (f.tempId === tempId ? { ...f, status: "error" } : f))
      );
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files);
    }
  };

  const handleFiles = (files: FileList) => {
    const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/jpg"];
    Array.from(files).forEach((file) => {
      if (!allowedTypes.includes(file.type)) {
        toast.error(`${file.name} is not a valid image. (JPEG, PNG, WEBP, GIF only)`);
        return;
      }
      const tempId = Math.random().toString(36).substring(2, 9);
      const previewUrl = URL.createObjectURL(file);
      const newUploadedFile: UploadedFile = {
        tempId,
        file,
        name: file.name,
        status: "uploading",
        previewUrl,
      };
      setUploadedFiles((prev) => [...prev, newUploadedFile]);
      uploadFile(tempId, file);
    });
  };

  const removeFile = (tempId: string) => {
    setUploadedFiles((prev) => {
      const fileToClear = prev.find((f) => f.tempId === tempId);
      if (fileToClear) URL.revokeObjectURL(fileToClear.previewUrl);
      return prev.filter((f) => f.tempId !== tempId);
    });
  };

  // Navigating between steps with smooth transitions
  const nextStep = () => {
    if (step === 1) {
      if (!itemType.trim()) {
        toast.error("Please specify what you want us to stitch.");
        return;
      }
      if (!description.trim()) {
        toast.error("Please add details about your requirements.");
        return;
      }
      const successUploads = uploadedFiles.filter((f) => f.status === "success" && f.mediaId);
      if (successUploads.length === 0) {
        toast.error("Please upload at least one sketch or inspiration photo.");
        return;
      }
    }
    animateStepChange(step + 1);
  };

  const prevStep = () => {
    animateStepChange(step - 1);
  };

  const animateStepChange = (newStep: number) => {
    if (containerRef.current) {
      animate(containerRef.current, {
        opacity: [1, 0],
        translateY: [0, -10],
        duration: 200,
        easing: "easeInQuad",
        onComplete: () => {
          setStep(newStep);
          animate(containerRef.current!, {
            opacity: [0, 1],
            translateY: [10, 0],
            duration: 350,
            easing: "easeOutQuad",
          });
        },
      });
    } else {
      setStep(newStep);
    }
  };

  const handleSubmit = async () => {
    if (!selectedAddress) {
      toast.error("Please select a pick-up and delivery address.");
      return;
    }

    setSubmitting(true);
    const mediaIds = uploadedFiles
      .filter((f) => f.status === "success" && f.mediaId)
      .map((f) => f.mediaId as string);

    const selectedFabricObj = PREDEFINED_FABRICS.find((f) => f.id === selectedFabric);

    const payload = {
      fabricSource,
      selectedFabricName: fabricSource === "STITCHIT" ? selectedFabricObj?.name : null,
      itemType,
      description,
      addressId: selectedAddress,
      photos: mediaIds,
      measurementProfileId: selectedProfile,
      paymentMethod: "cod", // Cash on Delivery default for custom design requests
    };

    try {
      const res = await fetch("/api/v1/orders/custom-design", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const result = await res.json();
      if (res.ok && result.success) {
        toast.success("Custom Design Request submitted successfully!");
        router.push("/orders");
      } else {
        toast.error(result.error?.message || "Failed to submit request.");
      }
    } catch {
      toast.error("Network error submitting request. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading) {
    return (
      <SiteShell>
        <div className="min-h-[60vh] flex items-center justify-center">
          <div className="w-10 h-10 border-4 border-stitch-gold border-t-transparent rounded-full animate-spin" />
        </div>
      </SiteShell>
    );
  }

  return (
    <SiteShell>
      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="text-center mb-10">
          <h1 className="font-serif text-3xl md:text-4xl text-stitch-dark font-medium mb-3">
            Design Your Custom Outfit
          </h1>
          <p className="text-stitch-dark/70 text-sm max-w-xl mx-auto">
            Share your design sketch, select luxury fabrics, and get a handcrafted outfit tailored to your measurements.
          </p>
        </div>

        {/* Form Steps Progress */}
        <div className="relative flex justify-between items-center max-w-md mx-auto mb-12">
          <div className="absolute left-0 right-0 h-0.5 bg-stitch-border/50 z-0" />
          <div
            className="absolute left-0 h-0.5 bg-stitch-gold z-0 transition-all duration-300"
            style={{ width: `${((step - 1) / 2) * 100}%` }}
          />

          {[1, 2, 3].map((s) => (
            <button
              key={s}
              onClick={() => s < step && animateStepChange(s)}
              disabled={s >= step}
              className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold text-sm z-10 border-2 transition-all duration-300 ${
                s === step
                  ? "bg-stitch-gold text-white border-stitch-gold shadow-[0_0_12px_rgba(212,175,55,0.4)]"
                  : s < step
                  ? "bg-white text-stitch-gold border-stitch-gold cursor-pointer"
                  : "bg-white text-stitch-dark/30 border-stitch-border cursor-not-allowed"
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        {/* Step Container */}
        <div
          ref={containerRef}
          className="bg-white/80 dark:bg-stitch-cream/5 border border-stitch-border rounded-xl shadow-sm p-6 md:p-8 backdrop-blur-md transition-colors duration-300 shadow-gold-glow"

        >
          {/* STEP 1: Inspiration & Specifications */}
          {step === 1 && (
            <div>
              <h2 className="font-serif text-xl text-stitch-dark mb-6 border-b border-stitch-border pb-3">
                1. Inspiration & Outfit Specs
              </h2>

              <div className="space-y-6">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stitch-dark/60 mb-2">
                    Garment Type *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Traditional Anarkali Suite, Designer Sherwani, Velvet Blouse"
                    value={itemType}
                    onChange={(e) => setItemType(e.target.value)}
                    className="w-full px-4 py-3 rounded-lg border border-stitch-border focus:border-stitch-gold focus:outline-none transition-colors text-stitch-dark bg-stitch-cream/10"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stitch-dark/60 mb-2">
                    Customization Details & Styling Request *
                  </label>
                  <textarea
                    rows={4}
                    placeholder="Explain neckline cuts, sleeve styles, embroidery density, or other custom stitching details..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full px-4 py-3 rounded-lg border border-stitch-border focus:border-stitch-gold focus:outline-none transition-colors text-stitch-dark bg-stitch-cream/10"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stitch-dark/60 mb-2">
                    Upload Design Sketches / Reference Images *
                  </label>

                  <div
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    className={`border-2 border-dashed rounded-lg p-8 flex flex-col items-center justify-center transition-all ${
                      isDragging
                        ? "border-stitch-gold bg-stitch-cream/30"
                        : "border-stitch-border bg-stitch-cream/10 hover:border-stitch-gold/60"
                    }`}
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-10 w-10 text-stitch-gold/70 mb-3"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.5}
                        d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                      />
                    </svg>
                    <p className="text-sm font-medium text-stitch-dark mb-1">
                      Drag & drop your sketches here, or{" "}
                      <label className="text-stitch-gold underline cursor-pointer hover:text-stitch-gold/80">
                        browse files
                        <input
                          type="file"
                          multiple
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => e.target.files && handleFiles(e.target.files)}
                        />
                      </label>
                    </p>
                    <p className="text-xs text-stitch-dark/50">Supports JPEG, PNG, WEBP up to 5MB</p>
                  </div>

                  {uploadedFiles.length > 0 && (
                    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3 mt-4">
                      {uploadedFiles.map((file, idx) => (
                        <FilePreviewCard
                          key={file.tempId}
                          file={file}
                          index={idx}
                          onRemove={removeFile}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex justify-end mt-8 border-t border-stitch-border pt-5">
                <button
                  type="button"
                  onClick={nextStep}
                  className="px-6 py-3 bg-stitch-gold text-white font-medium rounded-lg hover:bg-stitch-gold/90 transition-colors cursor-pointer shadow-sm"
                >
                  Continue to Fabric Selection
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: Fabric Selection */}
          {step === 2 && (
            <div>
              <h2 className="font-serif text-xl text-stitch-dark mb-6 border-b border-stitch-border pb-3">
                2. Fabric Selection
              </h2>

              <div className="mb-8">
                <label className="block text-xs font-semibold uppercase tracking-wider text-stitch-dark/60 mb-3">
                  How will you get fabric?
                </label>
                <div className="grid grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={() => setFabricSource("STITCHIT")}
                    className={`p-4 rounded-lg border text-left transition-all flex items-center justify-between cursor-pointer ${
                      fabricSource === "STITCHIT"
                        ? "border-stitch-gold bg-stitch-cream/20 ring-1 ring-stitch-gold"
                        : "border-stitch-border hover:border-stitch-gold/40"
                    }`}
                  >
                    <div>
                      <h4 className="font-semibold text-sm text-stitch-dark">Use StitchIT Fabric</h4>
                      <p className="text-xs text-stitch-dark/60 mt-0.5">Choose from our premium catalog</p>
                    </div>
                    {fabricSource === "STITCHIT" && (
                      <span className="w-5 h-5 rounded-full bg-stitch-gold flex items-center justify-center text-white text-xs">✓</span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setFabricSource("CUSTOMER")}
                    className={`p-4 rounded-lg border text-left transition-all flex items-center justify-between cursor-pointer ${
                      fabricSource === "CUSTOMER"
                        ? "border-stitch-gold bg-stitch-cream/20 ring-1 ring-stitch-gold"
                        : "border-stitch-border hover:border-stitch-gold/40"
                    }`}
                  >
                    <div>
                      <h4 className="font-semibold text-sm text-stitch-dark">Provide Own Fabric</h4>
                      <p className="text-xs text-stitch-dark/60 mt-0.5">We will schedule a pick-up</p>
                    </div>
                    {fabricSource === "CUSTOMER" && (
                      <span className="w-5 h-5 rounded-full bg-stitch-gold flex items-center justify-center text-white text-xs">✓</span>
                    )}
                  </button>
                </div>
              </div>

              {fabricSource === "STITCHIT" ? (
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stitch-dark/60 mb-3">
                    Predefined Fabrics Catalog
                  </label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {PREDEFINED_FABRICS.map((fabric) => (
                      <div
                        key={fabric.id}
                        onClick={() => setSelectedFabric(fabric.id)}
                        className={`p-4 rounded-lg border text-left transition-all flex flex-col justify-between cursor-pointer ${
                          selectedFabric === fabric.id
                            ? "border-stitch-gold bg-stitch-cream/20 ring-1 ring-stitch-gold"
                            : "border-stitch-border hover:border-stitch-gold/40"
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between">
                            <h4 className="font-bold text-sm text-stitch-dark">{fabric.name}</h4>
                            <span className="text-xs font-semibold text-stitch-gold bg-stitch-gold/10 px-2 py-0.5 rounded">
                              ₹{fabric.pricePerMeter}/mtr
                            </span>
                          </div>
                          <p className="text-xs text-stitch-dark/70 mt-1.5 leading-relaxed">
                            {fabric.description}
                          </p>
                        </div>
                        <div className="mt-4 flex items-center justify-between border-t border-stitch-border/60 pt-3">
                          <span className="text-[10px] uppercase font-semibold tracking-wider text-stitch-dark/50">
                            {fabric.specifications}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs text-stitch-dark/70">{fabric.colorName}</span>
                            <span
                              className="w-3.5 h-3.5 rounded-full border border-stitch-border"
                              style={{ backgroundColor: fabric.colorHex }}
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="p-5 rounded-lg border border-stitch-border bg-stitch-cream/10 text-center">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-stitch-gold mx-auto mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19.5 12c0-1.232-.046-2.453-.138-3.662a4.006 4.006 0 00-3.7-3.7 48.656 48.656 0 00-7.324 0 4.006 4.006 0 00-3.7 3.7c-.017.22-.032.441-.046.662M19.5 12l3-3m-3 3l-3-3M3 12c0 1.232.046 2.453.138 3.662a4.006 4.006 0 003.7 3.7 48.656 48.656 0 007.324 0 4.006 4.006 0 003.7-3.7c.017-.22.032-.441.046-.662M3 12l-3 3m3-3l3 3M12 3v18" />
                  </svg>
                  <h4 className="font-semibold text-sm text-stitch-dark">Fabric Pickup Handoff</h4>
                  <p className="text-xs text-stitch-dark/70 mt-1 max-w-md mx-auto">
                    Upon submitting your request, a courier pickup for your fabric will be scheduled from the address provided. Please place the fabric in a secure envelope.
                  </p>
                </div>
              )}

              <div className="flex justify-between mt-8 border-t border-stitch-border pt-5">
                <button
                  type="button"
                  onClick={prevStep}
                  className="px-5 py-3 border border-stitch-border text-stitch-dark font-medium rounded-lg hover:bg-stitch-cream/20 transition-colors cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={nextStep}
                  className="px-6 py-3 bg-stitch-gold text-white font-medium rounded-lg hover:bg-stitch-gold/90 transition-colors cursor-pointer"
                >
                  Continue to Measurement & Delivery
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: Fit & Address */}
          {step === 3 && (
            <div>
              <h2 className="font-serif text-xl text-stitch-dark mb-6 border-b border-stitch-border pb-3">
                3. Fit Profile & Pick-up Address
              </h2>

              <div className="space-y-8">
                {/* Fits */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-stitch-dark/60">
                      Select Measurement Profile (Optional)
                    </label>
                    <button
                      type="button"
                      onClick={() => router.push("/measurements")}
                      className="text-xs text-stitch-gold hover:underline cursor-pointer"
                    >
                      + Create New Profile
                    </button>
                  </div>

                  {profilesLoading ? (
                    <div className="h-10 w-full bg-stitch-cream/20 animate-pulse rounded-lg border border-stitch-border" />
                  ) : measurementProfiles.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {measurementProfiles.map((prof) => (
                        <div
                          key={prof.id}
                          onClick={() => setSelectedProfile(prof.id)}
                          className={`p-3 rounded-lg border text-left cursor-pointer transition-all flex items-center justify-between ${
                            selectedProfile === prof.id
                              ? "border-stitch-gold bg-stitch-cream/20"
                              : "border-stitch-border hover:border-stitch-gold/30"
                          }`}
                        >
                          <div>
                            <span className="font-semibold text-sm text-stitch-dark">{prof.profileName}</span>
                            <span className="text-[10px] text-stitch-dark/50 block mt-0.5 uppercase tracking-wide">
                              {prof.template.name} ({prof.template.unit})
                            </span>
                          </div>
                          {selectedProfile === prof.id && (
                            <span className="w-4 h-4 rounded-full bg-stitch-gold flex items-center justify-center text-white text-[10px]">✓</span>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-4 rounded-lg border border-stitch-border text-center">
                      <p className="text-xs text-stitch-dark/60 mb-2">No saved measurement profiles found.</p>
                      <button
                        type="button"
                        onClick={() => router.push("/measurements")}
                        className="text-xs text-white bg-stitch-gold px-3 py-1.5 rounded-md hover:bg-stitch-gold/90 transition-colors"
                      >
                        Add Measurement Profile
                      </button>
                    </div>
                  )}
                </div>

                {/* Addresses */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-stitch-dark/60">
                      Pick-up & Delivery Address *
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowAddressForm(!showAddressForm)}
                      className="text-xs text-stitch-gold hover:underline cursor-pointer"
                    >
                      {showAddressForm ? "Cancel Add" : "+ Add New Address"}
                    </button>
                  </div>

                  {showAddressForm && (
                    <div className="p-4 rounded-lg border border-stitch-border mb-4 bg-stitch-cream/5">
                      <AddressForm
                        onSuccess={() => {
                          setShowAddressForm(false);
                          fetchAddresses();
                        }}
                        onCancel={() => setShowAddressForm(false)}
                      />
                    </div>
                  )}

                  {addressesLoading ? (
                    <div className="h-20 w-full bg-stitch-cream/20 animate-pulse rounded-lg border border-stitch-border" />
                  ) : addresses.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {addresses.map((addr) => (
                        <div
                          key={addr.id}
                          onClick={() => setSelectedAddress(addr.id)}
                          className={`p-3.5 rounded-lg border text-left cursor-pointer transition-all flex flex-col justify-between ${
                            selectedAddress === addr.id
                              ? "border-stitch-gold bg-stitch-cream/20 shadow-sm"
                              : "border-stitch-border hover:border-stitch-gold/30"
                          }`}
                        >
                          <div>
                            <div className="flex justify-between items-center mb-1">
                              <span className="font-bold text-sm text-stitch-dark">{addr.recipientName}</span>
                              <span className="text-[9px] uppercase font-semibold text-stitch-gold bg-stitch-gold/10 px-1.5 py-0.5 rounded">
                                {addr.label}
                              </span>
                            </div>
                            <p className="text-xs text-stitch-dark/70 leading-relaxed">
                              {addr.line1}, {addr.line2 && `${addr.line2}, `}
                              {addr.city}, {addr.state} - {addr.pincode}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-6 border border-dashed border-stitch-border rounded-lg text-center bg-stitch-cream/10">
                      <p className="text-sm text-stitch-dark/70 mb-3">You don't have any saved addresses.</p>
                      <button
                        type="button"
                        onClick={() => setShowAddressForm(true)}
                        className="px-4 py-2 border border-stitch-gold text-stitch-gold font-medium rounded-lg hover:bg-stitch-cream/20 transition-colors"
                      >
                        Create Your First Address
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex justify-between mt-10 border-t border-stitch-border pt-5">
                <button
                  type="button"
                  onClick={prevStep}
                  className="px-5 py-3 border border-stitch-border text-stitch-dark font-medium rounded-lg hover:bg-stitch-cream/20 transition-colors cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={submitting}
                  className="px-8 py-3 bg-stitch-gold text-white font-medium rounded-lg hover:bg-stitch-gold/90 transition-colors cursor-pointer shadow-sm disabled:bg-stitch-gold/50 flex items-center gap-2"
                >
                  {submitting ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Submitting Request...
                    </>
                  ) : (
                    "Submit Custom Design Request"
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </SiteShell>
  );
}

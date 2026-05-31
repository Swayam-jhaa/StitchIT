"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/providers/AuthProvider";
import { SiteShell } from "@/components/layout/SiteShell";
import { AddressForm } from "@/components/checkout/AddressForm";
import { toast } from "sonner";
import { AnimatedContainer } from "@/components/ui/AnimatedContainer";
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

interface UploadedFile {
  tempId: string;
  file: File;
  name: string;
  status: "uploading" | "success" | "error";
  publicUrl?: string;
  mediaId?: string;
  previewUrl: string;
}

type ServiceType = "alteration" | "repair";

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
      <img
        src={file.previewUrl}
        alt={file.name}
        className="w-full h-full object-cover"
      />
      
      {/* Loading overlay */}
      {file.status === "uploading" && (
        <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center">
          <div className="w-6 h-6 border-2 border-stitch-gold border-t-transparent rounded-full animate-spin mb-1" />
          <span className="text-[10px] text-white font-medium">Uploading</span>
        </div>
      )}

      {/* Error state */}
      {file.status === "error" && (
        <div className="absolute inset-0 bg-red-500/20 flex flex-col items-center justify-center p-2 text-center">
          <span className="text-xs text-red-600 font-bold bg-white/90 rounded px-1.5 py-0.5">
            Fail
          </span>
        </div>
      )}

      {/* Delete button */}
      <button
        type="button"
        onClick={() => onRemove(file.tempId)}
        className="absolute top-1.5 right-1.5 bg-black/60 text-white rounded-full p-1 hover:bg-black transition-colors opacity-80 group-hover:opacity-100 cursor-pointer"
        title="Remove photo"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="h-3.5 w-3.5"
          viewBox="0 0 20 20"
          fill="currentColor"
        >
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

export function AlterationsClient() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading } = useAuth();

  // Form State
  const [serviceType, setServiceType] = useState<ServiceType>("alteration");
  const [itemType, setItemType] = useState("");
  const [issueType, setIssueType] = useState("");
  const [description, setDescription] = useState("");
  
  // Addresses State
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddress, setSelectedAddress] = useState<string | null>(null);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [addressesLoading, setAddressesLoading] = useState(true);

  // Uploads State
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);

  // Request Submission State
  const [submitting, setSubmitting] = useState(false);

  // Load addresses
  const fetchAddresses = useCallback(async () => {
    setAddressesLoading(true);
    try {
      const res = await fetch("/api/v1/me/addresses", {
        credentials: "include",
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success) {
          setAddresses(data.data);
          // Auto-select default address if none is currently selected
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

  const hasFetchedAddresses = useRef(false);

  // Auth Protection and address loading
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      // Save current path to return back after login
      router.push(`/login?redirect=/alterations`);
      return;
    }
    if (isAuthenticated && !hasFetchedAddresses.current) {
      hasFetchedAddresses.current = true;
      fetchAddresses();
    }
  }, [isAuthenticated, authLoading, router, fetchAddresses]);

  // Handle single file upload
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
          prev.map((f) =>
            f.tempId === tempId ? { ...f, status: "error" } : f
          )
        );
        toast.error(result.error?.message || `Failed to upload ${file.name}`);
      }
    } catch {
      setUploadedFiles((prev) =>
        prev.map((f) => (f.tempId === tempId ? { ...f, status: "error" } : f))
      );
      toast.error(`Network error uploading ${file.name}`);
    }
  };

  // Process selected/dropped files
  const handleFiles = (files: FileList) => {
    const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/jpg"];
    
    Array.from(files).forEach((file) => {
      if (!allowedTypes.includes(file.type)) {
        toast.error(`${file.name} is not a valid image format. (Allowed: JPEG, PNG, WEBP, GIF)`);
        return;
      }

      // Generate a temporary item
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

  // Drag and drop handlers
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

  const removeFile = (tempId: string) => {
    setUploadedFiles((prev) => {
      const fileToClear = prev.find((f) => f.tempId === tempId);
      if (fileToClear) {
        URL.revokeObjectURL(fileToClear.previewUrl);
      }
      return prev.filter((f) => f.tempId !== tempId);
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isAuthenticated) return;

    if (!itemType.trim()) {
      toast.error("Please enter the garment/item type.");
      return;
    }
    if (!issueType.trim()) {
      toast.error("Please specify the issue.");
      return;
    }
    if (!description.trim()) {
      toast.error("Please provide a description of the request.");
      return;
    }
    if (!selectedAddress) {
      toast.error("Please select a pick-up/delivery address.");
      return;
    }

    const successfulUploads = uploadedFiles.filter((f) => f.status === "success" && f.mediaId);
    if (successfulUploads.length === 0) {
      toast.error("Please upload at least one photo of the garment/issue.");
      return;
    }

    setSubmitting(true);

    try {
      const payload = {
        serviceType,
        itemType: itemType.trim(),
        issueType: issueType.trim(),
        description: description.trim(),
        addressId: selectedAddress,
        paymentMethod: "cod",
        photos: successfulUploads.map((f) => f.mediaId),
      };

      const res = await fetch("/api/v1/orders/service-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        toast.success("Service request submitted successfully!");
        router.push(
          `/alterations/success?orderId=${data.data.id}&orderNumber=${data.data.orderNumber}&serviceType=${serviceType}&itemType=${encodeURIComponent(itemType)}&issueType=${encodeURIComponent(issueType)}`
        );
      } else {
        toast.error(data.error?.message || "Failed to submit request");
      }
    } catch {
      toast.error("A network error occurred while submitting your request");
    } finally {
      setSubmitting(false);
    }
  };

  const handleServiceTypeChange = (type: ServiceType) => {
    setServiceType(type);
    animate(`#service-type-${type}`, {
      scale: [1, 0.96, 1.03, 1],
      duration: 400,
      easing: "easeOutBack",
    });
  };

  const handleAddressSelect = (id: string) => {
    setSelectedAddress(id);
    animate(`#address-card-${id}`, {
      scale: [1, 0.97, 1.03, 1],
      duration: 450,
      easing: "easeOutBack",
    });
  };

  const isUploading = uploadedFiles.some((f) => f.status === "uploading");
  const hasSuccessfulUploads = uploadedFiles.some((f) => f.status === "success");
  const isFormValid =
    itemType.trim().length > 0 &&
    issueType.trim().length > 0 &&
    description.trim().length > 0 &&
    selectedAddress !== null &&
    hasSuccessfulUploads &&
    !isUploading;

  if (authLoading) {
    return (
      <SiteShell>
        <div className="min-h-[60vh] flex items-center justify-center">
          <div className="text-center">
            <div className="w-10 h-10 border-4 border-stitch-gold border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-sm text-stitch-muted font-medium">Checking authentication...</p>
          </div>
        </div>
      </SiteShell>
    );
  }

  if (!isAuthenticated) {
    return null; // Will redirect in useEffect
  }

  const inputClass =
    "w-full rounded-xl border border-stitch-border bg-white px-4 py-3.5 text-sm text-stitch-ink placeholder:text-stitch-muted/50 focus:outline-none focus:ring-2 focus:ring-stitch-gold/20 focus:border-stitch-gold transition-all duration-200";

  return (
    <SiteShell>
      <div className="bg-stitch-surface min-h-screen py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto">
          {/* Breadcrumb & Header */}
          <AnimatedContainer type="fade-up" delay={100} triggerOnScroll={false}>
            <nav className="flex items-center gap-2 text-xs font-medium text-stitch-muted mb-6">
              <span className="hover:text-stitch-ink transition-colors cursor-pointer" onClick={() => router.push("/")}>
                Home
              </span>
              <span>/</span>
              <span className="text-stitch-gold">Alterations & Repair</span>
            </nav>

            <div className="text-center md:text-left mb-8">
              <h1 className="font-heading text-3xl md:text-4xl font-semibold text-stitch-ink tracking-tight mb-2">
                Alterations & Repair
              </h1>
              <p className="text-stitch-muted text-sm md:text-base max-w-xl">
                Give your favorite garments the perfect fit or restore them to their former glory. Fill out the details below to request a custom quote.
              </p>
            </div>
          </AnimatedContainer>

          <div className="space-y-8">
            {/* 1. Service Type Card Selection */}
            <AnimatedContainer type="fade-up" delay={200} triggerOnScroll={false}>
              <div className="bg-white border border-stitch-border rounded-2xl p-6 shadow-xs">
                <h3 className="text-base font-semibold text-stitch-ink mb-4 flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-stitch-gold/10 text-stitch-gold flex items-center justify-center text-xs font-bold">1</span>
                  Select Service Type
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <button
                    type="button"
                    id="service-type-alteration"
                    onClick={() => handleServiceTypeChange("alteration")}
                    className={`flex flex-col text-left p-5 rounded-xl border-2 transition-all cursor-pointer ${
                      serviceType === "alteration"
                        ? "border-stitch-gold bg-stitch-gold/5 ring-1 ring-stitch-gold/25"
                        : "border-stitch-border bg-white hover:border-stitch-muted/40"
                    }`}
                  >
                    <span className="text-sm font-semibold text-stitch-ink flex items-center gap-2 mb-1">
                      ✂️ Alteration
                    </span>
                    <span className="text-xs text-stitch-muted leading-relaxed">
                      Adjust the fit, length, or styling of your garments (e.g., sleeve shortening, waist tapering, custom hemming).
                    </span>
                  </button>

                  <button
                    type="button"
                    id="service-type-repair"
                    onClick={() => handleServiceTypeChange("repair")}
                    className={`flex flex-col text-left p-5 rounded-xl border-2 transition-all cursor-pointer ${
                      serviceType === "repair"
                        ? "border-stitch-gold bg-stitch-gold/5 ring-1 ring-stitch-gold/25"
                        : "border-stitch-border bg-white hover:border-stitch-muted/40"
                    }`}
                  >
                    <span className="text-sm font-semibold text-stitch-ink flex items-center gap-2 mb-1">
                      🩹 Repair
                    </span>
                    <span className="text-xs text-stitch-muted leading-relaxed">
                      Fix damage or replace components to restore garments (e.g., zip replacements, button stitching, patching tears).
                    </span>
                  </button>
                </div>
              </div>
            </AnimatedContainer>

            {/* 2. Garment Details */}
            <AnimatedContainer type="fade-up" delay={300} triggerOnScroll={false}>
              <div className="bg-white border border-stitch-border rounded-2xl p-6 shadow-xs space-y-5">
                <h3 className="text-base font-semibold text-stitch-ink mb-2 flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-stitch-gold/10 text-stitch-gold flex items-center justify-center text-xs font-bold">2</span>
                  Garment & Issue Details
                </h3>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="itemType" className="block text-sm font-medium text-stitch-ink mb-1.5">
                      Garment / Item Type
                    </label>
                    <input
                      type="text"
                      id="itemType"
                      value={itemType}
                      onChange={(e) => setItemType(e.target.value)}
                      placeholder="e.g. Jeans, Cotton Shirt, Silk Dress"
                      className={inputClass}
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="issueType" className="block text-sm font-medium text-stitch-ink mb-1.5">
                      Specific Issue
                    </label>
                    <input
                      type="text"
                      id="issueType"
                      value={issueType}
                      onChange={(e) => setIssueType(e.target.value)}
                      placeholder={
                        serviceType === "alteration"
                          ? "e.g. Sleeve shortening, waist tightening"
                          : "e.g. Broken zipper, torn crotch, missing buttons"
                      }
                      className={inputClass}
                      required
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="description" className="block text-sm font-medium text-stitch-ink mb-1.5">
                    Detailed Description
                  </label>
                  <textarea
                    id="description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Please specify detailed instructions (e.g., shorten pants hem by exactly 2 inches, keep the original cuffs, match the thread color as closely as possible)."
                    rows={4}
                    className={`${inputClass} resize-none`}
                    required
                  />
                </div>
              </div>
            </AnimatedContainer>

            {/* 3. Photo Upload */}
            <AnimatedContainer type="fade-up" delay={400} triggerOnScroll={false}>
              <div className="bg-white border border-stitch-border rounded-2xl p-6 shadow-xs space-y-4">
                <h3 className="text-base font-semibold text-stitch-ink mb-1 flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-stitch-gold/10 text-stitch-gold flex items-center justify-center text-xs font-bold">3</span>
                  Upload Garment Photos
                </h3>
                <p className="text-xs text-stitch-muted leading-relaxed">
                  Please upload clear photos of your garment and the specific areas that require alteration or repair. This helps our tailors estimate a precise quote. At least one image is required.
                </p>

                {/* Drag and Drop Zone */}
                <div
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  className={`border-2 border-dashed rounded-xl p-8 text-center flex flex-col items-center justify-center transition-all cursor-pointer ${
                    isDragging
                      ? "border-stitch-gold bg-stitch-gold/5"
                      : "border-stitch-border bg-stitch-cream/10 hover:border-stitch-gold/50"
                  }`}
                  onClick={() => document.getElementById("file-input")?.click()}
                >
                  <input
                    type="file"
                    id="file-input"
                    multiple
                    accept="image/jpeg,image/png,image/webp,image/gif,image/jpg"
                    className="hidden"
                    onChange={(e) => e.target.files && handleFiles(e.target.files)}
                  />
                  
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-10 w-10 text-stitch-gold mb-3 animate-pulse"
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
                  <p className="text-sm font-medium text-stitch-ink">
                    Drag and drop your files here, or <span className="text-stitch-gold hover:underline font-semibold">browse</span>
                  </p>
                  <p className="text-xs text-stitch-muted mt-1.5">
                    Supports JPEG, PNG, WEBP, GIF (Max 10MB per file)
                  </p>
                </div>

                {/* Upload Previews List */}
                {uploadedFiles.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2">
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
            </AnimatedContainer>

            {/* 4. Pick-up / Delivery Address */}
            <AnimatedContainer type="fade-up" delay={500} triggerOnScroll={false}>
              <div className="bg-white border border-stitch-border rounded-2xl p-6 shadow-xs space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold text-stitch-ink flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-stitch-gold/10 text-stitch-gold flex items-center justify-center text-xs font-bold">4</span>
                    Pick-up & Delivery Address
                  </h3>

                  {!showAddressForm && (
                    <button
                      type="button"
                      onClick={() => setShowAddressForm(true)}
                      className="text-xs font-semibold text-stitch-gold hover:text-stitch-gold-dark hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      ➕ Add Address
                    </button>
                  )}
                </div>

                {showAddressForm ? (
                  <div className="border border-stitch-border/80 rounded-xl p-5 bg-stitch-cream/5 animate-in fade-in slide-in-from-top-1 duration-200">
                    <h4 className="text-sm font-semibold text-stitch-ink mb-4">New Address Details</h4>
                    <AddressForm
                      onSuccess={() => {
                        setShowAddressForm(false);
                        fetchAddresses();
                      }}
                      onCancel={() => setShowAddressForm(false)}
                    />
                  </div>
                ) : addressesLoading ? (
                  <div className="py-8 text-center">
                    <div className="w-6 h-6 border-2 border-stitch-gold border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                    <p className="text-xs text-stitch-muted">Loading your addresses...</p>
                  </div>
                ) : addresses.length === 0 ? (
                  <div className="border border-dashed border-stitch-border rounded-xl p-8 text-center bg-stitch-cream/5">
                    <p className="text-sm text-stitch-muted mb-4">You have no saved addresses.</p>
                    <button
                      type="button"
                      onClick={() => setShowAddressForm(true)}
                      className="inline-flex items-center gap-2 bg-stitch-ink-dark text-white rounded-full px-5 py-2 text-xs font-semibold hover:bg-stitch-gold-dark transition-all cursor-pointer shadow-xs"
                    >
                      Add Address Now
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {addresses.map((address) => (
                      <label
                        key={address.id}
                        id={`address-card-${address.id}`}
                        className={`relative flex flex-col p-4 rounded-xl border-2 transition-all cursor-pointer ${
                          selectedAddress === address.id
                            ? "border-stitch-gold bg-stitch-gold/5 ring-1 ring-stitch-gold/25"
                            : "border-stitch-border bg-white hover:border-stitch-muted/40"
                        }`}
                      >
                        <input
                          type="radio"
                          name="addressId"
                          value={address.id}
                          checked={selectedAddress === address.id}
                          onChange={() => handleAddressSelect(address.id)}
                          className="sr-only"
                        />
                        <div className="flex justify-between items-start mb-2">
                          <span className="text-xs font-bold tracking-wide uppercase px-2 py-0.5 rounded bg-stitch-cream text-stitch-ink">
                            {address.label}
                          </span>
                          {address.isDefault && (
                            <span className="text-[10px] text-stitch-gold font-bold uppercase tracking-wider">
                              Default
                            </span>
                          )}
                        </div>
                        <span className="text-sm font-semibold text-stitch-ink">
                          {address.recipientName}
                        </span>
                        <span className="text-xs text-stitch-muted mt-1 leading-relaxed">
                          {address.line1}
                          {address.line2 && `, ${address.line2}`}
                          <br />
                          {address.city}, {address.state} - {address.pincode}
                        </span>
                        <span className="text-xs text-stitch-muted mt-2 font-medium">
                          📞 {address.phone}
                        </span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            </AnimatedContainer>

            {/* Submit Action */}
            <AnimatedContainer type="fade-up" delay={600} triggerOnScroll={false}>
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-stitch-border">
                <div className="text-center sm:text-left">
                  <p className="text-xs text-stitch-muted leading-relaxed">
                    Upon submission, our team will review the request and get back with a custom quote.
                  </p>
                  <p className="text-xs text-stitch-muted">
                    No payment is required right now.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleSubmit}
                  id="submit-service-request"
                  disabled={!isFormValid || submitting}
                  className="w-full sm:w-auto rounded-full bg-stitch-ink-dark text-white px-8 py-3 text-sm font-semibold tracking-wide transition-all duration-200 hover:bg-stitch-gold hover:text-stitch-ink disabled:opacity-40 disabled:hover:bg-stitch-ink-dark disabled:hover:text-white disabled:cursor-not-allowed cursor-pointer shadow-xs flex items-center justify-center gap-2"
                >
                  {submitting ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Submitting...
                    </>
                  ) : (
                    "Submit Request"
                  )}
                </button>
              </div>
            </AnimatedContainer>
          </div>
        </div>
      </div>
    </SiteShell>
  );
}

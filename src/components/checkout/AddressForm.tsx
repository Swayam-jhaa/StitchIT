"use client";

import { useForm, type SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useState } from "react";
import { toast } from "sonner";

const addressSchema = z.object({
  label: z.string().min(1, "Label is required"),
  recipientName: z.string().min(1, "Recipient name is required"),
  phone: z.string().regex(/^\d{10,15}$/, "Valid phone number required"),
  line1: z.string().min(1, "Address line 1 is required"),
  line2: z.string().optional().nullable(),
  landmark: z.string().optional().nullable(),
  city: z.string().min(1, "City is required"),
  state: z.string().min(1, "State is required"),
  pincode: z.string().min(5).max(10, "Valid pincode required"),
  isDefault: z.boolean().default(false),
});
type AddressData = z.infer<typeof addressSchema>;

interface Props {
  onSuccess: () => void;
  onCancel: () => void;
}

export function AddressForm({ onSuccess, onCancel }: Props) {
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AddressData>({
    resolver: zodResolver(addressSchema),
    defaultValues: {
      label: "Home",
      isDefault: false,
    },
  });

  const onSubmit: SubmitHandler<AddressData> = async (data) => {
    setSubmitting(true);
    try {
      const res = await fetch("/api/v1/me/addresses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(data),
      });
      const result = await res.json();
      if (res.ok && result.success) {
        toast.success("Address saved");
        onSuccess();
      } else {
        toast.error(result.error?.message || "Failed to save address");
      }
    } catch {
      toast.error("Network error");
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    "w-full rounded-xl border border-stitch-border bg-white px-4 py-3 text-sm text-stitch-ink placeholder:text-stitch-muted/60 focus:outline-none focus:ring-2 focus:ring-stitch-gold/40 focus:border-stitch-gold transition-all";

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-stitch-ink mb-1.5">
            Label
          </label>
          <select {...register("label")} className={inputClass}>
            <option value="Home">🏠 Home</option>
            <option value="Office">🏢 Office</option>
            <option value="Other">📍 Other</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-stitch-ink mb-1.5">
            Recipient Name
          </label>
          <input
            {...register("recipientName")}
            placeholder="Full name"
            className={inputClass}
          />
          {errors.recipientName && (
            <p className="text-xs text-red-500 mt-1">
              {errors.recipientName.message}
            </p>
          )}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-stitch-ink mb-1.5">
          Phone Number
        </label>
        <input
          {...register("phone")}
          placeholder="9876543210"
          className={inputClass}
        />
        {errors.phone && (
          <p className="text-xs text-red-500 mt-1">{errors.phone.message}</p>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-stitch-ink mb-1.5">
          Address Line 1
        </label>
        <input
          {...register("line1")}
          placeholder="House/Flat No., Street"
          className={inputClass}
        />
        {errors.line1 && (
          <p className="text-xs text-red-500 mt-1">{errors.line1.message}</p>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-stitch-ink mb-1.5">
            Address Line 2 (Optional)
          </label>
          <input
            {...register("line2")}
            placeholder="Area, Colony"
            className={inputClass}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-stitch-ink mb-1.5">
            Landmark (Optional)
          </label>
          <input
            {...register("landmark")}
            placeholder="Near..."
            className={inputClass}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-sm font-medium text-stitch-ink mb-1.5">
            City
          </label>
          <input
            {...register("city")}
            placeholder="City"
            className={inputClass}
          />
          {errors.city && (
            <p className="text-xs text-red-500 mt-1">{errors.city.message}</p>
          )}
        </div>
        <div>
          <label className="block text-sm font-medium text-stitch-ink mb-1.5">
            State
          </label>
          <input
            {...register("state")}
            placeholder="State"
            className={inputClass}
          />
          {errors.state && (
            <p className="text-xs text-red-500 mt-1">{errors.state.message}</p>
          )}
        </div>
        <div>
          <label className="block text-sm font-medium text-stitch-ink mb-1.5">
            Pincode
          </label>
          <input
            {...register("pincode")}
            placeholder="110001"
            className={inputClass}
          />
          {errors.pincode && (
            <p className="text-xs text-red-500 mt-1">
              {errors.pincode.message}
            </p>
          )}
        </div>
      </div>

      <label className="flex items-center gap-3 cursor-pointer">
        <input
          type="checkbox"
          {...register("isDefault")}
          className="w-4 h-4 rounded border-stitch-border text-stitch-gold focus:ring-stitch-gold/30"
        />
        <span className="text-sm text-stitch-ink">Set as default address</span>
      </label>

      <div className="flex gap-3 justify-end">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-full border border-stitch-border px-6 py-2.5 text-sm font-medium text-stitch-ink hover:border-stitch-ink transition-colors cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="rounded-full bg-stitch-ink text-white px-6 py-2.5 text-sm font-medium transition-all hover:bg-stitch-gold-dark disabled:opacity-50 cursor-pointer"
        >
          {submitting ? "Saving..." : "Save Address"}
        </button>
      </div>
    </form>
  );
}

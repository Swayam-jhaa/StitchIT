"use client";

import { useState, useEffect } from "react";
import { useForm, type SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { MeasurementUnit } from "@/generated/prisma";

// ---- Local form schema (matches API schema field names exactly) ----
const formSchema = z.object({
  templateId: z.string().uuid("Please select a garment type"),
  profileName: z.string().min(1, "Profile name is required"),
  isDefault: z.boolean(),
  values: z
    .array(
      z.object({
        fieldKey: z.string().min(1),
        valueNumber: z.number().positive("Must be a positive number"),
        valueText: z.string().optional().nullable(),
        unit: z.nativeEnum(MeasurementUnit).optional().nullable(),
      })
    )
    .min(1, "At least one measurement value is required"),
});
type FormData = z.infer<typeof formSchema>;

interface TemplateField {
  id: string;
  fieldKey: string;
  fieldLabel: string;
  fieldType: string;
  unit: string | null;
  isRequired: boolean;
  minValue: number | null;
  maxValue: number | null;
  helpText: string | null;
  optionsJson: { choices?: string[] } | null;
}

interface TemplatePreset {
  id: string;
  presetName: string;
  presetCode: string;
  valuesJson: Record<string, number>;
}

interface TemplateDetail {
  id: string;
  name: string;
  slug: string;
  unit: string;
  fields: TemplateField[];
  presets: TemplatePreset[];
}

interface MeasurementProfile {
  id: string;
  profileName: string;
  isDefault: boolean;
  templateId: string;
  template: { id: string; name: string; slug: string; unit: string };
  values: {
    fieldKey: string;
    fieldLabel: string;
    valueNumber: number | null;
    valueText: string | null;
    unit: string | null;
  }[];
}

interface MeasurementTemplate {
  id: string;
  name: string;
  slug: string;
  unit: string;
  _count?: { fields: number };
  category?: { id: string; name: string; slug: string } | null;
}

interface Props {
  templates: MeasurementTemplate[];
  editProfile?: MeasurementProfile | null;
  preselectedTemplateId?: string;
  onSuccess: (newProfileId?: string) => void;
  onCancel: () => void;
}

export function MeasurementForm({
  templates,
  editProfile,
  preselectedTemplateId,
  onSuccess,
  onCancel,
}: Props) {
  const [templateDetail, setTemplateDetail] = useState<TemplateDetail | null>(null);
  const [loadingTemplate, setLoadingTemplate] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      templateId: editProfile?.templateId || preselectedTemplateId || "",
      profileName: editProfile?.profileName || "",
      isDefault: editProfile?.isDefault || false,
      values: [],
    },
  });

  const selectedTemplateId = watch("templateId");

  // Load template detail when template changes
  useEffect(() => {
    if (!selectedTemplateId) {
      setTemplateDetail(null);
      return;
    }

    const selectedTemplate = templates.find((t) => t.id === selectedTemplateId);
    if (!selectedTemplate) return;

    async function loadTemplate() {
      setLoadingTemplate(true);
      try {
        const res = await fetch(
          `/api/v1/measurement-templates/${selectedTemplate!.slug}`
        );
        if (res.ok) {
          const data = await res.json();
          if (data.success) {
            setTemplateDetail(data.data);
            // Initialize values from template fields if not editing
            if (!editProfile) {
              const initialValues = data.data.fields.map(
                (f: TemplateField) => ({
                  fieldKey: f.fieldKey,
                  valueNumber: 0,
                  valueText: null,
                  unit: f.unit || data.data.unit || null,
                })
              );
              setValue("values", initialValues);
            }
          }
        }
      } catch {
        toast.error("Failed to load template details");
      } finally {
        setLoadingTemplate(false);
      }
    }
    loadTemplate();
  }, [selectedTemplateId, templates, editProfile, setValue]);

  // When editing, populate values from editProfile once template loads
  useEffect(() => {
    if (editProfile && templateDetail) {
      const values = templateDetail.fields.map((f) => {
        const existing = editProfile.values.find(
          (v) => v.fieldKey === f.fieldKey
        );
        return {
          fieldKey: f.fieldKey,
          valueNumber: existing?.valueNumber ?? 0,
          valueText: existing?.valueText ?? null,
          unit:
            (existing?.unit as MeasurementUnit) ??
            (f.unit as MeasurementUnit) ??
            null,
        };
      });
      setValue("values", values);
    }
  }, [editProfile, templateDetail, setValue]);

  // Apply a preset
  function applyPreset(preset: TemplatePreset) {
    if (!templateDetail) return;
    const values = templateDetail.fields.map((f) => ({
      fieldKey: f.fieldKey,
      valueNumber: preset.valuesJson[f.fieldKey] ?? 0,
      valueText: null,
      unit: (f.unit as MeasurementUnit) ?? (templateDetail.unit as MeasurementUnit) ?? null,
    }));
    setValue("values", values);
    toast.success(`Applied "${preset.presetName}" preset`);
  }

  const onSubmit: SubmitHandler<FormData> = async (data) => {
    setSubmitting(true);
    try {
      const url = editProfile
        ? `/api/v1/me/measurements/${editProfile.id}`
        : "/api/v1/me/measurements";
      const method = editProfile ? "PUT" : "POST";

      // Filter out fields with zero value (unfilled)
      const payload = {
        ...data,
        values: data.values.filter((v) => v.valueNumber > 0),
      };

      // For update, omit templateId as per schema
      if (editProfile) {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { templateId, ...updatePayload } = payload;
        const res = await fetch(url, {
          method,
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify(updatePayload),
        });
        const result = await res.json();
        if (res.ok && result.success) {
          toast.success("Profile updated successfully");
          reset();
          onSuccess(result.data?.id);
        } else {
          toast.error(result.error?.message || "Failed to update profile");
        }
      } else {
        const res = await fetch(url, {
          method,
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify(payload),
        });
        const result = await res.json();
        if (res.ok && result.success) {
          toast.success("Profile created successfully");
          reset();
          onSuccess(result.data?.id);
        } else {
          toast.error(result.error?.message || "Failed to create profile");
        }
      }
    } catch {
      toast.error("Network error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
      {/* Row 1: Template + Profile name */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {!preselectedTemplateId && (
          <div>
            <label className="block text-sm font-medium text-stitch-ink mb-2">
              Garment Type
            </label>
            <select
              {...register("templateId")}
              disabled={!!editProfile}
              className="w-full rounded-xl border border-stitch-border bg-white px-4 py-3 text-sm text-stitch-ink focus:outline-none focus:ring-2 focus:ring-stitch-gold/40 focus:border-stitch-gold transition-all disabled:bg-stitch-cream disabled:cursor-not-allowed"
            >
              <option value="">Select a garment type...</option>
              {templates.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}{" "}
                  {t.category ? `(${t.category.name})` : ""}{" "}
                  {t._count?.fields ? `— ${t._count.fields} fields` : ""}
                </option>
              ))}
            </select>
            {errors.templateId && (
              <p className="text-xs text-red-500 mt-1.5">
                {errors.templateId.message}
              </p>
            )}
          </div>
        )}

        <div className={preselectedTemplateId ? "md:col-span-2" : ""}>
          <label className="block text-sm font-medium text-stitch-ink mb-2">
            Profile Name
          </label>
          <input
            {...register("profileName")}
            placeholder="e.g. My Shirt Measurements"
            className="w-full rounded-xl border border-stitch-border bg-white px-4 py-3 text-sm text-stitch-ink placeholder:text-stitch-muted/60 focus:outline-none focus:ring-2 focus:ring-stitch-gold/40 focus:border-stitch-gold transition-all"
          />
          {errors.profileName && (
            <p className="text-xs text-red-500 mt-1.5">
              {errors.profileName.message}
            </p>
          )}
        </div>
      </div>

      {/* Default toggle */}
      <label className="flex items-center gap-3 cursor-pointer">
        <input
          type="checkbox"
          {...register("isDefault")}
          className="w-4 h-4 rounded border-stitch-border text-stitch-gold focus:ring-stitch-gold/30"
        />
        <span className="text-sm text-stitch-ink">
          Set as default profile for this garment type
        </span>
      </label>

      {/* Presets */}
      {templateDetail?.presets && templateDetail.presets.length > 0 && (
        <div>
          <label className="block text-sm font-medium text-stitch-ink mb-3">
            Quick Fill — Standard Sizes
          </label>
          <div className="flex flex-wrap gap-2">
            {templateDetail.presets.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className="inline-flex items-center gap-1.5 rounded-full border border-stitch-border bg-stitch-cream px-4 py-2 text-sm font-medium text-stitch-ink2 transition-all hover:border-stitch-gold hover:bg-stitch-gold-light cursor-pointer"
              >
                {preset.presetCode} — {preset.presetName}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Measurement fields */}
      {loadingTemplate ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-20 bg-stitch-cream rounded-xl animate-pulse" />
          ))}
        </div>
      ) : templateDetail?.fields && templateDetail.fields.length > 0 ? (
        <div>
          <label className="block text-sm font-medium text-stitch-ink mb-3">
            Measurements ({templateDetail.unit || "inch"})
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {templateDetail.fields.map((field, index) => {
              const watchedValues = watch("values");
              const currentValue = watchedValues?.[index]?.valueNumber ?? 0;

              return (
                <div
                  key={field.fieldKey}
                  className={`border rounded-xl p-4 transition-colors ${
                    currentValue > 0
                      ? "border-stitch-gold bg-stitch-cream/50"
                      : "border-stitch-border bg-white"
                  }`}
                >
                  <div className="flex justify-between items-center mb-2">
                    <label className="text-sm font-medium text-stitch-ink">
                      {field.fieldLabel}
                      {field.isRequired && (
                        <span className="text-stitch-rose ml-0.5">*</span>
                      )}
                    </label>
                    <span className="text-[11px] text-stitch-muted">
                      {field.unit || templateDetail.unit || "inch"}
                    </span>
                  </div>
                  <input
                    type="number"
                    step="0.5"
                    min={field.minValue ?? 0}
                    max={field.maxValue ?? undefined}
                    placeholder="0.0"
                    value={currentValue || ""}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value) || 0;
                      const newValues = [...(watchedValues || [])];
                      if (newValues[index]) {
                        newValues[index] = { ...newValues[index], valueNumber: val };
                        setValue("values", newValues);
                      }
                    }}
                    className="w-full bg-transparent border-0 border-b border-stitch-border focus:border-stitch-gold text-lg font-semibold text-stitch-ink outline-none transition-colors py-1"
                  />
                  {field.helpText && (
                    <p className="text-[11px] text-stitch-muted mt-1.5">
                      {field.helpText}
                    </p>
                  )}
                  {field.minValue && field.maxValue && (
                    <p className="text-[10px] text-stitch-muted mt-1">
                      Range: {field.minValue} — {field.maxValue}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
          {errors.values && (
            <p className="text-xs text-red-500 mt-2">
              {typeof errors.values.message === "string"
                ? errors.values.message
                : "Please fill in the required measurements"}
            </p>
          )}
        </div>
      ) : selectedTemplateId ? (
        <div className="text-center py-12 text-stitch-muted text-sm">
          No fields found for this template. Please contact support.
        </div>
      ) : null}

      {/* Actions */}
      {selectedTemplateId && templateDetail && (
        <div className="flex gap-3 justify-end pt-4 border-t border-stitch-border">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-full border border-stitch-border px-6 py-3 text-sm font-medium text-stitch-ink hover:border-stitch-ink-dark transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-full bg-stitch-ink-dark text-white px-8 py-3 text-sm font-medium transition-all hover:bg-stitch-gold-dark hover:-translate-y-0.5 hover:shadow-lg disabled:opacity-50 cursor-pointer"
          >
            {submitting ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Saving...
              </span>
            ) : editProfile ? (
              "Update Profile"
            ) : (
              "Save Profile"
            )}
          </button>
        </div>
      )}
    </form>
  );
}

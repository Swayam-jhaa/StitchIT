"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/providers/AuthProvider";
import { SiteShell } from "@/components/layout/SiteShell";
import { MeasurementForm } from "@/components/measurements/MeasurementForm";
import { AnimatedContainer } from "@/components/ui/AnimatedContainer";
import { toast } from "sonner";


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

export function MeasurementsClient() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [profiles, setProfiles] = useState<MeasurementProfile[]>([]);
  const [templates, setTemplates] = useState<MeasurementTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingProfile, setEditingProfile] = useState<MeasurementProfile | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [profilesRes, templatesRes] = await Promise.all([
        fetch("/api/v1/me/measurements", { credentials: "include" }),
        fetch("/api/v1/measurement-templates"),
      ]);

      if (profilesRes.ok) {
        const pData = await profilesRes.json();
        if (pData.success) setProfiles(pData.data);
      }

      if (templatesRes.ok) {
        const tData = await templatesRes.json();
        if (tData.success) setTemplates(tData.data);
      }
    } catch {
      toast.error("Failed to load measurement data");
    } finally {
      setLoading(false);
    }
  }, []);

  const hasFetched = useRef(false);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push("/login");
      return;
    }
    if (isAuthenticated && !hasFetched.current) {
      hasFetched.current = true;
      fetchData();
    }
  }, [isAuthenticated, authLoading, router, fetchData]);

  async function handleDelete(profileId: string) {
    if (!confirm("Are you sure you want to archive this profile?")) return;
    try {
      const res = await fetch(`/api/v1/me/measurements/${profileId}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (res.ok) {
        toast.success("Profile archived");
        fetchData();
      } else {
        toast.error("Failed to archive profile");
      }
    } catch {
      toast.error("Network error");
    }
  }

  function handleFormSuccess() {
    setShowForm(false);
    setEditingProfile(null);
    fetchData();
  }

  if (authLoading || (!isAuthenticated && !authLoading)) {
    return (
      <SiteShell>
        <div className="px-8 md:px-16 py-20 max-w-[1400px] mx-auto">
          <div className="animate-pulse space-y-4">
            <div className="h-8 w-48 bg-stitch-cream rounded" />
            <div className="h-4 w-96 bg-stitch-cream rounded" />
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-12">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-48 bg-stitch-cream rounded-[20px]" />
              ))}
            </div>
          </div>
        </div>
      </SiteShell>
    );
  }

  return (
    <SiteShell>
      <div className="px-8 md:px-16 pt-12 pb-20 max-w-[1400px] mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
          <AnimatedContainer type="stagger-fade-up" delay={50} staggerDelay={80} triggerOnScroll={false}>
            <div className="text-[11px] font-semibold text-stitch-gold-dark uppercase tracking-[2px] mb-4">
              Your Profiles
            </div>
            <h1 className="font-heading text-4xl md:text-5xl font-light tracking-tight mb-2">
              My Measurements
            </h1>
            <p className="text-base text-stitch-muted max-w-lg leading-relaxed">
              Save your body measurements for quick and accurate tailoring.
              Create multiple profiles for different garment types.
            </p>
          </AnimatedContainer>
          <AnimatedContainer type="fade-in" delay={300} triggerOnScroll={false} className="shrink-0">
            <button
              onClick={() => {
                setEditingProfile(null);
                setShowForm(true);
              }}
              className="inline-flex items-center gap-2 rounded-full bg-stitch-ink-dark text-white px-6 py-3 text-sm font-medium transition-all hover:bg-stitch-gold hover:text-stitch-ink hover:-translate-y-0.5 hover:shadow-lg active:translate-y-0 active:scale-95 cursor-pointer"
            >
              + New Profile
            </button>
          </AnimatedContainer>
        </div>

        {/* Form (slide-in) */}
        {showForm && (
          <div className="mb-12 bg-white border border-stitch-border rounded-[20px] p-8 animate-in fade-in slide-in-from-top-4 duration-300">
            <div className="flex justify-between items-center mb-6">
              <h2 className="font-heading text-2xl font-medium">
                {editingProfile ? "Edit Profile" : "New Measurement Profile"}
              </h2>
              <button
                onClick={() => {
                  setShowForm(false);
                  setEditingProfile(null);
                }}
                className="text-stitch-muted hover:text-stitch-ink text-lg cursor-pointer"
              >
                ✕
              </button>
            </div>
            <MeasurementForm
              templates={templates}
              editProfile={editingProfile}
              onSuccess={handleFormSuccess}
              onCancel={() => {
                setShowForm(false);
                setEditingProfile(null);
              }}
            />
          </div>
        )}

        {/* Profiles grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-56 bg-stitch-cream rounded-[20px] animate-pulse"
              />
            ))}
          </div>
        ) : profiles.length === 0 ? (
          <AnimatedContainer type="fade-up" delay={200} triggerOnScroll={false}>
            <div className="text-center py-20 bg-stitch-cream border border-stitch-border rounded-[20px]">
              <div className="text-5xl mb-4">📐</div>
              <h3 className="font-heading text-xl font-medium mb-2">
                No Measurement Profiles Yet
              </h3>
              <p className="text-sm text-stitch-muted mb-6">
                Create your first measurement profile to start ordering custom-fit
                garments.
              </p>
              <button
                onClick={() => setShowForm(true)}
                className="inline-flex items-center gap-2 rounded-full bg-stitch-ink-dark text-white px-6 py-3 text-sm font-medium transition-all hover:bg-stitch-gold hover:text-stitch-ink active:scale-95 cursor-pointer"
              >
                + Create First Profile
              </button>
            </div>
          </AnimatedContainer>
        ) : (
          <AnimatedContainer
            type="stagger-scale-up"
            staggerDelay={80}
            triggerOnScroll={false}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            {profiles.map((profile) => (
              <div
                key={profile.id}
                className="bg-white border border-stitch-border rounded-[20px] p-6 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_20px_45px_rgba(0,0,0,0.06)] active:scale-[0.98] group"
              >
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-heading text-lg font-medium">
                        {profile.profileName}
                      </h3>
                      {profile.isDefault && (
                        <span className="inline-flex items-center bg-stitch-cream border border-stitch-gold-light rounded-full px-2 py-0.5 text-[10px] font-medium text-stitch-gold-dark">
                          Default
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-stitch-muted">
                      {profile.template.name} · {profile.values.length} fields
                    </span>
                  </div>
                  <div className="w-10 h-10 bg-stitch-cream rounded-xl flex items-center justify-center text-lg">
                    📐
                  </div>
                </div>

                {/* Values preview */}
                <div className="flex flex-wrap gap-1.5 mb-5">
                  {profile.values.slice(0, 4).map((v) => (
                    <span
                      key={v.fieldKey}
                      className="inline-flex items-center bg-stitch-cream border border-stitch-border rounded-full px-2.5 py-1 text-xs text-stitch-ink2"
                    >
                      {v.fieldLabel}: {v.valueNumber ?? v.valueText}
                      {v.unit ? ` ${v.unit}` : ""}
                    </span>
                  ))}
                  {profile.values.length > 4 && (
                    <span className="inline-flex items-center text-xs text-stitch-muted px-2 py-1">
                      +{profile.values.length - 4} more
                    </span>
                  )}
                </div>

                {/* Actions */}
                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  <button
                    onClick={() => {
                      setEditingProfile(profile);
                      setShowForm(true);
                    }}
                    className="flex-1 text-center py-2 text-sm font-medium text-stitch-ink border border-stitch-border rounded-full hover:border-stitch-ink-dark hover:bg-stitch-cream transition-colors cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(profile.id)}
                    className="flex-1 text-center py-2 text-sm font-medium text-stitch-rose border border-stitch-border rounded-full hover:border-stitch-rose hover:bg-stitch-rose/5 transition-colors cursor-pointer"
                  >
                    Archive
                  </button>
                </div>
              </div>
            ))}
          </AnimatedContainer>
        )}
      </div>
    </SiteShell>
  );
}

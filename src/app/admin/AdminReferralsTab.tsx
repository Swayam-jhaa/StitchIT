"use client";

import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";

interface ReferralCampaign {
  id: string;
  code: string;
  campaignName: string;
  discountPercentage: number | null;
  isActive: boolean;
  expiresAt: string | null;
  refereeCount: number;
  createdAt: string;
}

export default function AdminReferralsTab() {
  const [campaigns, setCampaigns] = useState<ReferralCampaign[]>([]);
  const [loading, setLoading] = useState(true);

  // New Campaign Form State
  const [campaignName, setCampaignName] = useState("");
  const [code, setCode] = useState("");
  const [discountPercentage, setDiscountPercentage] = useState<number | "">("");
  const [expiresAt, setExpiresAt] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const fetchCampaigns = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/v1/admin/referrals");
      if (res.ok) {
        const result = await res.json();
        if (result.success) {
          setCampaigns(result.data);
        }
      } else {
        toast.error("Failed to load campaigns list");
      }
    } catch {
      toast.error("Network error loading referral campaigns");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCampaigns();
  }, [fetchCampaigns]);

  const handleGenerateRandomCode = () => {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    let generated = "STITCH";
    for (let i = 0; i < 6; i++) {
      generated += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setCode(generated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!campaignName.trim()) {
      toast.error("Please enter a campaign name");
      return;
    }
    if (!code.trim()) {
      toast.error("Please enter or generate a referral code");
      return;
    }

    setSubmitting(true);
    const payload = {
      campaignName,
      code,
      discountPercentage: discountPercentage === "" ? null : Number(discountPercentage),
      expiresAt: expiresAt || null,
    };

    try {
      const res = await fetch("/api/v1/admin/referrals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await res.json();
      if (res.ok && result.success) {
        toast.success("Referral campaign code generated successfully!");
        setCampaignName("");
        setCode("");
        setDiscountPercentage("");
        setExpiresAt("");
        fetchCampaigns();
      } else {
        toast.error(result.error?.message || "Failed to create campaign code");
      }
    } catch {
      toast.error("Network error generating campaign code");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8 font-sans text-neutral-200">
      <div className="flex justify-between items-center border-b border-neutral-900 pb-4">
        <div>
          <h2 className="text-xl font-bold text-neutral-100">Referral Campaigns</h2>
          <p className="text-xs text-neutral-400 mt-1">Generate and monitor user referral codes and discounts</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left 1 Column: Create Campaign Form */}
        <div className="bg-neutral-950 border border-neutral-900 p-6 rounded-xl space-y-4 h-fit">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-amber-500">Generate Referral Code</h3>
          <form onSubmit={handleSubmit} className="space-y-4 mt-2">
            <div>
              <label className="block text-xs text-neutral-400 mb-1.5 font-medium">Campaign Name *</label>
              <input
                type="text"
                required
                value={campaignName}
                onChange={(e) => setCampaignName(e.target.value)}
                placeholder="e.g. Summer Launch Campaign"
                className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-4.5 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500/50"
              />
            </div>

            <div>
              <label className="block text-xs text-neutral-400 mb-1.5 font-medium">Referral Code *</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="e.g. CHIT20"
                  className="flex-1 bg-neutral-900 border border-neutral-800 rounded-lg px-4.5 py-2.5 text-sm text-white font-bold tracking-widest focus:outline-none focus:border-amber-500/50"
                />
                <button
                  type="button"
                  onClick={handleGenerateRandomCode}
                  className="bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs px-3.5 rounded-lg border border-neutral-800 transition-colors"
                >
                  Auto
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs text-neutral-400 mb-1.5 font-medium">Discount Percentage (Optional)</label>
              <input
                type="number"
                min="0"
                max="100"
                value={discountPercentage}
                onChange={(e) => setDiscountPercentage(e.target.value === "" ? "" : Number(e.target.value))}
                placeholder="e.g. 10"
                className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-4.5 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500/50"
              />
            </div>

            <div>
              <label className="block text-xs text-neutral-400 mb-1.5 font-medium">Expires At (Optional)</label>
              <input
                type="date"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-4.5 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500/50"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-amber-500 hover:bg-amber-600 text-neutral-950 font-bold py-2.5 rounded-lg text-sm transition-colors cursor-pointer disabled:opacity-50"
            >
              {submitting ? "Creating Code..." : "Create Campaign Code"}
            </button>
          </form>
        </div>

        {/* Right 2 Columns: Campaigns Grid/List */}
        <div className="lg:col-span-2 space-y-4">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-neutral-500">Active Campaigns</h3>

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-20 w-full bg-neutral-900 border border-neutral-800 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : campaigns.length > 0 ? (
            <div className="space-y-3">
              {campaigns.map((c) => {
                const expired = c.expiresAt && new Date(c.expiresAt) < new Date();
                return (
                  <div
                    key={c.id}
                    className="bg-neutral-905 border border-neutral-900 rounded-xl p-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 hover:border-neutral-800 transition-colors"
                  >
                    <div>
                      <div className="flex items-center gap-3">
                        <span className="text-base font-bold tracking-wider text-amber-400 bg-amber-500/5 px-2.5 py-1 border border-amber-500/10 rounded-lg font-mono">
                          {c.code}
                        </span>
                        <span className="text-sm font-semibold text-neutral-200">{c.campaignName}</span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2.5 text-xs text-neutral-500 font-medium">
                        <div>
                          Discount:{" "}
                          <span className="text-neutral-300">
                            {c.discountPercentage !== null ? `${c.discountPercentage}%` : "None"}
                          </span>
                        </div>
                        {c.expiresAt && (
                          <div className={expired ? "text-rose-500" : "text-neutral-500"}>
                            Expires: <span className="text-neutral-300">{new Date(c.expiresAt).toLocaleDateString()}</span>
                            {expired && " (Expired)"}
                          </div>
                        )}
                        <div>
                          Created: <span className="text-neutral-300">{new Date(c.createdAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col items-end shrink-0 text-right sm:border-l sm:border-neutral-900 sm:pl-6">
                      <span className="text-2xl font-extrabold text-neutral-200">{c.refereeCount}</span>
                      <span className="text-[10px] uppercase font-bold tracking-wider text-neutral-500 mt-0.5">
                        Referees Linked
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-12 bg-neutral-900 border border-neutral-800 rounded-xl">
              <p className="text-neutral-500 text-sm">No referral campaigns created yet.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

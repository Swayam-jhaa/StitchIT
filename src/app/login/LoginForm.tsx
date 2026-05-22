"use client";

import { useState, useRef, type FormEvent, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/providers/AuthProvider";
import { toast } from "sonner";

type Step = "phone" | "otp";

export function LoginForm() {
  const router = useRouter();
  const { refresh } = useAuth();
  const [step, setStep] = useState<Step>("phone");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [loading, setLoading] = useState(false);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  async function handlePhoneSubmit(e: FormEvent) {
    e.preventDefault();
    if (phone.length < 10) {
      toast.error("Please enter a valid 10-digit phone number");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/v1/auth/request-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success("OTP sent to your phone");
        setStep("otp");
        setTimeout(() => otpRefs.current[0]?.focus(), 50);
      } else {
        toast.error(data.error?.message || "Failed to send OTP");
      }
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function handleOtpChange(index: number, value: string) {
    if (!/^\d*$/.test(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value.slice(-1);
    setOtp(newOtp);

    // Auto-advance
    if (value && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }

    // Auto-submit when all filled
    if (newOtp.every((d) => d) && newOtp.join("").length === 6) {
      verifyOtp(newOtp.join(""));
    }
  }

  function handleOtpKeyDown(index: number, e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  }

  async function verifyOtp(code: string) {
    setLoading(true);
    try {
      const res = await fetch("/api/v1/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ phone, otp: code }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success("Welcome to StitchIT!");
        await refresh();
        router.push("/");
      } else {
        toast.error(data.error?.message || "Invalid OTP. Please try again.");
        setOtp(["", "", "", "", "", ""]);
        otpRefs.current[0]?.focus();
      }
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-[420px]">
      <div className="lg:hidden font-heading text-3xl font-semibold text-stitch-ink mb-1">
        Stitch<span className="text-stitch-gold">IT</span>
      </div>

      <div className="text-[11px] font-semibold text-stitch-gold-dark uppercase tracking-[2px] mb-4 mt-6 lg:mt-0">
        {step === "phone" ? "Sign In" : "Verify OTP"}
      </div>

      <h1 className="font-heading text-3xl md:text-4xl font-light tracking-tight mb-2">
        {step === "phone" ? "Welcome Back" : "Enter Verification Code"}
      </h1>

      <p className="text-sm text-stitch-muted mb-10">
        {step === "phone"
          ? "Enter your phone number to receive a one-time password."
          : `We've sent a 6-digit code to +91 ${phone.slice(0, 3)}****${phone.slice(-3)}`}
      </p>

      {step === "phone" ? (
        <form onSubmit={handlePhoneSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-stitch-ink mb-2">
              Phone Number
            </label>
            <div className="flex gap-2">
              <div className="flex items-center justify-center bg-stitch-cream border border-stitch-border rounded-xl px-4 text-sm text-stitch-ink2 font-medium">
                +91
              </div>
              <input
                type="tel"
                placeholder="9876543210"
                maxLength={10}
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                className="flex-1 rounded-xl border border-stitch-border bg-white px-4 py-3.5 text-sm text-stitch-ink placeholder:text-stitch-muted/60 focus:outline-none focus:ring-2 focus:ring-stitch-gold/40 focus:border-stitch-gold transition-all"
                autoFocus
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || phone.length < 10}
            className="w-full rounded-full bg-stitch-ink text-white py-3.5 text-sm font-medium transition-all hover:bg-stitch-gold-dark hover:-translate-y-0.5 hover:shadow-lg disabled:opacity-50 disabled:translate-y-0 cursor-pointer"
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Sending OTP...
              </span>
            ) : (
              "Send OTP"
            )}
          </button>
        </form>
      ) : (
        <div className="space-y-6">
          {/* OTP input boxes */}
          <div className="flex gap-3 justify-center">
            {otp.map((digit, i) => (
              <input
                key={i}
                ref={(el) => { otpRefs.current[i] = el; }}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handleOtpChange(i, e.target.value)}
                onKeyDown={(e) => handleOtpKeyDown(i, e)}
                className="w-14 h-14 text-center text-xl font-semibold text-stitch-ink border border-stitch-border rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-stitch-gold/40 focus:border-stitch-gold transition-all"
              />
            ))}
          </div>

          {loading && (
            <div className="flex items-center justify-center gap-2 text-sm text-stitch-muted">
              <span className="w-4 h-4 border-2 border-stitch-gold/30 border-t-stitch-gold rounded-full animate-spin" />
              Verifying...
            </div>
          )}

          <div className="flex justify-between items-center text-sm">
            <button
              onClick={() => {
                setStep("phone");
                setOtp(["", "", "", "", "", ""]);
              }}
              className="text-stitch-muted hover:text-stitch-ink transition-colors cursor-pointer"
            >
              ← Change Number
            </button>
            <button
              onClick={() => handlePhoneSubmit({ preventDefault: () => {} } as FormEvent)}
              className="text-stitch-gold-dark hover:text-stitch-ink transition-colors font-medium cursor-pointer"
            >
              Resend OTP
            </button>
          </div>
        </div>
      )}

      <p className="text-xs text-stitch-muted mt-8 text-center leading-relaxed">
        By continuing, you agree to StitchIT&apos;s{" "}
        <span className="underline">Terms of Service</span> and{" "}
        <span className="underline">Privacy Policy</span>.
      </p>
    </div>
  );
}

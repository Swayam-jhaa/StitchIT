import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/server/db";
import { SiteShell } from "@/components/layout/SiteShell";
import { siteSettingValueSchema } from "@/lib/validations/api";

export const metadata: Metadata = {
  title: "Request Submitted — StitchIT",
  description: "Your alteration/repair request has been successfully submitted.",
};

interface PageProps {
  searchParams: Promise<{
    orderId?: string;
    orderNumber?: string;
    serviceType?: string;
    itemType?: string;
    issueType?: string;
  }>;
}

export default async function AlterationSuccessPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const orderId = params.orderId || "";
  const orderNumber = params.orderNumber || "STITCH-XXXXXX";
  const serviceType = params.serviceType || "alteration";
  const itemType = params.itemType || "Garment";
  const issueType = params.issueType || "Custom Request";

  // Fetch business info for WhatsApp number
  const setting = await prisma.siteSetting.findUnique({
    where: { settingKey: "business_info" },
  });

  let whatsappNumber = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "919876543210";

  if (setting?.settingValue) {
    try {
      const parsedValue = siteSettingValueSchema.parse(setting.settingValue);
      if (parsedValue && typeof parsedValue === "object" && "whatsappNumber" in parsedValue) {
        const num = parsedValue.whatsappNumber;
        if (num && typeof num === "string" && num.trim().length > 0) {
          whatsappNumber = num.replace(/[^0-9]/g, ""); // Keep only digits
        }
      }
    } catch (e) {
      console.error("Failed to parse SiteSetting setting_value:", e);
    }
  }

  // Format the prefilled WhatsApp message
  const serviceLabel = serviceType === "repair" ? "Repair" : "Alteration";
  const textMessage = `Hello StitchIT! I have submitted an alteration/repair request:
- Order: ${orderNumber}
- Service: ${serviceLabel}
- Item: ${itemType}
- Issue: ${issueType}

Please review and share the quote!`;

  const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(textMessage)}`;

  return (
    <SiteShell>
      <div className="bg-stitch-surface min-h-screen py-16 px-4 sm:px-6 lg:px-8 flex items-center justify-center">
        <div className="max-w-md w-full text-center space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-300">
          
          {/* Animated Success Badge */}
          <div className="flex justify-center">
            <div className="relative">
              {/* Radial gradient glow */}
              <div className="absolute inset-0 bg-stitch-gold/25 rounded-full blur-xl scale-125 animate-pulse" />
              
              {/* Circular badge */}
              <div className="relative w-20 h-20 rounded-full bg-white border-2 border-stitch-gold flex items-center justify-center">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-10 w-10 text-stitch-gold"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              </div>
            </div>
          </div>

          {/* Success Title */}
          <div>
            <span className="text-[10px] font-bold tracking-widest uppercase bg-stitch-gold/10 text-stitch-gold-dark rounded-full px-3 py-1">
              Request Received
            </span>
            <h1 className="font-heading text-3xl font-semibold text-stitch-ink tracking-tight mt-3">
              Thank You!
            </h1>
            <p className="text-stitch-muted text-sm mt-2">
              Your request has been submitted and is currently being processed.
            </p>
          </div>

          {/* Request details card */}
          <div className="bg-white border border-stitch-border rounded-2xl p-5 shadow-xs text-left divide-y divide-stitch-border/50">
            <div className="pb-3 flex justify-between items-center text-sm">
              <span className="text-stitch-muted font-medium">Order Number</span>
              <span className="font-semibold text-stitch-ink select-all">{orderNumber}</span>
            </div>
            
            <div className="py-3 flex justify-between items-center text-sm">
              <span className="text-stitch-muted font-medium">Service Type</span>
              <span className="font-semibold text-stitch-ink uppercase tracking-wide text-xs bg-stitch-cream px-2.5 py-0.5 rounded">
                {serviceLabel}
              </span>
            </div>

            <div className="py-3 flex justify-between items-center text-sm">
              <span className="text-stitch-muted font-medium">Garment / Item</span>
              <span className="font-semibold text-stitch-ink">{itemType}</span>
            </div>

            <div className="pt-3 flex justify-between items-center text-sm">
              <span className="text-stitch-muted font-medium">Issue</span>
              <span className="font-semibold text-stitch-ink max-w-[180px] truncate" title={issueType}>
                {issueType}
              </span>
            </div>
          </div>

          {/* Next Steps walkthrough */}
          <div className="space-y-4 text-left">
            <h3 className="text-xs font-bold text-stitch-ink uppercase tracking-wider">What happens next?</h3>
            <ul className="space-y-3">
              <li className="flex gap-3 text-xs text-stitch-muted">
                <span className="font-semibold text-stitch-gold shrink-0">1.</span>
                <span>Our master tailors will review the uploaded photos and detailed instructions.</span>
              </li>
              <li className="flex gap-3 text-xs text-stitch-muted">
                <span className="font-semibold text-stitch-gold shrink-0">2.</span>
                <span>We will formulate a custom quote for the alteration or repair service.</span>
              </li>
              <li className="flex gap-3 text-xs text-stitch-muted">
                <span className="font-semibold text-stitch-gold shrink-0">3.</span>
                <span>You can track status updates or complete payments directly in your dashboard.</span>
              </li>
            </ul>
          </div>

          {/* Action CTAs */}
          <div className="space-y-3 pt-2">
            {/* WhatsApp Handoff CTA */}
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#25D366] hover:bg-[#20ba59] text-white px-6 py-3.5 text-sm font-semibold tracking-wide transition-all shadow-xs"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5 fill-current"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.514 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.502-5.724-1.455L0 24zm6.59-4.846c1.6.95 3.188 1.449 4.825 1.451 5.436 0 9.86-4.37 9.864-9.799.002-2.63-1.023-5.101-2.885-6.965C16.638 1.977 14.154.953 11.52.953c-5.445 0-9.87 4.373-9.874 9.8.001 1.724.453 3.41 1.31 4.908l-.994 3.63 3.734-.972zm11.233-6.685c-.3-.15-1.776-.875-2.05-.975-.275-.1-.475-.15-.675.15-.2.3-.775.975-.95 1.175-.175.2-.35.225-.65.075-.3-.15-1.267-.467-2.415-1.493-.893-.795-1.496-1.777-1.671-2.078-.175-.3-.018-.462.13-.61.135-.133.3-.35.45-.525.15-.175.2-.3.3-.5s.05-.375-.025-.525C10.04 7.02 9.4 5.46 9.13 4.8c-.26-.63-.53-.54-.72-.55-.19-.01-.4-.01-.6-.01-.2 0-.525.075-.8.375-.275.3-1.05 1.025-1.05 2.5s1.075 2.9 1.225 3.1c.15.2 2.11 3.22 5.12 4.52 3.01 1.3 3.01.866 3.56.816.55-.05 1.775-.725 2.025-1.425.25-.7.25-1.3.175-1.425-.075-.125-.275-.2-.575-.35z" />
              </svg>
              Handoff to WhatsApp
            </a>

            <div className="grid grid-cols-2 gap-3">
              {orderId ? (
                <Link
                  href={`/orders/${orderId}`}
                  className="inline-flex items-center justify-center rounded-full border border-stitch-border bg-white px-4 py-3 text-xs font-semibold text-stitch-ink hover:border-stitch-ink transition-colors cursor-pointer"
                >
                  View Order
                </Link>
              ) : (
                <Link
                  href="/orders"
                  className="inline-flex items-center justify-center rounded-full border border-stitch-border bg-white px-4 py-3 text-xs font-semibold text-stitch-ink hover:border-stitch-ink transition-colors cursor-pointer"
                >
                  My Orders
                </Link>
              )}
              <Link
                href="/products"
                className="inline-flex items-center justify-center rounded-full border border-stitch-border bg-transparent px-4 py-3 text-xs font-semibold text-stitch-muted hover:text-stitch-ink transition-colors cursor-pointer"
              >
                Collection
              </Link>
            </div>
          </div>
          
        </div>
      </div>
    </SiteShell>
  );
}

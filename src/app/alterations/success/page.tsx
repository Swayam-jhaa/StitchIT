import type { Metadata } from "next";
import { prisma } from "@/server/db";
import { SiteShell } from "@/components/layout/SiteShell";
import { siteSettingValueSchema } from "@/lib/validations/api";
import { SuccessClient } from "./SuccessClient";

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
        <SuccessClient
          orderId={orderId}
          orderNumber={orderNumber}
          serviceLabel={serviceLabel}
          itemType={itemType}
          issueType={issueType}
          whatsappUrl={whatsappUrl}
        />
      </div>
    </SiteShell>
  );
}

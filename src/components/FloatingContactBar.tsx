"use client";

import { Phone } from "lucide-react";
import type { PublicSiteSettings } from "@/lib/types";
import { buildWhatsAppGeneralUrl } from "@/lib/pricing";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";

function trackCtaBeacon(label: string) {
  try {
    const sid =
      typeof window !== "undefined"
        ? sessionStorage.getItem("ozturk_sid") || ""
        : "";
    navigator.sendBeacon(
      "/api/analytics/track",
      new Blob(
        [
          JSON.stringify({
            type: "cta",
            sessionId: sid,
            ctaLabel: label,
            path: window.location.pathname,
          }),
        ],
        { type: "application/json" }
      )
    );
  } catch {
    // non-blocking
  }
}

export function FloatingContactBar({ settings }: { settings: PublicSiteSettings }) {
  const waUrl = buildWhatsAppGeneralUrl(settings.whatsappNumber);

  return (
    <div className="fixed bottom-3.5 right-3.5 z-30 flex flex-col items-center gap-2.5 sm:bottom-6 sm:right-6 sm:gap-3">
      <a
        href={`tel:+${settings.phoneRaw}`}
        onClick={() => trackCtaBeacon("Telefon (Sağ Alt)")}
        aria-label={`Hemen Ara: ${settings.phoneDisplay}`}
        title={`Ara: ${settings.phoneDisplay}`}
        className="flex h-11 w-11 items-center justify-center rounded-full bg-[#2563EB] text-white shadow-lg shadow-blue-600/25 transition hover:scale-105 hover:bg-[#1D4ED8] active:scale-95 sm:h-14 sm:w-14"
      >
        <Phone className="h-5 w-5 sm:h-6 sm:w-6" />
      </a>

      <a
        href={waUrl}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => trackCtaBeacon("WhatsApp (Sağ Alt)")}
        aria-label="WhatsApp İletişim"
        title="WhatsApp"
        className="flex h-11 w-11 items-center justify-center rounded-full bg-[#16A34A] text-white shadow-lg shadow-green-600/25 transition hover:scale-105 hover:bg-[#15803D] active:scale-95 sm:h-14 sm:w-14"
      >
        <WhatsAppIcon className="h-5 w-5 sm:h-7 sm:w-7" />
      </a>
    </div>
  );
}

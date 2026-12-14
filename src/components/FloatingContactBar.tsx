"use client";

import { Phone } from "lucide-react";
import type { PublicSiteSettings } from "@/lib/types";
import { buildWhatsAppGeneralUrl } from "@/lib/pricing";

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
    <div className="fixed bottom-4 right-4 z-30 flex flex-col items-center gap-3 sm:bottom-6 sm:right-6">
      <a
        href={`tel:+${settings.phoneRaw}`}
        onClick={() => trackCtaBeacon("Telefon (Sağ Alt)")}
        aria-label={`Hemen Ara: ${settings.phoneDisplay}`}
        title={`Ara: ${settings.phoneDisplay}`}
        className="flex h-12 w-12 items-center justify-center rounded-full bg-[#2563EB] text-white shadow-xl shadow-blue-600/30 transition hover:scale-105 hover:bg-[#1D4ED8] active:scale-95 sm:h-14 sm:w-14"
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
        className="flex h-12 w-12 items-center justify-center rounded-full bg-[#16A34A] text-white shadow-xl shadow-green-600/30 transition hover:scale-105 hover:bg-[#15803D] active:scale-95 sm:h-14 sm:w-14"
      >
        <svg
          viewBox="0 0 24 24"
          fill="currentColor"
          className="h-6 w-6 sm:h-7 sm:w-7"
          aria-hidden="true"
        >
          <path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.766.461 3.492 1.336 5.016L2 22l5.156-1.352a9.93 9.93 0 0 0 4.875 1.266h.004c5.516 0 9.969-4.453 9.969-9.969S17.547 2 12.031 2zm5.805 14.18c-.246.691-1.43 1.32-1.977 1.402-.508.074-1.152.105-1.859-.117-.43-.137-.98-.32-1.688-.625-2.969-1.281-4.906-4.27-5.055-4.469-.148-.199-1.207-1.605-1.207-3.063 0-1.457.766-2.172 1.035-2.469.27-.297.59-.371.785-.371.195 0 .391.004.563.012.18.008.422-.07.66.504.246.594.836 2.043.91 2.191.074.148.121.32.023.52-.098.199-.148.32-.297.496-.148.172-.312.387-.445.52-.148.148-.305.309-.133.605.172.297.766 1.266 1.645 2.047 1.129 1.004 2.082 1.316 2.379 1.465.297.148.469.125.641-.074.172-.199.738-.859.938-1.156.199-.297.395-.246.664-.148.27.098 1.719.812 2.016.961.297.148.496.223.566.344.07.121.07.707-.176 1.398z" />
        </svg>
      </a>
    </div>
  );
}

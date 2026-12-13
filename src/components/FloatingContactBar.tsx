"use client";

import { MessageCircle, Phone } from "lucide-react";
import type { SiteSettings } from "@/lib/types";
import { buildWhatsAppGeneralUrl } from "@/lib/pricing";

export function FloatingContactBar({ settings }: { settings: SiteSettings }) {
  const waUrl = buildWhatsAppGeneralUrl(settings.whatsappNumber);

  return (
    <>
      {/* Mobile sticky dual-CTA bar (zero overlap with content) */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-zinc-200 bg-white/95 px-3 py-2.5 shadow-[0_-6px_24px_rgba(0,0,0,0.08)] backdrop-blur-md md:hidden">
        <div className="grid grid-cols-2 gap-2.5">
          <a
            href={`tel:+${settings.phoneRaw}`}
            className="flex h-11 items-center justify-center gap-2 rounded-xl border border-zinc-300 bg-white text-sm font-bold text-[#111317] active:scale-[0.99]"
          >
            <Phone className="h-4 w-4 text-[#FF5F00]" />
            <span>Hemen Ara</span>
          </a>
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-11 items-center justify-center gap-2 rounded-xl bg-[#16A34A] text-sm font-bold text-white shadow-sm active:scale-[0.99]"
          >
            <MessageCircle className="h-4 w-4" />
            <span>WhatsApp Sor</span>
          </a>
        </div>
      </div>

      {/* Desktop clean floating WhatsApp pill on bottom-right */}
      <div className="fixed bottom-6 right-6 z-30 hidden md:flex items-center gap-2.5">
        <a
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="group flex items-center gap-2.5 rounded-full bg-[#16A34A] px-5 py-3.5 text-sm font-bold text-white shadow-xl transition hover:-translate-y-0.5 hover:bg-[#15803D]"
          aria-label="WhatsApp ile Hızlı Rezervasyon"
        >
          <MessageCircle className="h-5 w-5" />
          <span>WhatsApp Müsaitlik</span>
        </a>
      </div>
    </>
  );
}

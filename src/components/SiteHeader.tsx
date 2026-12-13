"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, MessageCircle, Phone, X, ArrowRight } from "lucide-react";
import type { Announcement, SiteSettings } from "@/lib/types";
import { buildWhatsAppGeneralUrl } from "@/lib/pricing";

interface SiteHeaderProps {
  settings: SiteSettings;
  topAnnouncement?: Announcement;
}

const NAV_LINKS = [
  { href: "/arac-filosu", label: "Araç Filosu" },
  { href: "/gaziantep-havalimani-arac-kiralama", label: "Havalimanı" },
  { href: "/kampanyalar", label: "Kampanyalar" },
  { href: "/blog", label: "Blog & Rehber" },
  { href: "/hakkimizda", label: "Kurumsal" },
  { href: "/iletisim", label: "İletişim" },
];

export function SiteHeader({ settings, topAnnouncement }: SiteHeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const waUrl = buildWhatsAppGeneralUrl(settings.whatsappNumber);

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200/80 bg-white/95 backdrop-blur-md">
      {topAnnouncement && topAnnouncement.isActive && (
        <div className="bg-[#111317] px-4 py-2 text-center text-xs font-medium text-white sm:text-sm">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-3 gap-y-1">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#FF5F00]" />
              <span>{topAnnouncement.message}</span>
            </span>
            {topAnnouncement.ctaLabel && topAnnouncement.ctaHref && (
              <Link
                href={topAnnouncement.ctaHref}
                className="inline-flex items-center gap-1 font-semibold text-[#FF5F00] hover:underline"
              >
                {topAnnouncement.ctaLabel}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        </div>
      )}

      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex items-center gap-2.5 focus:outline-none"
          aria-label="Öztürk Rent A Car Ana Sayfa"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#111317] text-sm font-extrabold tracking-tight text-white">
            ÖZ
          </span>
          <div className="flex flex-col leading-none">
            <span className="text-base font-extrabold tracking-tight text-[#111317] sm:text-lg">
              ÖZTÜRK{" "}
              <span className="text-[#FF5F00]">RENT A CAR</span>
            </span>
            <span className="text-[10px] font-medium tracking-wider text-zinc-500 uppercase">
              Gaziantep · Est. 2012
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Ana Menü">
          {NAV_LINKS.map((item) => {
            const active =
              pathname === item.href ||
              (item.href !== "/" && pathname?.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                  active
                    ? "bg-orange-50 text-[#FF5F00]"
                    : "text-zinc-700 hover:bg-zinc-100 hover:text-[#111317]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <a
            href={`tel:+${settings.phoneRaw}`}
            className="hidden items-center gap-2 rounded-lg border border-zinc-200 px-3 py-2 text-sm font-semibold text-[#111317] transition hover:border-zinc-300 hover:bg-zinc-50 sm:inline-flex"
          >
            <Phone className="h-4 w-4 text-[#FF5F00]" />
            <span>{settings.phoneDisplay}</span>
          </a>

          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden items-center gap-1.5 rounded-lg bg-[#16A34A] px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-[#15803D] sm:inline-flex"
          >
            <MessageCircle className="h-4 w-4" />
            <span>WhatsApp</span>
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-200 text-[#111317] lg:hidden"
            aria-label={mobileOpen ? "Menüyü Kapat" : "Menüyü Aç"}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-zinc-200 bg-white px-4 pb-5 pt-3 lg:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobil Menü">
            {NAV_LINKS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`rounded-xl px-3.5 py-3 text-base font-semibold transition ${
                    active
                      ? "bg-orange-50 text-[#FF5F00]"
                      : "text-zinc-800 hover:bg-zinc-100"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-zinc-100 pt-4">
            <a
              href={`tel:+${settings.phoneRaw}`}
              className="flex items-center justify-center gap-2 rounded-xl border border-zinc-300 bg-white py-3 text-sm font-bold text-[#111317]"
            >
              <Phone className="h-4 w-4 text-[#FF5F00]" />
              <span>Hemen Ara</span>
            </a>
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 rounded-xl bg-[#16A34A] py-3 text-sm font-bold text-white"
            >
              <MessageCircle className="h-4 w-4" />
              <span>WhatsApp</span>
            </a>
          </div>
        </div>
      )}
    </header>
  );
}

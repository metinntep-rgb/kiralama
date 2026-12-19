"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Phone, X, ArrowRight } from "lucide-react";
import type { Announcement, PublicSiteSettings } from "@/lib/types";
import { buildWhatsAppGeneralUrl } from "@/lib/pricing";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";

interface SiteHeaderProps {
  settings: PublicSiteSettings;
  topAnnouncement?: Announcement;
}

const NAV_LINKS = [
  { href: "/", label: "Ana Sayfa" },
  { href: "/arac-filosu", label: "Araç Filosu" },
  { href: "/gaziantep-havalimani-arac-kiralama", label: "Havalimanı" },
  { href: "/transfer", label: "Transfer & Drop" },
  { href: "/kampanyalar", label: "Kampanyalar" },
  { href: "/blog", label: "Blog & Haberler" },
  { href: "/hakkimizda", label: "Kurumsal" },
  { href: "/iletisim", label: "İletişim" },
];

export function SiteHeader({ settings, topAnnouncement }: SiteHeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const waUrl = buildWhatsAppGeneralUrl(settings.whatsappNumber);

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200/90 bg-white/95 backdrop-blur-md">
      {topAnnouncement && topAnnouncement.isActive && (
        <div className="hidden bg-[#111317] px-4 py-2 text-center text-xs font-medium text-white sm:block sm:text-sm">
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

      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex shrink-0 items-center focus:outline-none"
          aria-label="Öztürk Rent A Car Ana Sayfa"
        >
          <Image
            src="/images/logo.png"
            alt="Öztürk Rent A Car Logo"
            width={116}
            height={44}
            sizes="116px"
            loading="eager"
            className="h-10 w-auto object-contain sm:h-11"
          />
        </Link>

        <nav className="hidden items-center gap-0.5 xl:flex lg:flex" aria-label="Ana Menü">
          {NAV_LINKS.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname === item.href || pathname?.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`whitespace-nowrap rounded-lg px-2.5 py-2 text-[13px] font-semibold transition-colors ${
                  active
                    ? "bg-orange-50 text-[#C44200]"
                    : "text-zinc-700 hover:bg-zinc-100 hover:text-[#111317]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <a
            href={`tel:+${settings.phoneRaw}`}
            className="hidden items-center gap-1.5 rounded-xl border border-zinc-200 px-3 py-2 text-xs font-extrabold text-[#111317] transition hover:border-[#2563EB] hover:text-[#2563EB] sm:inline-flex"
          >
            <Phone className="h-3.5 w-3.5 text-[#2563EB]" />
            <span>{settings.phoneDisplay}</span>
          </a>

          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="WhatsApp ile İletişim"
            title="WhatsApp"
            className="hidden h-9 w-9 items-center justify-center rounded-xl bg-[#16A34A] text-white shadow-xs transition hover:bg-[#15803D] sm:inline-flex"
          >
            <WhatsAppIcon className="h-5 w-5" />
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
                      ? "bg-orange-50 text-[#C44200]"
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
              className="flex items-center justify-center gap-2 rounded-xl bg-[#2563EB] py-3 text-sm font-bold text-white"
            >
              <Phone className="h-4 w-4" />
              <span>Hemen Ara</span>
            </a>
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 rounded-xl bg-[#15803D] py-3 text-sm font-bold text-white"
            >
              <WhatsAppIcon className="h-4 w-4" />
              <span>WhatsApp</span>
            </a>
          </div>
        </div>
      )}
    </header>
  );
}

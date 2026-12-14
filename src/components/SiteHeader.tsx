"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Phone, X, ArrowRight } from "lucide-react";
import type { Announcement, PublicSiteSettings } from "@/lib/types";
import { buildWhatsAppGeneralUrl } from "@/lib/pricing";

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

function WhatsAppSvg({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.766.461 3.492 1.336 5.016L2 22l5.156-1.352a9.93 9.93 0 0 0 4.875 1.266h.004c5.516 0 9.969-4.453 9.969-9.969S17.547 2 12.031 2zm5.805 14.18c-.246.691-1.43 1.32-1.977 1.402-.508.074-1.152.105-1.859-.117-.43-.137-.98-.32-1.688-.625-2.969-1.281-4.906-4.27-5.055-4.469-.148-.199-1.207-1.605-1.207-3.063 0-1.457.766-2.172 1.035-2.469.27-.297.59-.371.785-.371.195 0 .391.004.563.012.18.008.422-.07.66.504.246.594.836 2.043.91 2.191.074.148.121.32.023.52-.098.199-.148.32-.297.496-.148.172-.312.387-.445.52-.148.148-.305.309-.133.605.172.297.766 1.266 1.645 2.047 1.129 1.004 2.082 1.316 2.379 1.465.297.148.469.125.641-.074.172-.199.738-.859.938-1.156.199-.297.395-.246.664-.148.27.098 1.719.812 2.016.961.297.148.496.223.566.344.07.121.07.707-.176 1.398z" />
    </svg>
  );
}

export function SiteHeader({ settings, topAnnouncement }: SiteHeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const waUrl = buildWhatsAppGeneralUrl(settings.whatsappNumber);

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200/90 bg-white/95 backdrop-blur-md">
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

      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex shrink-0 items-center focus:outline-none"
          aria-label="Öztürk Rent A Car Ana Sayfa"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/logo.png"
            alt="Öztürk Rent A Car Logo"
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
                    ? "bg-orange-50 text-[#FF5F00]"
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
            <WhatsAppSvg className="h-5 w-5" />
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
              className="flex items-center justify-center gap-2 rounded-xl bg-[#2563EB] py-3 text-sm font-bold text-white"
            >
              <Phone className="h-4 w-4" />
              <span>Hemen Ara</span>
            </a>
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 rounded-xl bg-[#16A34A] py-3 text-sm font-bold text-white"
            >
              <WhatsAppSvg className="h-4 w-4" />
              <span>WhatsApp</span>
            </a>
          </div>
        </div>
      )}
    </header>
  );
}

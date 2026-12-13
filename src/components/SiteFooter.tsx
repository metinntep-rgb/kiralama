import Link from "next/link";
import { MapPin, Phone, Mail, Clock, ShieldCheck } from "lucide-react";
import type { PickupLocation, SiteSettings } from "@/lib/types";

interface SiteFooterProps {
  settings: SiteSettings;
  locations: PickupLocation[];
}

export function SiteFooter({ settings, locations }: SiteFooterProps) {
  return (
    <footer className="border-t border-zinc-800 bg-[#111317] pb-24 text-zinc-300 md:pb-10">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#FF5F00] text-sm font-extrabold text-white">
                ÖZ
              </span>
              <div>
                <p className="text-base font-extrabold text-white">
                  {settings.companyName}
                </p>
                <p className="text-xs text-zinc-400">2012&apos;den Beri Gaziantep</p>
              </div>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-zinc-400">
              Gaziantep araç kiralama, oto kiralama ve Gaziantep Havalimanı (GZT)
              7/24 kesintisiz araç teslimatı. Online ödeme zorunluluğu olmadan
              şeffaf fiyatlar ve hızlı WhatsApp rezervasyonu.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900/70 px-3 py-2 text-xs text-zinc-300">
              <ShieldCheck className="h-4 w-4 text-[#FF5F00]" />
              <span>Rent A Car Kaskolu &amp; Bakımlı Filo</span>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold tracking-wider text-white uppercase">
              Hızlı Sayfalar
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/arac-filosu" className="hover:text-[#FF5F00]">
                  Gaziantep Araç Filosu
                </Link>
              </li>
              <li>
                <Link
                  href="/gaziantep-havalimani-arac-kiralama"
                  className="hover:text-[#FF5F00]"
                >
                  Gaziantep Havalimanı Araç Kiralama
                </Link>
              </li>
              <li>
                <Link href="/kampanyalar" className="hover:text-[#FF5F00]">
                  Güncel Kampanyalar
                </Link>
              </li>
              <li>
                <Link href="/blog" className="hover:text-[#FF5F00]">
                  Gaziantep Blog &amp; Haberler
                </Link>
              </li>
              <li>
                <Link href="/hakkimizda" className="hover:text-[#FF5F00]">
                  Kurumsal / Hakkımızda
                </Link>
              </li>
              <li>
                <Link href="/iletisim" className="hover:text-[#FF5F00]">
                  İletişim &amp; Konum
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-bold tracking-wider text-white uppercase">
              Teslimat Noktalarımız
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {locations
                .filter((loc) => loc.isActive)
                .map((loc) => (
                  <li key={loc.id} className="flex items-start gap-2">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#FF5F00]" />
                    <Link
                      href={`/arac-filosu?alis=${encodeURIComponent(loc.shortName)}`}
                      className="hover:text-white"
                    >
                      {loc.name}
                    </Link>
                  </li>
                ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-bold tracking-wider text-white uppercase">
              7/24 Rezervasyon &amp; Destek
            </h3>
            <ul className="mt-4 space-y-3 text-sm">
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-[#FF5F00]" />
                <a
                  href={`tel:+${settings.phoneRaw}`}
                  className="font-semibold text-white hover:text-[#FF5F00]"
                >
                  {settings.phoneDisplay}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-[#FF5F00]" />
                <a href={`mailto:${settings.email}`} className="hover:text-white">
                  {settings.email}
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#FF5F00]" />
                <span>{settings.workingHours}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#FF5F00]" />
                <span className="text-zinc-400">{settings.address}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-zinc-800 pt-6 text-xs text-zinc-500 sm:flex-row">
          <p>
            © {new Date().getFullYear()} {settings.companyName}. Tüm hakları
            saklıdır.
          </p>
          <div className="flex items-center gap-4">
            <Link href="/llms.txt" className="hover:text-zinc-300">
              AI / GEO Özeti
            </Link>
            <Link href="/sitemap.xml" className="hover:text-zinc-300">
              Site Haritası
            </Link>
            <Link href="/panel" className="hover:text-zinc-300">
              Yönetici Paneli
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

import Image from "next/image";
import Link from "next/link";
import { MapPin, Phone, Mail, Clock, ShieldCheck } from "lucide-react";
import type { PickupLocation, PublicSiteSettings } from "@/lib/types";

interface SiteFooterProps {
  settings: PublicSiteSettings;
  locations: PickupLocation[];
}

export function SiteFooter({ settings, locations }: SiteFooterProps) {
  return (
    <footer className="border-t border-zinc-800 bg-[#0E1014] pb-16 text-zinc-300 md:pb-10">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-5">
          <div>
            <div className="inline-flex rounded-xl bg-white px-3.5 py-2 shadow-sm">
              <Image
                src="/images/logo.png"
                alt={settings.companyName}
                width={105}
                height={40}
                sizes="105px"
                className="h-10 w-auto object-contain"
              />
            </div>
            <p className="mt-4 text-sm leading-relaxed text-zinc-400">
              Gaziantep araç kiralama, şehirlerarası tek yön drop ve Gaziantep
              Havalimanı (GZT) 7/24 kesintisiz araç teslimatı.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900/80 px-3 py-2 text-xs text-zinc-300">
              <ShieldCheck className="h-4 w-4 text-[#FF5F00]" />
              <span>2012&apos;den Beri Kurumsal &amp; Kaskolu Filo</span>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold tracking-wider text-white uppercase">
              Hizmetlerimiz
            </h3>
            <ul className="mt-4 space-y-2 text-sm">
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
                  Havalimanı Araç Kiralama
                </Link>
              </li>
              <li>
                <Link href="/transfer" className="hover:text-[#FF5F00]">
                  Transfer &amp; Şehirlerarası Drop
                </Link>
              </li>
              <li>
                <Link
                  href="/rota-ve-maliyet-hesaplayici"
                  className="hover:text-[#FF5F00]"
                >
                  Rota &amp; Maliyet Hesaplayıcı
                </Link>
              </li>
              <li>
                <Link href="/kampanyalar" className="hover:text-[#FF5F00]">
                  Güncel Kampanyalar
                </Link>
              </li>
              <li>
                <Link href="/blog" className="hover:text-[#FF5F00]">
                  Blog &amp; Haberler
                </Link>
              </li>
              <li>
                <Link
                  href="/yapay-zeka-icin-ozturk"
                  className="hover:text-[#FF5F00]"
                >
                  Yapay Zeka Bilgi Rehberi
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
              Yasal &amp; Koşullar
            </h3>
            <ul className="mt-4 space-y-2 text-sm">
              <li>
                <Link href="/kvkk-aydinlatma-metni" className="hover:text-[#FF5F00]">
                  KVKK Aydınlatma Metni
                </Link>
              </li>
              <li>
                <Link href="/gizlilik-politikasi" className="hover:text-[#FF5F00]">
                  Gizlilik Politikası
                </Link>
              </li>
              <li>
                <Link href="/cerez-politikasi" className="hover:text-[#FF5F00]">
                  Çerez Politikası
                </Link>
              </li>
              <li>
                <Link href="/kiralama-kosullari" className="hover:text-[#FF5F00]">
                  Kiralama Koşulları
                </Link>
              </li>
              <li>
                <Link href="/iptal-ve-iade-kosullari" className="hover:text-[#FF5F00]">
                  İptal ve İade Koşulları
                </Link>
              </li>
              <li>
                <Link href="/sigorta-ve-kasko-kosullari" className="hover:text-[#FF5F00]">
                  Sigorta ve Kasko
                </Link>
              </li>
              <li>
                <Link href="/on-bilgilendirme-ve-sozlesme" className="hover:text-[#FF5F00]">
                  Ön Bilgilendirme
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
              7/24 Rezervasyon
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

        <div className="mt-10 border-t border-zinc-800 pt-6 text-center text-xs text-zinc-400 sm:text-left">
          <p>
            © {new Date().getFullYear()} {settings.companyName}. Tüm hakları
            saklıdır.
          </p>
        </div>
      </div>
    </footer>
  );
}

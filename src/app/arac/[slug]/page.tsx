import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Banknote,
  Briefcase,
  Calendar,
  Check,
  DoorOpen,
  FileCheck2,
  Fuel,
  Gauge,
  Route,
  ShieldCheck,
  UserCheck,
  UserPlus,
  Users,
  XCircle,
} from "lucide-react";
import { getPublicStore } from "@/lib/db";
import { buildVehicleJsonLd, getSiteUrl, serializeJsonLd } from "@/lib/seo";
import { formatTRY } from "@/lib/pricing";
import { resolveVehicleDetails } from "@/lib/vehicle-defaults";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { FloatingContactBar } from "@/components/FloatingContactBar";
import { VehicleGalleryClient } from "@/components/VehicleGalleryClient";
import { VehicleCard } from "@/components/VehicleCard";
import {
  VehicleDetailBookingActions,
  VehicleDetailInsuranceSection,
  VehicleInsuranceProvider,
} from "@/components/VehicleDetailInsuranceBridge";

export const revalidate = 300;

interface VehicleDetailProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: VehicleDetailProps): Promise<Metadata> {
  const { slug } = await params;
  const store = await getPublicStore();
  const vehicle = store.vehicles.find((v) => v.slug === slug);
  if (!vehicle) return { title: "Araç Bulunamadı" };

  const details = resolveVehicleDetails(vehicle);
  return {
    title: details.seoTitle,
    description: details.seoDescription,
    alternates: { canonical: `/arac/${vehicle.slug}` },
    openGraph: {
      title: details.seoTitle,
      description: details.seoDescription,
      images: [{ url: vehicle.imageUrl, alt: details.imageAlt }],
    },
  };
}

export default async function VehicleDetailPage({ params }: VehicleDetailProps) {
  const { slug } = await params;
  const store = await getPublicStore();
  const vehicle = store.vehicles.find((v) => v.slug === slug);
  if (!vehicle) notFound();

  const details = resolveVehicleDetails(vehicle);
  const topAnnouncement = store.announcements.find(
    (a) => a.isActive && a.placement === "top-bar"
  );

  const siteUrl = getSiteUrl();
  const productJsonLd = buildVehicleJsonLd(vehicle, store);
  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Ana Sayfa", item: `${siteUrl}/` },
      {
        "@type": "ListItem",
        position: 2,
        name: "Araç Filosu",
        item: `${siteUrl}/arac-filosu`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: vehicle.name,
        item: `${siteUrl}/arac/${vehicle.slug}`,
      },
    ],
  };

  const similarVehicles = store.vehicles
    .filter((v) => v.id !== vehicle.id && v.isAvailable)
    .sort((a, b) => {
      if (a.category === vehicle.category && b.category !== vehicle.category)
        return -1;
      if (b.category === vehicle.category && a.category !== vehicle.category)
        return 1;
      return a.sortOrder - b.sortOrder;
    })
    .slice(0, 3);

  return (
    <div className="min-h-screen bg-[#F4F5F7]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(productJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd) }}
      />

      <SiteHeader settings={store.settings} topAnnouncement={topAnnouncement} />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <nav aria-label="Sayfa Yolu" className="flex items-center gap-2 text-xs font-bold text-zinc-500">
          <Link href="/" className="hover:text-[#FF5F00]">
            Ana Sayfa
          </Link>
          <span>/</span>
          <Link href="/arac-filosu" className="hover:text-[#FF5F00]">
            Araç Filosu
          </Link>
          <span>/</span>
          <span className="text-[#111317]">{vehicle.name}</span>
        </nav>

        <Link
          href="/arac-filosu"
          className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-zinc-700 hover:text-[#FF5F00]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Tüm Araç Filosuna Dön</span>
        </Link>

        <VehicleInsuranceProvider>
        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start lg:gap-8">
          {/* 1. Vehicle Hero & Gallery (Mobile 1st, Desktop Top-Left) */}
          <div className="overflow-hidden rounded-3xl border border-zinc-200 bg-white p-5 shadow-xs sm:p-6 lg:col-span-7 lg:col-start-1 lg:row-start-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-md bg-orange-50 px-3 py-1 text-xs font-extrabold text-[#C44200]">
                {vehicle.category} · {details.year} Model
              </span>
              {vehicle.isAvailable ? (
                <span className="rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-bold text-[#15803D]">
                  Havalimanı &amp; Merkez Teslimata Uygun
                </span>
              ) : (
                <span className="rounded-md bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900">
                  Şu An Aktif Filoda Müsait Değil
                </span>
              )}
            </div>

            {!vehicle.isAvailable && (
              <div className="mt-4 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
                <p className="font-extrabold">
                  Bu Araç Şu An Aktif Filomuzda Müsait Değil
                </p>
                <p className="mt-1 text-xs leading-relaxed text-amber-900">
                  Gaziantep Havalimanı (GZT) ve şehir merkezinde hemen teslim
                  edebileceğimiz güncel araçlarımızı inceleyebilir veya benzer
                  sınıf için WhatsApp&apos;tan anında bilgi alabilirsiniz.
                </p>
                <Link
                  href="/arac-filosu"
                  className="mt-3 inline-flex items-center rounded-xl bg-[#C44200] px-4 py-2 text-xs font-extrabold text-white transition hover:bg-[#A63600]"
                >
                  Müsait Aktif Araçları İncele →
                </Link>
              </div>
            )}

            <h1 className="mt-2.5 text-2xl font-extrabold text-[#111317] sm:text-4xl">
              {vehicle.name}
            </h1>
            <p className="mt-1 text-sm text-zinc-500">
              Gaziantep Araç Kiralama (veya benzeri sınıf)
            </p>

            <div className="mt-4 sm:mt-5">
              <VehicleGalleryClient
                images={details.gallery}
                alt={details.imageAlt}
              />
            </div>
          </div>

          {/* 2. Pricing Tiers & Reservation Box (Mobile 2nd right under photo, Desktop Sticky Right) */}
          <div className="lg:sticky lg:top-24 lg:col-span-5 lg:col-start-8 lg:row-span-3 lg:row-start-1">
            <div className="rounded-3xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-6">
              <p className="text-xs font-extrabold tracking-wider text-[#C44200] uppercase">
                Şeffaf Fiyatlandırma
              </p>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-[#111317]">
                  {formatTRY(vehicle.dailyPrice)}
                </span>
                <span className="text-sm font-semibold text-zinc-500">
                  / gün (1–3 gün)
                </span>
              </div>

              <div className="mt-4 space-y-2 sm:mt-5 sm:space-y-2.5">
                <div className="flex items-center justify-between rounded-xl border border-zinc-100 bg-zinc-50 px-4 py-2.5 text-sm sm:py-3">
                  <span className="font-semibold text-zinc-700">
                    Günlük (1–3 Gün)
                  </span>
                  <span className="font-extrabold text-[#111317]">
                    {formatTRY(vehicle.dailyPrice)} / gün
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-orange-100 bg-orange-50/70 px-4 py-2.5 text-sm sm:py-3">
                  <span className="font-semibold text-zinc-800">
                    Haftalık Tarife (4–7 Gün)
                  </span>
                  <span className="font-extrabold text-[#C44200]">
                    {formatTRY(vehicle.weeklyDailyPrice)} / gün
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-emerald-100 bg-emerald-50/70 px-4 py-2.5 text-sm sm:py-3">
                  <div>
                    <p className="font-semibold text-zinc-800">
                      Aylık / Uzun Dönem (8+ Gün)
                    </p>
                    <p className="text-[11px] text-zinc-600">
                      30 Gün Toplam: {formatTRY(vehicle.monthlyDailyPrice * 30)}
                    </p>
                  </div>
                  <span className="font-extrabold text-[#15803D]">
                    {formatTRY(vehicle.monthlyDailyPrice)} / gün
                  </span>
                </div>
              </div>

              <VehicleDetailInsuranceSection />

              <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5 text-xs leading-relaxed text-zinc-700 sm:p-4">
                <p className="flex items-center gap-1.5 font-extrabold text-[#111317]">
                  <FileCheck2 className="h-4 w-4 text-[#16A34A]" />
                  <span>{store.settings.noPrepaymentTitle}</span>
                </p>
                <p className="mt-1">{store.settings.noPrepaymentText}</p>
              </div>

              {!vehicle.isAvailable && (
                <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950">
                  <p className="font-extrabold">
                    Bu Araç Şu An Aktif Filomuzda Müsait Değil
                  </p>
                  <p className="mt-1 leading-relaxed text-amber-900">
                    Hemen teslimata hazır 6 aktif aracımızı görüntüleyin veya
                    benzer sınıf için ekibimize yazın.
                  </p>
                  <Link
                    href="/arac-filosu"
                    className="mt-2.5 inline-flex items-center rounded-lg bg-[#C44200] px-3.5 py-2 text-xs font-extrabold text-white hover:bg-[#A63600]"
                  >
                    Müsait Aktif Araçları İncele →
                  </Link>
                </div>
              )}

              <VehicleDetailBookingActions
                vehicle={vehicle}
                locations={store.locations}
                settings={store.settings}
              />

              <div className="mt-4 flex flex-wrap justify-center gap-x-4 gap-y-1 text-[11px] font-semibold text-zinc-600">
                <Link href="/kiralama-kosullari" className="hover:text-[#C44200]">
                  Kiralama Koşulları
                </Link>
                <Link
                  href="/on-bilgilendirme-ve-sozlesme"
                  className="hover:text-[#C44200]"
                >
                  Ön Bilgilendirme
                </Link>
              </div>
            </div>
          </div>

          {/* 3. Teknik Özellikler, Açıklama & Donanım (Mobile 3rd, Desktop Left Row 2) */}
          <div className="space-y-6 lg:col-span-7 lg:col-start-1 lg:row-start-2">
            <div className="rounded-3xl border border-zinc-200 bg-white p-5 shadow-xs sm:p-6">
              <h2 className="text-base font-extrabold text-[#111317] sm:text-lg">
                Teknik Özellikler
              </h2>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div className="flex items-center gap-2.5 rounded-xl bg-zinc-50 p-3">
                  <Gauge className="h-4 w-4 text-[#FF5F00]" />
                  <div>
                    <p className="text-[11px] text-zinc-500">Şanzıman</p>
                    <p className="text-sm font-bold text-[#111317]">
                      {vehicle.transmission}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 rounded-xl bg-zinc-50 p-3">
                  <Fuel className="h-4 w-4 text-[#FF5F00]" />
                  <div>
                    <p className="text-[11px] text-zinc-500">Yakıt Tipi</p>
                    <p className="text-sm font-bold text-[#111317]">
                      {vehicle.fuel}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 rounded-xl bg-zinc-50 p-3">
                  <Users className="h-4 w-4 text-[#FF5F00]" />
                  <div>
                    <p className="text-[11px] text-zinc-500">Yolcu Kapasitesi</p>
                    <p className="text-sm font-bold text-[#111317]">
                      {vehicle.seats} Kişi
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 rounded-xl bg-zinc-50 p-3">
                  <DoorOpen className="h-4 w-4 text-[#FF5F00]" />
                  <div>
                    <p className="text-[11px] text-zinc-500">Kapı Sayısı</p>
                    <p className="text-sm font-bold text-[#111317]">
                      {vehicle.doors} Kapı
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 rounded-xl bg-zinc-50 p-3">
                  <Briefcase className="h-4 w-4 text-[#FF5F00]" />
                  <div>
                    <p className="text-[11px] text-zinc-500">Bagaj Kapasitesi</p>
                    <p className="text-sm font-bold text-[#111317]">
                      {vehicle.luggage} Valiz
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 rounded-xl bg-zinc-50 p-3">
                  <Calendar className="h-4 w-4 text-[#FF5F00]" />
                  <div>
                    <p className="text-[11px] text-zinc-500">Model Yılı</p>
                    <p className="text-sm font-bold text-[#111317]">
                      {details.year}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-zinc-200 bg-white p-5 shadow-xs sm:p-6">
              <h2 className="text-lg font-extrabold text-[#111317]">
                Araç Açıklaması ve Donanım Bilgileri
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                {vehicle.description}
              </p>

              <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {vehicle.features.map((feat) => (
                  <div
                    key={feat}
                    className="flex items-center gap-2 rounded-xl bg-zinc-50 px-3.5 py-2.5 text-sm font-semibold text-zinc-800"
                  >
                    <Check className="h-4 w-4 shrink-0 text-[#16A34A]" />
                    <span>{feat}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 4. Detaylı Kiralama, Kasko, Yakıt & İptal Şartları (Mobile 4th, Desktop Left Row 3) */}
          <div className="rounded-3xl border border-zinc-200 bg-white p-5 shadow-xs sm:p-6 lg:col-span-7 lg:col-start-1 lg:row-start-3">
            <h2 className="text-lg font-extrabold text-[#111317]">
              Kiralama, Sigorta ve Kullanım Koşulları
            </h2>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-4">
                <p className="flex items-center gap-2 text-xs font-extrabold text-[#111317] uppercase">
                  <Banknote className="h-4 w-4 text-[#16A34A]" />
                  <span>Ön Ödemesiz Rezervasyon</span>
                </p>
                <p className="mt-1.5 text-sm font-extrabold text-[#15803D]">
                  Kredi Kartı / Kapora Yok
                </p>
                <p className="mt-1 text-xs text-zinc-700">
                  Web sitemizden ön ödeme alınmaz; rezervasyonunuzu ücretsiz
                  oluşturup ödemeyi teslimatta yaparsınız.
                </p>
              </div>

              <div className="rounded-2xl border border-zinc-100 bg-zinc-50 p-4">
                <p className="flex items-center gap-2 text-xs font-extrabold text-[#111317] uppercase">
                  <Route className="h-4 w-4 text-[#FF5F00]" />
                  <span>Kilometre Sınırı</span>
                </p>
                <p className="mt-1.5 text-xs leading-relaxed font-semibold text-zinc-700">
                  {details.kmLimitText}
                </p>
              </div>

              <div className="rounded-2xl border border-zinc-100 bg-zinc-50 p-4">
                <p className="flex items-center gap-2 text-xs font-extrabold text-[#111317] uppercase">
                  <UserCheck className="h-4 w-4 text-[#FF5F00]" />
                  <span>Yaş ve Ehliyet Şartları</span>
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-zinc-700">
                  Minimum <strong>{details.minAge} yaş</strong> ve en az{" "}
                  <strong>{details.minLicenseYears} yıllık</strong> geçerli B
                  sınıfı sürücü belgesi gereklidir.
                </p>
              </div>

              <div className="rounded-2xl border border-zinc-100 bg-zinc-50 p-4">
                <p className="flex items-center gap-2 text-xs font-extrabold text-[#111317] uppercase">
                  <UserPlus className="h-4 w-4 text-[#FF5F00]" />
                  <span>Ek Sürücü Şartları</span>
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-zinc-700">
                  {details.extraDriverPolicy}
                </p>
              </div>

              <div className="rounded-2xl border border-zinc-100 bg-zinc-50 p-4 sm:col-span-2">
                <p className="flex items-center gap-2 text-xs font-extrabold text-[#111317] uppercase">
                  <ShieldCheck className="h-4 w-4 text-[#15803D]" />
                  <span>Kasko ve Sigorta Kapsamı</span>
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-zinc-700">
                  {details.insuranceInfo}{" "}
                  <a
                    href="#kasko-secimi"
                    className="font-bold text-[#C44200] hover:underline"
                  >
                    Güvence paketini seçin ↑
                  </a>{" "}
                  ·{" "}
                  <Link
                    href="/sigorta-ve-kasko-kosullari"
                    className="font-bold text-[#111317] hover:text-[#C44200] hover:underline"
                  >
                    Sigorta detayları →
                  </Link>
                </p>
              </div>

              <div className="rounded-2xl border border-zinc-100 bg-zinc-50 p-4">
                <p className="flex items-center gap-2 text-xs font-extrabold text-[#111317] uppercase">
                  <Fuel className="h-4 w-4 text-[#FF5F00]" />
                  <span>Yakıt Politikası</span>
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-zinc-700">
                  {details.fuelPolicy}
                </p>
              </div>

              <div className="rounded-2xl border border-zinc-100 bg-zinc-50 p-4">
                <p className="flex items-center gap-2 text-xs font-extrabold text-[#111317] uppercase">
                  <XCircle className="h-4 w-4 text-[#FF5F00]" />
                  <span>İptal &amp; Değişiklik Koşulları</span>
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-zinc-700">
                  {details.cancellationPolicy}{" "}
                  <Link
                    href="/iptal-ve-iade-kosullari"
                    className="font-bold text-[#C44200] hover:underline"
                  >
                    Tüm koşullar →
                  </Link>
                </p>
              </div>
            </div>
          </div>
        </div>
        </VehicleInsuranceProvider>

        {/* Benzer Araçlar */}
        {similarVehicles.length > 0 && (
          <section className="mt-14">
            <h2 className="text-2xl font-extrabold text-[#111317]">
              Benzer Kiralık Araçlar
            </h2>
            <p className="mt-1 text-sm text-zinc-600">
              Aynı sınıfta veya yakın bütçede tercih edebileceğiniz diğer
              Gaziantep araçlarımız.
            </p>
            <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-3">
              {similarVehicles.map((item) => (
                <VehicleCard
                  key={item.id}
                  vehicle={item}
                  locations={store.locations}
                  settings={store.settings}
                />
              ))}
            </div>
          </section>
        )}
      </main>

      <SiteFooter settings={store.settings} locations={store.locations} />
      <FloatingContactBar settings={store.settings} />
    </div>
  );
}

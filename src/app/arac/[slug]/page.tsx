import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Briefcase,
  Check,
  DoorOpen,
  Fuel,
  Gauge,
  MessageCircle,
  Phone,
  ShieldCheck,
  UserCheck,
  Users,
} from "lucide-react";
import { getStore } from "@/lib/db";
import { buildVehicleJsonLd } from "@/lib/seo";
import { buildWhatsAppVehicleUrl, formatTRY } from "@/lib/pricing";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { FloatingContactBar } from "@/components/FloatingContactBar";

export const dynamic = "force-dynamic";

interface VehicleDetailProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: VehicleDetailProps): Promise<Metadata> {
  const { slug } = await params;
  const store = await getStore();
  const vehicle = store.vehicles.find((v) => v.slug === slug);
  if (!vehicle) return { title: "Araç Bulunamadı" };

  return {
    title: `${vehicle.name} Kiralama — Gaziantep (${formatTRY(vehicle.dailyPrice)}/gün)`,
    description: `${vehicle.name} (${vehicle.transmission}, ${vehicle.fuel}) Gaziantep araç kiralama ve Gaziantep Havalimanı teslimat seçeneğiyle günlük ${formatTRY(vehicle.dailyPrice)} fiyatla.`,
    alternates: { canonical: `/arac/${vehicle.slug}` },
  };
}

export default async function VehicleDetailPage({ params }: VehicleDetailProps) {
  const { slug } = await params;
  const store = await getStore();
  const vehicle = store.vehicles.find((v) => v.slug === slug);
  if (!vehicle) notFound();

  const topAnnouncement = store.announcements.find(
    (a) => a.isActive && a.placement === "top-bar"
  );
  const waUrl = buildWhatsAppVehicleUrl(
    store.settings.whatsappNumber,
    vehicle,
    {}
  );
  const jsonLd = buildVehicleJsonLd(vehicle, store);

  const similarVehicles = store.vehicles
    .filter((v) => v.id !== vehicle.id && v.isAvailable)
    .slice(0, 3);

  return (
    <div className="min-h-screen bg-[#F6F7F9]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <SiteHeader settings={store.settings} topAnnouncement={topAnnouncement} />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <Link
          href="/arac-filosu"
          className="inline-flex items-center gap-2 text-sm font-bold text-zinc-600 hover:text-[#FF5F00]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Tüm Araç Filosuna Dön</span>
        </Link>

        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: Visual & Specs */}
          <div className="space-y-6 lg:col-span-7">
            <div className="overflow-hidden rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm">
              <span className="rounded-md bg-orange-50 px-3 py-1 text-xs font-extrabold text-[#FF5F00]">
                {vehicle.category}
              </span>
              <h1 className="mt-2 text-2xl font-extrabold text-[#111317] sm:text-4xl">
                {vehicle.name}
              </h1>
              <p className="mt-1 text-sm text-zinc-500">
                Gaziantep Havalimanı &amp; Merkez Ofis Teslimatlı (veya benzeri)
              </p>

              <div className="relative mt-4 aspect-[16/10] w-full rounded-2xl bg-[#F8FAFC]">
                <Image
                  src={vehicle.imageUrl}
                  alt={`${vehicle.name} Gaziantep Kiralık Araç`}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 60vw"
                  className="object-contain p-4"
                />
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div className="flex items-center gap-2.5 rounded-xl bg-zinc-50 p-3">
                  <Gauge className="h-4 w-4 text-[#FF5F00]" />
                  <div>
                    <p className="text-[11px] text-zinc-500">Vites</p>
                    <p className="text-sm font-bold text-[#111317]">
                      {vehicle.transmission}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 rounded-xl bg-zinc-50 p-3">
                  <Fuel className="h-4 w-4 text-[#FF5F00]" />
                  <div>
                    <p className="text-[11px] text-zinc-500">Yakıt</p>
                    <p className="text-sm font-bold text-[#111317]">
                      {vehicle.fuel}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 rounded-xl bg-zinc-50 p-3">
                  <Users className="h-4 w-4 text-[#FF5F00]" />
                  <div>
                    <p className="text-[11px] text-zinc-500">Kapasite</p>
                    <p className="text-sm font-bold text-[#111317]">
                      {vehicle.seats} Kişi
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 rounded-xl bg-zinc-50 p-3">
                  <DoorOpen className="h-4 w-4 text-[#FF5F00]" />
                  <div>
                    <p className="text-[11px] text-zinc-500">Kapı</p>
                    <p className="text-sm font-bold text-[#111317]">
                      {vehicle.doors} Kapı
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 rounded-xl bg-zinc-50 p-3">
                  <Briefcase className="h-4 w-4 text-[#FF5F00]" />
                  <div>
                    <p className="text-[11px] text-zinc-500">Bagaj</p>
                    <p className="text-sm font-bold text-[#111317]">
                      {vehicle.luggage} Valiz
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 rounded-xl bg-zinc-50 p-3">
                  <UserCheck className="h-4 w-4 text-[#FF5F00]" />
                  <div>
                    <p className="text-[11px] text-zinc-500">Min. Yaş</p>
                    <p className="text-sm font-bold text-[#111317]">
                      {vehicle.minAge}+ Yaş
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-extrabold text-[#111317]">
                Araç Hakkında &amp; Donanımlar
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                {vehicle.description}
              </p>

              <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {vehicle.features.map((feat) => (
                  <div
                    key={feat}
                    className="flex items-center gap-2 text-sm font-semibold text-zinc-800"
                  >
                    <Check className="h-4 w-4 shrink-0 text-[#16A34A]" />
                    <span>{feat}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Pricing Tiers & Contact */}
          <div className="lg:col-span-5">
            <div className="sticky top-24 rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm">
              <p className="text-xs font-extrabold tracking-wider text-[#FF5F00] uppercase">
                Şeffaf Tarife Tablosu
              </p>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-[#111317]">
                  {formatTRY(vehicle.dailyPrice)}
                </span>
                <span className="text-sm font-semibold text-zinc-500">
                  / gün (1–3 gün)
                </span>
              </div>

              <div className="mt-5 space-y-2.5">
                <div className="flex items-center justify-between rounded-xl border border-zinc-100 bg-zinc-50 px-4 py-3 text-sm">
                  <span className="font-semibold text-zinc-700">1–3 Günlük Kiralama</span>
                  <span className="font-extrabold text-[#111317]">
                    {formatTRY(vehicle.dailyPrice)} / gün
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-orange-100 bg-orange-50/60 px-4 py-3 text-sm">
                  <span className="font-semibold text-zinc-800">4–7 Günlük Haftalık</span>
                  <span className="font-extrabold text-[#FF5F00]">
                    {formatTRY(vehicle.weeklyDailyPrice)} / gün
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-emerald-100 bg-emerald-50/60 px-4 py-3 text-sm">
                  <span className="font-semibold text-zinc-800">8+ Gün Uzun Dönem</span>
                  <span className="font-extrabold text-[#16A34A]">
                    {formatTRY(vehicle.monthlyDailyPrice)} / gün
                  </span>
                </div>
              </div>

              <div className="mt-5 rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-xs leading-relaxed text-zinc-600">
                <p className="flex items-center gap-1.5 font-bold text-[#111317]">
                  <ShieldCheck className="h-4 w-4 text-[#FF5F00]" />
                  <span>Online Ön Ödeme Yok — Doğrudan Müsaitlik Teyidi</span>
                </p>
                <p className="mt-1">
                  Seçtiğiniz tarihler için aracın müsaitliğini WhatsApp veya telefonla
                  anında doğrulayın, ödemeyi teslimat sırasında yapın.
                </p>
              </div>

              <div className="mt-6 space-y-3">
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#16A34A] text-sm font-extrabold text-white shadow-sm transition hover:bg-[#15803D]"
                >
                  <MessageCircle className="h-5 w-5" />
                  <span>WhatsApp ile Müsaitlik Sor</span>
                </a>
                <a
                  href={`tel:+${store.settings.phoneRaw}`}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#111317] text-sm font-extrabold text-white transition hover:bg-[#FF5F00]"
                >
                  <Phone className="h-4 w-4" />
                  <span>Hemen Ara: {store.settings.phoneDisplay}</span>
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Similar Vehicles */}
        {similarVehicles.length > 0 && (
          <section className="mt-14">
            <h2 className="text-xl font-extrabold text-[#111317]">
              Benzer Kiralık Araçlar
            </h2>
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
              {similarVehicles.map((item) => (
                <Link
                  key={item.id}
                  href={`/arac/${item.slug}`}
                  className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm transition hover:border-[#FF5F00]"
                >
                  <p className="text-xs font-bold text-[#FF5F00]">{item.category}</p>
                  <p className="mt-0.5 text-base font-extrabold text-[#111317]">
                    {item.name}
                  </p>
                  <p className="mt-1 text-sm font-bold text-zinc-700">
                    {formatTRY(item.dailyPrice)} / gün
                  </p>
                </Link>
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

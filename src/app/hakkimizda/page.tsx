import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck, Award, Users, ArrowRight } from "lucide-react";
import { getStore } from "@/lib/db";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { FloatingContactBar } from "@/components/FloatingContactBar";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Kurumsal & Hakkımızda — 2012'den Beri Gaziantep",
  description:
    "2012 yılından bu yana Gaziantep'te güvenilir araç kiralama ve havalimanı filo teslimatı sunan Öztürk Rent A Car kurumsal bilgileri.",
  alternates: { canonical: "/hakkimizda" },
};

export default async function AboutPage() {
  const store = await getStore();
  const topAnnouncement = store.announcements.find(
    (a) => a.isActive && a.placement === "top-bar"
  );

  return (
    <div className="min-h-screen bg-white">
      <SiteHeader settings={store.settings} topAnnouncement={topAnnouncement} />

      <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <p className="text-xs font-extrabold tracking-wider text-[#FF5F00] uppercase">
          Kurumsal
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[#111317] sm:text-4xl">
          2012&apos;den Beri Gaziantep&apos;te Güvenilir Yol Arkadaşınız
        </h1>
        <p className="mt-4 text-base leading-relaxed text-zinc-600">
          {store.settings.companyName}, 2012 yılından bu yana Gaziantep şehir
          merkezi ve Gaziantep Havalimanı (GZT) lokasyonlarında bireysel ve
          kurumsal misafirlere bakımlı, yeni model ve rent a car kaskolu araç
          kiralama hizmeti sunmaktadır.
        </p>
        <p className="mt-4 text-base leading-relaxed text-zinc-600">
          Şeffaf fiyat politikamız gereği web sitemizde hiçbir gizli ücret veya
          zorunlu online ön ödeme bulunmaz. Müşterilerimiz kiralama tarihlerini ve
          teslim noktasını seçerek güncel fiyatları görür, tek tıkla WhatsApp veya
          telefon hattımız üzerinden ekibimizle doğrudan iletişim kurar.
        </p>

        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-3">
          <div className="rounded-2xl border border-zinc-200 p-6">
            <Award className="h-7 w-7 text-[#FF5F00]" />
            <h2 className="mt-4 text-lg font-extrabold text-[#111317]">
              14+ Yıllık Yerel Deneyim
            </h2>
            <p className="mt-2 text-sm text-zinc-600">
              Gaziantep&apos;in her bölgesini ve havalimanı operasyonunu bilen
              deneyimli saha ekibi.
            </p>
          </div>
          <div className="rounded-2xl border border-zinc-200 p-6">
            <ShieldCheck className="h-7 w-7 text-[#FF5F00]" />
            <h2 className="mt-4 text-lg font-extrabold text-[#111317]">
              Tam Bakımlı &amp; Kaskolu Filo
            </h2>
            <p className="mt-2 text-sm text-zinc-600">
              Her teslimat öncesi teknik kontrol, iç-dış detaylı temizlik ve tam
              rent a car sigorta güvencesi.
            </p>
          </div>
          <div className="rounded-2xl border border-zinc-200 p-6">
            <Users className="h-7 w-7 text-[#FF5F00]" />
            <h2 className="mt-4 text-lg font-extrabold text-[#111317]">
              7/24 Doğrudan İletişim
            </h2>
            <p className="mt-2 text-sm text-zinc-600">
              Çağrı merkezi kuyruğu olmadan doğrudan Şahinbey merkez ve havalimanı
              ekibimizle iletişim.
            </p>
          </div>
        </div>

        <div className="mt-10">
          <Link
            href="/arac-filosu"
            className="inline-flex items-center gap-2 rounded-xl bg-[#FF5F00] px-6 py-3.5 text-sm font-extrabold text-white"
          >
            <span>Araç Filomuzu İnceleyin</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </main>

      <SiteFooter settings={store.settings} locations={store.locations} />
      <FloatingContactBar settings={store.settings} />
    </div>
  );
}

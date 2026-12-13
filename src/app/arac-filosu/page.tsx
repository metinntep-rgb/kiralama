import type { Metadata } from "next";
import { getStore } from "@/lib/db";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { FloatingContactBar } from "@/components/FloatingContactBar";
import { FleetCatalogClient } from "@/components/FleetCatalogClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Gaziantep Kiralık Araç Filosu ve Güncel Fiyatlar",
  description:
    "Gaziantep oto kiralama ve rent a car filomuzdaki ekonomik, otomatik sedan, SUV ve VIP araçların günlük ve haftalık fiyatlarını karşılaştırın, WhatsApp ile anında ayırtın.",
  alternates: { canonical: "/arac-filosu" },
};

interface FleetPageProps {
  searchParams: Promise<{
    alis?: string;
    iade?: string;
    alisTarih?: string;
    alisSaat?: string;
    iadeTarih?: string;
    iadeSaat?: string;
  }>;
}

export default async function FleetPage({ searchParams }: FleetPageProps) {
  const params = await searchParams;
  const store = await getStore();
  const topAnnouncement = store.announcements.find(
    (a) => a.isActive && a.placement === "top-bar"
  );

  return (
    <div className="min-h-screen bg-[#F6F7F9]">
      <SiteHeader settings={store.settings} topAnnouncement={topAnnouncement} />

      <main>
        <section className="border-b border-zinc-200 bg-white py-8 sm:py-10">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <p className="text-xs font-extrabold tracking-wider text-[#FF5F00] uppercase">
              Öztürk Rent A Car Filo
            </p>
            <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#111317] sm:text-4xl">
              Gaziantep Araç Kiralama Filosu ve Fiyatlar
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-zinc-600 sm:text-base">
              Tarih aralığınızı seçtiğinizde toplam kiralama tutarı otomatik
              hesaplanır. Müsaitlik teyidi için beğendiğiniz araçta WhatsApp veya
              telefon butonuna tıklamanız yeterlidir.
            </p>
          </div>
        </section>

        <FleetCatalogClient
          vehicles={store.vehicles}
          locations={store.locations}
          settings={store.settings}
          initialQuery={{
            pickupLocation: params.alis,
            returnLocation: params.iade,
            pickupDate: params.alisTarih,
            pickupTime: params.alisSaat,
            returnDate: params.iadeTarih,
            returnTime: params.iadeSaat,
          }}
        />
      </main>

      <SiteFooter settings={store.settings} locations={store.locations} />
      <FloatingContactBar settings={store.settings} />
    </div>
  );
}

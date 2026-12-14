import type { Metadata } from "next";
import { Plane, Clock, ShieldCheck, CheckCircle2, Phone } from "lucide-react";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";
import { getPublicStore } from "@/lib/db";
import { buildWhatsAppGeneralUrl } from "@/lib/pricing";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { FloatingContactBar } from "@/components/FloatingContactBar";
import { SmartCalendarWidget } from "@/components/SmartCalendarWidget";

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const store = await getPublicStore();
  const page = store.pages.airport;
  return {
    title: page.seoTitle || page.title,
    description: page.seoDescription || page.subtitle,
    keywords: [
      "gaziantep havalimanı araç kiralama",
      "gaziantep havalimanı rent a car",
      "gaziantep havalimanı oto kiralama",
      "GZT araç kiralama",
    ],
    alternates: { canonical: "/gaziantep-havalimani-arac-kiralama" },
  };
}

export default async function AirportPage() {
  const store = await getPublicStore();
  const page = store.pages.airport;
  const topAnnouncement = store.announcements.find(
    (a) => a.isActive && a.placement === "top-bar"
  );
  const waUrl = buildWhatsAppGeneralUrl(
    store.settings.whatsappNumber,
    "Merhaba, Gaziantep Havalimanı (GZT) araç teslimatı için müsaitlik ve fiyat bilgisi almak istiyorum."
  );

  return (
    <div className="min-h-screen bg-white">
      <SiteHeader settings={store.settings} topAnnouncement={topAnnouncement} />

      <main>
        <section className="bg-[#0E1014] py-12 text-white sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#FF5F00]/20 px-3.5 py-1 text-xs font-bold text-[#FF5F00]">
              <Plane className="h-3.5 w-3.5" />
              <span>{page.eyebrow}</span>
            </span>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-5xl">
              {page.title}
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-zinc-300 sm:text-base">
              {page.subtitle}
            </p>

            <div className="mt-8">
              <SmartCalendarWidget
                locations={store.locations}
                initialPickup="Gaziantep Havalimanı"
                initialReturn="Gaziantep Havalimanı"
              />
            </div>
          </div>
        </section>

        <section className="py-14 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            {page.body && (
              <p className="mb-8 max-w-3xl text-base leading-relaxed text-zinc-600">
                {page.body}
              </p>
            )}

            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              <div className="rounded-2xl border border-zinc-200 p-6">
                <Plane className="h-7 w-7 text-[#FF5F00]" />
                <h2 className="mt-4 text-lg font-extrabold text-[#111317]">
                  Gelen Yolcu Kapısında Karşılama
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                  Uçuş kodunuzu paylaştığınızda ekibimiz uçağınız rötar yapsa bile
                  iniş saatinizde terminal çıkışında sizi bekler.
                </p>
              </div>
              <div className="rounded-2xl border border-zinc-200 p-6">
                <Clock className="h-7 w-7 text-[#FF5F00]" />
                <h2 className="mt-4 text-lg font-extrabold text-[#111317]">
                  5 Dakikada Teslimat &amp; İade
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                  Terminal dışı servis beklemeden doğrudan havalimanı otoparkında
                  sözleşmenizi tamamlayıp yola çıkarsınız.
                </p>
              </div>
              <div className="rounded-2xl border border-zinc-200 p-6">
                <ShieldCheck className="h-7 w-7 text-[#FF5F00]" />
                <h2 className="mt-4 text-lg font-extrabold text-[#111317]">
                  Şehir Merkezine Kolay Teslim
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                  Aracınızı Havalimanı&apos;ndan teslim alıp Şahinbey merkez
                  ofisimize iade etme esnekliğinden faydalanabilirsiniz.
                </p>
              </div>
            </div>

            <div className="mt-10 flex flex-col items-start justify-between gap-6 rounded-3xl bg-[#F4F5F7] p-8 md:flex-row md:items-center">
              <div>
                <h3 className="flex items-center gap-2 text-xl font-extrabold text-[#111317]">
                  <CheckCircle2 className="h-5 w-5 text-[#16A34A]" />
                  <span>Uçuşunuz Bugün mü? Hemen Teyit Alın</span>
                </h3>
                <p className="mt-1 text-sm text-zinc-600">
                  Anlık havalimanı araç müsaitliği için 7/24 WhatsApp veya telefon
                  hattımızdan ekibimize ulaşabilirsiniz.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#16A34A] px-5 py-3 text-sm font-extrabold text-white"
                >
                  <WhatsAppIcon className="h-4 w-4" />
                  <span>WhatsApp ile İletişim</span>
                </a>
                <a
                  href={`tel:+${store.settings.phoneRaw}`}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#111317] px-5 py-3 text-sm font-extrabold text-white"
                >
                  <Phone className="h-4 w-4" />
                  <span>{store.settings.phoneDisplay}</span>
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter settings={store.settings} locations={store.locations} />
      <FloatingContactBar settings={store.settings} />
    </div>
  );
}

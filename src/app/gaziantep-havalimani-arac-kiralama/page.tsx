import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Phone,
  Plane,
  ShieldCheck,
} from "lucide-react";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";
import { getPublicStore } from "@/lib/db";
import { buildWhatsAppGeneralUrl } from "@/lib/pricing";
import { buildFaqJsonLd, serializeJsonLd } from "@/lib/seo";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { FloatingContactBar } from "@/components/FloatingContactBar";
import { SmartCalendarWidget } from "@/components/SmartCalendarWidget";
import { VehicleCard } from "@/components/VehicleCard";
import { RentalProcessSection } from "@/components/RentalProcessSection";
import { GoogleReviewsSection } from "@/components/GoogleReviewsSection";

export const revalidate = 300;

const AIRPORT_FAQS = [
  {
    id: "gzt-faq-1",
    question: "Gaziantep Havalimanı'nda gece uçuşlarında veya rötarda teslimat yapılıyor mu?",
    answer:
      "Evet. Gaziantep Havalimanı (GZT) İç Hatlar ve Dış Hatlar çıkışında 7/24 karşılama yapıyoruz. Uçuş kodunuzu paylaştığınızda uçağınız rötar yapsa bile personelimiz güncel iniş saatinize göre terminal kapısında hazır bekler.",
    isActive: true,
  },
  {
    id: "gzt-faq-2",
    question: "Havalimanı araç kiralamada online ön ödeme veya kredi kartı zorunlu mu?",
    answer:
      "Web sitemizden online kredi kartı ön ödemesi veya kapora alınmaz. Tarih ve aracınızı seçip WhatsApp veya telefonla onay alarak aracınızı adınıza ayırtabilir, ödemeyi teslimatta yapabilirsiniz.",
    isActive: true,
  },
  {
    id: "gzt-faq-3",
    question: "Bebek koltuğu ve ek sürücü ücretli mi?",
    answer:
      "Hayır. Öztürk Rent A Car'da bebek/çocuk koltuğu ve ek sürücü tanımlama (en az 23 yaş ve 2 yıl ehliyet şartıyla) tamamen ücretsizdir. Rezervasyon penceresinden tek tıkla eklemeniz yeterlidir.",
    isActive: true,
  },
  {
    id: "gzt-faq-4",
    question: "Gaziantep Havalimanı'nda araç kiralama yaş, ehliyet ve km şartları nelerdir?",
    answer:
      "Tüm araç gruplarımızda en az 23 yaş ve en az 2 yıllık geçerli B sınıfı (veya uluslararası) sürücü belgesi yeterlidir. Standart günlük kilometre sınırı 200 km, haftalık 1.400 km, aylık 4.000 km'dir.",
    isActive: true,
  },
  {
    id: "gzt-faq-5",
    question: "GZT Havalimanı'ndan aldığım aracı şehir merkezinde veya başka ilde bırakabilir miyim?",
    answer:
      "Evet. Aracınızı Şahinbey Kavaklık merkez ofisimizde, Otogar'da veya Tek Yön Drop hizmetimizle Şanlıurfa, Adana, Diyarbakır, Mardin, Kahramanmaraş ve çevre illerde teslim edebilirsiniz.",
    isActive: true,
  },
];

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

  const airportVehicles = store.vehicles
    .filter((v) => v.isAvailable)
    .sort((a, b) => {
      if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
      return a.sortOrder - b.sortOrder;
    })
    .slice(0, 6);

  const airportFaqJsonLd = buildFaqJsonLd(AIRPORT_FAQS);

  return (
    <div className="min-h-screen bg-[#F4F5F7]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(airportFaqJsonLd) }}
      />

      <SiteHeader settings={store.settings} topAnnouncement={topAnnouncement} />

      <main>
        <section className="bg-[#0E1014] py-10 text-white sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#FF5F00]/40 bg-[#FF5F00]/15 px-3.5 py-1 text-xs font-bold text-orange-200">
              <Plane className="h-3.5 w-3.5 text-[#FF5F00]" />
              <span>{page.eyebrow}</span>
            </span>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-5xl">
              {page.title}
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-zinc-300 sm:text-base">
              {page.subtitle}
            </p>

            <div className="mt-7 sm:mt-8">
              <SmartCalendarWidget
                locations={store.locations}
                initialPickup="Gaziantep Havalimanı"
                initialReturn="Gaziantep Havalimanı"
              />
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3 text-xs font-semibold text-zinc-200 sm:grid-cols-4 sm:text-sm">
              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3.5 py-3">
                <Plane className="h-4 w-4 shrink-0 text-[#FF5F00]" />
                <span>7/24 GZT Kapıda Teslim</span>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3.5 py-3">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#FF5F00]" />
                <span>Online Ön Ödeme Yok</span>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3.5 py-3">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#FF5F00]" />
                <span>Ücretsiz Ek Sürücü</span>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3.5 py-3">
                <Clock className="h-4 w-4 shrink-0 text-[#FF5F00]" />
                <span>Ücretsiz Bebek Koltuğu</span>
              </div>
            </div>
          </div>
        </section>

        {/* Featured Airport Vehicles (Direct Conversion Section) */}
        <section className="py-12 sm:py-18">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-extrabold tracking-wider text-[#C44200] uppercase">
                  GZT Havalimanı Hazır Filo
                </p>
                <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#111317] sm:text-3xl">
                  Gaziantep Havalimanı Teslimatlı Kiralık Araçlar
                </h2>
                <p className="mt-2 max-w-2xl text-sm text-zinc-600 sm:text-base">
                  Uçağınız indiğinde kapıda teslim alabileceğiniz güncel araç
                  modellerimiz. Ücretsiz bebek koltuğu ve ek sürücü dahil hemen
                  ayırtın.
                </p>
              </div>
              <Link
                href="/arac-filosu?alis=Gaziantep%20Havaliman%C4%B1"
                className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#111317] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#C44200]"
              >
                <span>Tüm GZT Filosunu Gör ({store.vehicles.length})</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {airportVehicles.map((vehicle) => (
                <VehicleCard
                  key={vehicle.id}
                  vehicle={vehicle}
                  locations={store.locations}
                  settings={store.settings}
                  query={{
                    pickupLocation: "Gaziantep Havalimanı",
                    returnLocation: "Gaziantep Havalimanı",
                  }}
                />
              ))}
            </div>
          </div>
        </section>

        {/* Airport Advantages */}
        <section className="border-y border-zinc-200 bg-white py-14 sm:py-18">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            {page.body && (
              <p className="mb-8 max-w-3xl text-sm leading-relaxed text-zinc-600 sm:text-base">
                {page.body}
              </p>
            )}

            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              <div className="rounded-2xl border border-zinc-200 bg-[#F8F9FA] p-6">
                <Plane className="h-7 w-7 text-[#FF5F00]" />
                <h2 className="mt-4 text-lg font-extrabold text-[#111317]">
                  Gelen Yolcu Kapısında Karşılama
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                  Uçuş kodunuzu paylaştığınızda ekibimiz uçağınız rötar yapsa bile
                  iniş saatinizde terminal çıkışında sizi bekler.
                </p>
              </div>
              <div className="rounded-2xl border border-zinc-200 bg-[#F8F9FA] p-6">
                <Clock className="h-7 w-7 text-[#FF5F00]" />
                <h2 className="mt-4 text-lg font-extrabold text-[#111317]">
                  5 Dakikada Teslimat &amp; İade
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                  Terminal dışı servis beklemeden doğrudan havalimanı otoparkında
                  sözleşmenizi tamamlayıp yola çıkarsınız.
                </p>
              </div>
              <div className="rounded-2xl border border-zinc-200 bg-[#F8F9FA] p-6">
                <ShieldCheck className="h-7 w-7 text-[#FF5F00]" />
                <h2 className="mt-4 text-lg font-extrabold text-[#111317]">
                  Şehir Merkezine &amp; Çevre İllere İade
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                  Aracınızı Havalimanı&apos;ndan teslim alıp Şahinbey merkez
                  ofisimizde ya da Tek Yön Drop ile çevre illerde bırakabilirsiniz.
                </p>
              </div>
            </div>

            <div className="mt-10 flex flex-col items-start justify-between gap-6 rounded-3xl bg-[#111317] p-7 text-white md:flex-row md:items-center sm:p-8">
              <div>
                <h3 className="flex items-center gap-2 text-xl font-extrabold text-white">
                  <CheckCircle2 className="h-5 w-5 text-[#22C55E]" />
                  <span>Uçuşunuz Bugün mü? Hemen Teyit Alın</span>
                </h3>
                <p className="mt-1 text-sm text-zinc-300">
                  Anlık havalimanı araç müsaitliği için 7/24 WhatsApp veya telefon
                  hattımızdan ekibimize ulaşabilirsiniz.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#15803D] px-5 py-3 text-sm font-extrabold text-white transition hover:bg-[#166534]"
                >
                  <WhatsAppIcon className="h-4 w-4" />
                  <span>WhatsApp ile İletişim</span>
                </a>
                <a
                  href={`tel:+${store.settings.phoneRaw}`}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#C44200] px-5 py-3 text-sm font-extrabold text-white transition hover:bg-[#A63600]"
                >
                  <Phone className="h-4 w-4" />
                  <span>{store.settings.phoneDisplay}</span>
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* 3-Step Airport Delivery Guide */}
        <RentalProcessSection variant="airport" />

        {/* Verified Google Reviews */}
        <GoogleReviewsSection reviews={store.reviews} settings={store.settings} />

        {/* GZT Airport Specific FAQs */}
        <section className="bg-white py-14 sm:py-18">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <p className="text-xs font-extrabold tracking-wider text-[#C44200] uppercase">
                GZT Havalimanı SSS
              </p>
              <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#111317] sm:text-3xl">
                Gaziantep Havalimanı Araç Kiralama Hakkında Merak Edilenler
              </h2>
            </div>

            <div className="mt-8 space-y-3">
              {AIRPORT_FAQS.map((faq) => (
                <details
                  key={faq.id}
                  className="group rounded-2xl border border-zinc-200 bg-[#F8F9FA] p-5 shadow-xs"
                >
                  <summary className="cursor-pointer list-none text-sm font-extrabold text-[#111317] sm:text-base">
                    <div className="flex items-center justify-between gap-4">
                      <span>{faq.question}</span>
                      <span className="text-lg font-bold text-[#C44200] transition group-open:rotate-45">
                        +
                      </span>
                    </div>
                  </summary>
                  <p className="mt-3 text-sm leading-relaxed text-zinc-600">
                    {faq.answer}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      <SiteFooter settings={store.settings} locations={store.locations} />
      <FloatingContactBar settings={store.settings} />
    </div>
  );
}

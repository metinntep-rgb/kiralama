import type { Metadata } from "next";
import Link from "next/link";
import { Calculator, HelpCircle } from "lucide-react";
import { getPublicStore } from "@/lib/db";
import { buildFaqJsonLd, getSiteUrl, serializeJsonLd } from "@/lib/seo";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { FloatingContactBar } from "@/components/FloatingContactBar";
import { RouteCostCalculatorClient } from "@/components/RouteCostCalculatorClient";

export const revalidate = 300;

const CALC_FAQS = [
  {
    question: "Gaziantep rota ve yakıt maliyeti hesaplayıcı nasıl çalışır?",
    answer:
      "Seçtiğiniz şehirlerarası rota veya özel kilometre değeri, seçilen aracın ortalama yakıt tüketimi ve kiralama gün sayısına göre 1-3 gün, 4-7 gün (indirimli) veya 8+ gün (aylık avantajlı) gerçek filo tarifemiz üzerinden tahmini toplam bütçeyi hesaplar.",
  },
  {
    question: "Hesaplayıcıdaki yakıt tutarı kesin midir?",
    answer:
      "Yakıt tutarı ortalama fabrika/yol tüketimi ve güncel tahmini litre/kWh fiyatı üzerinden bilgi amaçlı hesaplanır. Sürüş tarzı, klima ve trafik durumuna göre değişiklik gösterebilir; litre fiyatını dilediğiniz gibi güncelleyebilirsiniz.",
  },
  {
    question: "Günlük 200 km sınırını aşarsam ne olur?",
    answer:
      "Standart kiralama limitimiz günlük 200 km (haftalık 1.400 km, aylık 4.000 km)'dir. Uzun yol planınız bu sınırı aşıyorsa rezervasyon öncesinde WhatsApp üzerinden ek kilometre paketi veya tek yön Drop seçeneği hakkında net bilgi alabilirsiniz.",
  },
  {
    question: "Online ödeme veya kredi kartı ön çekimi yapılıyor mu?",
    answer:
      "Hayır. Öztürk Rent A Car web sitesinde online kredi kartı ödemesi alınmaz. Hesapladığınız rota ve araç için WhatsApp veya telefonla saniyeler içinde müsaitlik teyidi alarak teslimatta ödeme yapabilirsiniz.",
  },
];

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Gaziantep Rota, Yakıt & Araç Kiralama Maliyet Hesaplayıcı",
    description:
      "Gaziantep'ten Halfeti, Şanlıurfa, Göbeklitepe, Adana, Mardin ve Diyarbakır'a araç kiralama + tahmini yakıt + tek yön drop bütçenizi saniyeler içinde hesaplayın.",
    alternates: { canonical: "/rota-ve-maliyet-hesaplayici" },
  };
}

export default async function RouteCalculatorPage() {
  const store = await getPublicStore();
  const topAnnouncement = store.announcements.find(
    (a) => a.isActive && a.placement === "top-bar"
  );
  const siteUrl = getSiteUrl();

  const webAppJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "Gaziantep Rota, Yakıt & Araç Kiralama Maliyet Hesaplayıcı",
    url: `${siteUrl}/rota-ve-maliyet-hesaplayici`,
    applicationCategory: "TravelApplication",
    operatingSystem: "All",
    offers: { "@type": "Offer", price: "0", priceCurrency: "TRY" },
    provider: {
      "@type": "AutoRental",
      name: store.settings.companyName,
      url: siteUrl,
    },
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Ana Sayfa", item: `${siteUrl}/` },
      {
        "@type": "ListItem",
        position: 2,
        name: "Rota & Maliyet Hesaplayıcı",
        item: `${siteUrl}/rota-ve-maliyet-hesaplayici`,
      },
    ],
  };

  const faqJsonLd = buildFaqJsonLd(CALC_FAQS);

  return (
    <div className="min-h-screen bg-[#F6F7F9]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(webAppJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(faqJsonLd) }}
      />

      <SiteHeader settings={store.settings} topAnnouncement={topAnnouncement} />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        <nav
          aria-label="Sayfa Yolu"
          className="flex flex-wrap items-center gap-2 text-xs font-bold text-zinc-500"
        >
          <Link href="/" className="hover:text-[#FF5F00]">
            Ana Sayfa
          </Link>
          <span>/</span>
          <span className="text-[#111317]">Rota &amp; Maliyet Hesaplayıcı</span>
        </nav>

        <div className="mt-4 max-w-3xl">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1 text-xs font-extrabold text-[#C44200]">
            <Calculator className="h-3.5 w-3.5" />
            Ücretsiz Seyahat Planlama Aracı
          </p>
          <h1 className="mt-2.5 text-3xl font-extrabold tracking-tight text-[#111317] sm:text-4xl">
            Gaziantep Rota, Yakıt ve Araç Kiralama Maliyet Hesaplayıcı
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-zinc-600 sm:text-base">
            Halfeti, Göbeklitepe, Şanlıurfa, Adana (Çukurova Havalimanı),
            Mardin veya kendi belirlediğiniz kilometre için{" "}
            <strong>güncel filo fiyatlarımız</strong>,{" "}
            <strong>tahmini yakıt tüketimi</strong> ve{" "}
            <strong>200 km limit kontrolünü</strong> anında görün.
          </p>
        </div>

        <div className="mt-8">
          <RouteCostCalculatorClient
            vehicles={store.vehicles}
            transfers={store.transfers}
            settings={store.settings}
          />
        </div>

        {/* Helpful FAQs */}
        <section className="mt-12 max-w-4xl">
          <h2 className="flex items-center gap-2 text-xl font-extrabold text-[#111317] sm:text-2xl">
            <HelpCircle className="h-5 w-5 text-[#FF5F00]" />
            <span>Sıkça Sorulan Sorular</span>
          </h2>
          <div className="mt-4 space-y-3">
            {CALC_FAQS.map((faq, idx) => (
              <details
                key={idx}
                open={idx === 0}
                className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs"
              >
                <summary className="cursor-pointer list-none text-sm font-extrabold text-[#111317] sm:text-base">
                  {faq.question}
                </summary>
                <p className="mt-2.5 text-sm leading-relaxed text-zinc-600">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <SiteFooter settings={store.settings} locations={store.locations} />
      <FloatingContactBar settings={store.settings} />
    </div>
  );
}

import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  MapPin,
  Navigation,
  Plane,
} from "lucide-react";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";
import { getPublicStore } from "@/lib/db";
import { buildFaqJsonLd, serializeJsonLd } from "@/lib/seo";
import { buildWhatsAppGeneralUrl } from "@/lib/pricing";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { FloatingContactBar } from "@/components/FloatingContactBar";
import { SmartCalendarWidget } from "@/components/SmartCalendarWidget";
import { GoogleReviewsSection } from "@/components/GoogleReviewsSection";
import { VehicleCard } from "@/components/VehicleCard";
import { WelcomeCampaignModal } from "@/components/WelcomeCampaignModal";
import { SafeImage } from "@/components/SafeImage";

export const revalidate = 300;

export default async function HomePage() {
  const store = await getPublicStore();
  const {
    settings,
    locations,
    vehicles,
    campaigns,
    posts,
    announcements,
    reviews,
    faqs,
    pages,
  } = store;

  const homePage = pages.home;
  const topAnnouncement = announcements.find(
    (a) => a.isActive && a.placement === "top-bar"
  );

  const featuredVehicles = vehicles
    .filter((v) => v.isAvailable)
    .sort((a, b) => {
      if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
      return a.sortOrder - b.sortOrder;
    })
    .slice(0, 6);

  const activeCampaigns = campaigns
    .filter((c) => c.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const latestPosts = posts
    .filter((p) => p.isPublished)
    .sort((a, b) => (b.publishedAt > a.publishedAt ? 1 : -1))
    .slice(0, 3);

  const activeFaqs = faqs.filter((f) => f.isActive);
  const faqJsonLd = buildFaqJsonLd(activeFaqs);

  return (
    <div className="min-h-screen bg-[#F6F7F9]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(faqJsonLd) }}
      />

      <SiteHeader settings={settings} topAnnouncement={topAnnouncement} />

      <main>
        {/* Clean Minimal Hero with Floating Search Card */}
        <section className="relative">
          {/* Top Visual Backdrop (Card floats cleanly over the bottom edge) */}
          <div className="pointer-events-none absolute inset-x-0 bottom-20 top-0 overflow-hidden bg-[#0E1014] sm:bottom-16">
            <SafeImage
              src={settings.heroImage}
              alt="Gaziantep Araç Kiralama — Öztürk Rent A Car"
              fill
              priority
              fetchPriority="high"
              sizes="100vw"
              className="object-cover object-center opacity-70"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#0E1014]/70 via-[#0E1014]/55 to-[#0E1014]/85" />
          </div>

          <div className="relative mx-auto max-w-7xl px-4 pb-6 pt-8 sm:px-6 sm:pb-10 sm:pt-14 lg:px-8">
            <div className="max-w-2xl text-white">
              <h1 className="text-[28px] leading-[1.15] font-extrabold tracking-tight text-white sm:text-5xl sm:leading-[1.1]">
                {settings.heroTitle || homePage.title}
              </h1>
              <p className="mt-2.5 text-sm leading-relaxed text-zinc-200 sm:mt-3 sm:text-lg">
                {settings.heroSubtitle ||
                  "Gaziantep Havalimanı (GZT) ve şehir merkezinde 7/24 teslimat, şeffaf fiyat ve ön ödemesiz rezervasyon."}
              </p>
            </div>

            <div className="mt-6 sm:mt-8">
              <SmartCalendarWidget locations={locations} />
            </div>
          </div>
        </section>

        {/* Featured Fleet */}
        <section className="py-10 sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-xs font-extrabold tracking-wider text-[#C44200] uppercase">
                  Araç Filosu
                </p>
                <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-[#111317] sm:text-3xl">
                  Öne Çıkan Araçlarımız
                </h2>
              </div>
              <Link
                href="/arac-filosu"
                className="inline-flex shrink-0 items-center gap-1.5 text-xs font-extrabold text-[#C44200] hover:underline sm:text-sm"
              >
                <span>Tüm Filo ({vehicles.length})</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-5">
              {featuredVehicles.map((vehicle) => (
                <VehicleCard
                  key={vehicle.id}
                  vehicle={vehicle}
                  locations={locations}
                  settings={settings}
                />
              ))}
            </div>
          </div>
        </section>

        {/* Clean 3-Card Core Services & Local Delivery Strip */}
        <section className="border-y border-zinc-200 bg-white py-10 sm:py-14">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <Link
                href="/gaziantep-havalimani-arac-kiralama"
                className="group rounded-2xl border border-zinc-200 bg-[#F8F9FA] p-5 transition hover:border-[#C44200] hover:bg-white"
              >
                <Plane className="h-5 w-5 text-[#FF5F00]" />
                <h2 className="mt-3 text-base font-extrabold text-[#111317] group-hover:text-[#C44200]">
                  7/24 Gaziantep Havalimanı (GZT)
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-zinc-600">
                  Uçuş kodunuzla rötar korumalı terminal çıkışı karşılama ve 5
                  dakikada hızlı teslimat.
                </p>
              </Link>

              <Link
                href="/arac-filosu"
                className="group rounded-2xl border border-zinc-200 bg-[#F8F9FA] p-5 transition hover:border-[#C44200] hover:bg-white"
              >
                <CheckCircle2 className="h-5 w-5 text-[#15803D]" />
                <h2 className="mt-3 text-base font-extrabold text-[#111317] group-hover:text-[#C44200]">
                  Ön Ödeme Yok · Ücretsiz Ekstralar
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-zinc-600">
                  Online kredi kartı blokesi olmadan rezervasyon; bebek koltuğu
                  ve ek sürücü ücretsiz.
                </p>
              </Link>

              <Link
                href="/transfer"
                className="group rounded-2xl border border-zinc-200 bg-[#F8F9FA] p-5 transition hover:border-[#C44200] hover:bg-white"
              >
                <Navigation className="h-5 w-5 text-[#FF5F00]" />
                <h2 className="mt-3 text-base font-extrabold text-[#111317] group-hover:text-[#C44200]">
                  Şehirlerarası Tek Yön Drop
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-zinc-600">
                  Gaziantep&apos;ten alın; Şanlıurfa, Adana, Diyarbakır veya
                  Mardin&apos;de bırakın.
                </p>
              </Link>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-semibold text-zinc-600">
              <span className="inline-flex items-center gap-1.5 font-extrabold text-[#111317]">
                <MapPin className="h-3.5 w-3.5 text-[#FF5F00]" />
                <span>Teslimat Noktaları:</span>
              </span>
              {locations
                .filter((l) => l.isActive)
                .map((loc) => (
                  <Link
                    key={loc.id}
                    href={`/arac-filosu?alis=${encodeURIComponent(loc.shortName)}`}
                    className="hover:text-[#C44200] hover:underline"
                  >
                    {loc.name}
                  </Link>
                ))}
              <Link
                href="/iletisim"
                className="hover:text-[#C44200] hover:underline"
              >
                Ordu Caddesi &amp; Kavaklık Ofis
              </Link>
            </div>
          </div>
        </section>

        {/* Campaigns (Swipeable on Mobile, 2-Col on Desktop) */}
        {activeCampaigns.length > 0 && (
          <section className="py-10 sm:py-16">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-extrabold tracking-wider text-[#C44200] uppercase">
                    Fırsatlar
                  </p>
                  <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-[#111317] sm:text-3xl">
                    Kampanyalar
                  </h2>
                </div>
                <Link
                  href="/kampanyalar"
                  className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#C44200] hover:underline sm:text-sm"
                >
                  <span>Tümü</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              <div className="no-scrollbar -mx-4 mt-6 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-2 md:overflow-visible md:px-0 md:pb-0">
                {activeCampaigns.slice(0, 2).map((camp) => (
                  <article
                    key={camp.id}
                    className="group flex w-[84vw] max-w-[360px] shrink-0 snap-start flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xs md:w-auto md:max-w-none"
                  >
                    <div className="relative aspect-[16/9] w-full overflow-hidden bg-zinc-900">
                      <SafeImage
                        src={camp.imageUrl}
                        alt={camp.title}
                        fill
                        sizes="(max-width: 768px) 84vw, 50vw"
                        className="object-cover transition duration-500 group-hover:scale-105"
                      />
                      <span className="absolute left-3.5 top-3.5 rounded-full bg-[#C44200] px-3 py-1 text-xs font-extrabold text-white">
                        {camp.badgeText}
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col justify-between p-5">
                      <div>
                        <h3 className="text-lg font-extrabold text-[#111317]">
                          {camp.title}
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-zinc-600 sm:text-sm">
                          {camp.subtitle}
                        </p>
                      </div>
                      <div className="mt-4 flex flex-wrap gap-2.5">
                        <Link
                          href="/arac-filosu"
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#C44200] px-4 py-2 text-xs font-extrabold text-white transition hover:bg-[#A63600]"
                        >
                          <span>Araçları Gör</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                        <a
                          href={buildWhatsAppGeneralUrl(
                            settings.whatsappNumber,
                            `Merhaba, "${camp.title}" kampanyanız hakkında bilgi almak istiyorum.`
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`${camp.title} — WhatsApp Bilgi`}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-4 py-2 text-xs font-bold text-[#111317] transition hover:border-[#15803D] hover:text-[#15803D]"
                        >
                          <WhatsAppIcon className="h-4 w-4 text-[#15803D]" />
                          <span>WhatsApp</span>
                        </a>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Google Maps Reviews */}
        <GoogleReviewsSection reviews={reviews} settings={settings} />

        {/* Blog & Guides (Swipeable on Mobile, 3-Col on Desktop) */}
        {latestPosts.length > 0 && (
          <section className="py-10 sm:py-16">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-extrabold tracking-wider text-[#C44200] uppercase">
                    Rehber &amp; Haberler
                  </p>
                  <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-[#111317] sm:text-3xl">
                    Gaziantep Kiralama Rehberi
                  </h2>
                </div>
                <Link
                  href="/blog"
                  className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#C44200] hover:underline sm:text-sm"
                >
                  <span>Tüm Yazılar</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              <div className="no-scrollbar -mx-4 mt-6 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0 md:pb-0">
                {latestPosts.map((post) => (
                  <article
                    key={post.id}
                    className="group flex w-[80vw] max-w-[320px] shrink-0 snap-start flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xs md:w-auto md:max-w-none"
                  >
                    <Link
                      href={`/blog/${post.slug}`}
                      className="relative aspect-[16/9] w-full bg-zinc-100"
                    >
                      <SafeImage
                        src={post.coverImage}
                        alt={post.title}
                        fill
                        sizes="(max-width: 768px) 80vw, 33vw"
                        className="object-cover transition duration-300 group-hover:scale-105"
                      />
                    </Link>
                    <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
                      <div>
                        <div className="flex items-center justify-between text-[11px] font-bold">
                          <span className="text-[#C44200] uppercase">
                            {post.category}
                          </span>
                          <span className="text-zinc-600">{post.publishedAt}</span>
                        </div>
                        <h3 className="mt-1.5 line-clamp-2 text-sm font-extrabold leading-snug text-[#111317] group-hover:text-[#C44200] sm:text-base">
                          <Link href={`/blog/${post.slug}`}>{post.title}</Link>
                        </h3>
                      </div>
                      <Link
                        href={`/blog/${post.slug}`}
                        aria-label={`${post.title} — Devamını Oku`}
                        className="mt-3 inline-flex items-center gap-1 text-xs font-extrabold text-[#111317] hover:text-[#C44200]"
                      >
                        <span>Devamını Oku</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Compact FAQs */}
        {activeFaqs.length > 0 && (
          <section className="border-t border-zinc-200 bg-white py-10 sm:py-16">
            <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
              <div className="text-center">
                <p className="text-xs font-extrabold tracking-wider text-[#C44200] uppercase">
                  Sıkça Sorulan Sorular
                </p>
                <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-[#111317] sm:text-3xl">
                  Merak Edilenler
                </h2>
              </div>

              <div className="mt-6 space-y-2.5">
                {activeFaqs.map((faq) => (
                  <details
                    key={faq.id}
                    className="group rounded-2xl border border-zinc-200 bg-[#F8F9FA] p-4"
                  >
                    <summary className="cursor-pointer list-none text-sm font-extrabold text-[#111317] sm:text-base">
                      <div className="flex items-center justify-between gap-4">
                        <span>{faq.question}</span>
                        <span className="text-lg font-bold text-[#C44200] transition group-open:rotate-45">
                          +
                        </span>
                      </div>
                    </summary>
                    <p className="mt-2.5 text-xs leading-relaxed text-zinc-600 sm:text-sm">
                      {faq.answer}
                    </p>
                  </details>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>

      <SiteFooter settings={settings} locations={locations} />
      <FloatingContactBar settings={settings} />
      <WelcomeCampaignModal popup={store.welcomePopup} />
    </div>
  );
}

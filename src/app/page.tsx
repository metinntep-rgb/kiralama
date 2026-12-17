import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  MapPin,
  Navigation,
  Plane,
  ShieldCheck,
  Sparkles,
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
import { RentalProcessSection } from "@/components/RentalProcessSection";

export const revalidate = 300;

export default async function HomePage() {
  const store = await getPublicStore();
  const {
    settings,
    locations,
    vehicles,
    transfers,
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
  const heroAnnouncement = announcements.find(
    (a) => a.isActive && a.placement === "hero-banner"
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

  const activeDropRoutes = transfers
    .filter((t) => t.isActive && t.serviceType === "drop")
    .slice(0, 4);

  const latestPosts = posts
    .filter((p) => p.isPublished)
    .sort((a, b) => (b.publishedAt > a.publishedAt ? 1 : -1))
    .slice(0, 3);

  const activeFaqs = faqs.filter((f) => f.isActive);
  const faqJsonLd = buildFaqJsonLd(activeFaqs);

  return (
    <div className="min-h-screen bg-[#F4F5F7]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(faqJsonLd) }}
      />

      <SiteHeader settings={settings} topAnnouncement={topAnnouncement} />

      <main>
        {/* Corporate Hero + Sixt-Style Calendar (overflow-visible so popovers never clip) */}
        <section className="relative bg-[#0E1014] text-white">
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="absolute inset-0 opacity-60">
              <SafeImage
                src={settings.heroImage}
                alt="Gaziantep Araç Kiralama — Öztürk Rent A Car"
                fill
                priority
                fetchPriority="high"
                sizes="100vw"
                className="object-cover object-center"
              />
            </div>
            <div className="bg-corporate-grid absolute inset-0" />
            <div className="absolute inset-0 bg-gradient-to-b from-[#0E1014]/85 via-[#0E1014]/70 to-[#0E1014]" />
          </div>

          <div className="relative mx-auto max-w-7xl px-4 pb-12 pt-8 sm:px-6 sm:pb-16 sm:pt-12 lg:px-8">
            <div className="max-w-3xl">
              {heroAnnouncement ? (
                <Link
                  href={heroAnnouncement.ctaHref || "/kampanyalar"}
                  className="inline-flex items-center gap-2 rounded-full border border-[#FF5F00]/40 bg-[#FF5F00]/15 px-3.5 py-1.5 text-xs font-bold text-orange-200 backdrop-blur-sm transition hover:bg-[#FF5F00]/25"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#FF5F00]" />
                  <span>{heroAnnouncement.message}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              ) : (
                <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-bold text-zinc-200">
                  <Plane className="h-3.5 w-3.5 text-[#FF5F00]" />
                  <span>{homePage.eyebrow}</span>
                </span>
              )}

              <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-5xl lg:leading-[1.1]">
                {settings.heroTitle || homePage.title}
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-zinc-300 sm:text-lg">
                {settings.heroSubtitle || homePage.subtitle}
              </p>
            </div>

            <div className="mt-7 sm:mt-9">
              <SmartCalendarWidget locations={locations} />
            </div>

            {/* Corporate Trust Strip */}
            <div className="mt-6 grid grid-cols-2 gap-3 text-xs font-semibold text-zinc-200 sm:grid-cols-4 sm:text-sm">
              <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/5 px-3.5 py-3 backdrop-blur-xs">
                <Plane className="h-4 w-4 shrink-0 text-[#FF5F00]" />
                <span>7/24 Havalimanı Karşılama</span>
              </div>
              <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/5 px-3.5 py-3 backdrop-blur-xs">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#FF5F00]" />
                <span>Kaskolu &amp; Bakımlı Filo</span>
              </div>
              <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/5 px-3.5 py-3 backdrop-blur-xs">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#FF5F00]" />
                <span>Online Ön Ödeme Yok</span>
              </div>
              <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/5 px-3.5 py-3 backdrop-blur-xs">
                <Navigation className="h-4 w-4 shrink-0 text-[#FF5F00]" />
                <span>Şehirlerarası Drop Hizmeti</span>
              </div>
            </div>
          </div>
        </section>

        {/* Featured Fleet with Rezervasyon Yap */}
        <section className="py-14 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-extrabold tracking-wider text-[#C44200] uppercase">
                  Gaziantep Araç Filosu
                </p>
                <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#111317] sm:text-3xl">
                  Öne Çıkan Kiralık Araçlarımız
                </h2>
                <p className="mt-2 max-w-2xl text-sm text-zinc-600 sm:text-base">
                  Ekonomik sınıf, otomatik sedan, SUV ve VIP araç modellerimizi
                  inceleyin; doğrudan <strong>Rezervasyon Yap</strong> butonundan
                  yerinizi ayırtın.
                </p>
              </div>
              <Link
                href="/arac-filosu"
                className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#111317] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#C44200]"
              >
                <span>Tüm Filoyu Gör ({vehicles.length})</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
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

        {/* Corporate Transfer & Intercity Drop Highlight */}
        {activeDropRoutes.length > 0 && (
          <section className="border-y border-zinc-200 bg-white py-14 sm:py-18">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
                <div>
                  <p className="text-xs font-extrabold tracking-wider text-[#C44200] uppercase">
                    Transfer &amp; Şehirlerarası Drop
                  </p>
                  <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#111317] sm:text-3xl">
                    Gaziantep&apos;ten Alın, Başka Şehirde Bırakın
                  </h2>
                  <p className="mt-2 max-w-2xl text-sm text-zinc-600 sm:text-base">
                    Tek yön kiralama (Drop) hizmetimizle aracınızı çevre illerde
                    veya büyükşehirlerde teslim edebilir, ya da şoförlü VIP
                    transfer talep edebilirsiniz.
                  </p>
                </div>
                <Link
                  href="/transfer"
                  className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#C44200] px-5 py-3 text-sm font-extrabold text-white transition hover:bg-[#A63600]"
                >
                  <span>Tüm Transfer &amp; Drop Tarifeleri</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {activeDropRoutes.map((route) => (
                  <Link
                    key={route.id}
                    href="/transfer"
                    className="group rounded-2xl border border-zinc-200 bg-[#F8F9FA] p-5 transition hover:border-[#FF5F00] hover:bg-white hover:shadow-md"
                  >
                    <span className="rounded-md bg-orange-50 px-2.5 py-0.5 text-[11px] font-extrabold text-[#C44200]">
                      Tek Yön Drop
                    </span>
                    <p className="mt-3 text-base font-extrabold text-[#111317]">
                      {route.fromCity} → {route.toCity}
                    </p>
                    <p className="mt-1 text-xs text-zinc-600">
                      ~{route.distanceKm} km · {route.durationText}
                    </p>
                    <p className="mt-3 text-xs font-extrabold text-[#C44200] group-hover:underline">
                      Özel Drop Fiyatı İçin İnceleyin →
                    </p>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Campaigns */}
        {activeCampaigns.length > 0 && (
          <section className="bg-[#0E1014] py-14 text-white sm:py-20">
            <div className="bg-corporate-grid">
              <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                  <div>
                    <p className="text-xs font-extrabold tracking-wider text-[#FF5F00] uppercase">
                      Özel Fırsatlar
                    </p>
                    <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight sm:text-3xl">
                      Gaziantep Araç Kiralama Kampanyaları
                    </h2>
                  </div>
                  <Link
                    href="/kampanyalar"
                    className="inline-flex items-center gap-1.5 text-sm font-bold text-[#FF5F00] hover:underline"
                  >
                    <span>Tüm Kampanyalar</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>

                <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
                  {activeCampaigns.slice(0, 2).map((camp) => (
                    <article
                      key={camp.id}
                      className="group relative overflow-hidden rounded-2xl border border-zinc-800 bg-[#171A21]"
                    >
                      <div className="relative aspect-[16/9] w-full overflow-hidden">
                        <SafeImage
                          src={camp.imageUrl}
                          alt={camp.title}
                          fill
                          sizes="(max-width: 768px) 100vw, 50vw"
                          className="object-cover transition duration-500 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#171A21] via-[#171A21]/40 to-transparent" />
                        <span className="absolute left-4 top-4 rounded-full bg-[#C44200] px-3 py-1 text-xs font-extrabold text-white">
                          {camp.badgeText}
                        </span>
                      </div>
                      <div className="p-6">
                        <h3 className="text-xl font-extrabold text-white">
                          {camp.title}
                        </h3>
                        <p className="mt-1.5 text-sm text-zinc-300">
                          {camp.subtitle}
                        </p>
                        <p className="mt-2 text-xs leading-relaxed text-zinc-400">
                          {camp.description}
                        </p>
                        <div className="mt-5 flex flex-wrap gap-3">
                          <Link
                            href="/arac-filosu"
                            className="inline-flex items-center gap-2 rounded-xl bg-[#C44200] px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-[#A63600]"
                          >
                            <span>Rezervasyon Yap</span>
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
                            className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 px-4 py-2.5 text-xs font-bold text-white hover:border-zinc-500"
                          >
                            <WhatsAppIcon className="h-4 w-4 text-[#16A34A]" />
                            <span>WhatsApp Bilgi</span>
                          </a>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* 3-Step Rental Guide & Local Gaziantep Districts */}
        <RentalProcessSection variant="home" />

        {/* Pickup Locations */}
        <section className="bg-white py-14 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-extrabold tracking-wider text-[#C44200] uppercase">
                Teslimat Ağı
              </p>
              <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#111317] sm:text-3xl">
                Gaziantep Teslimat ve Kiralama Noktalarımız
              </h2>
              <p className="mt-2 text-sm text-zinc-600 sm:text-base">
                Gaziantep Havalimanı (GZT), Şahinbey merkez ofisimiz, Otogar veya
                konakladığınız adrese dakik araç teslimatı.
              </p>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
              {locations
                .filter((l) => l.isActive)
                .map((loc) => (
                  <div
                    key={loc.id}
                    className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-[#F8F9FA] p-5 shadow-xs"
                  >
                    <div>
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-[#FF5F00]">
                        {loc.type === "airport" ? (
                          <Plane className="h-5 w-5" />
                        ) : (
                          <MapPin className="h-5 w-5" />
                        )}
                      </div>
                      <h3 className="mt-4 text-base font-extrabold text-[#111317]">
                        {loc.name}
                      </h3>
                      <p className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#C44200]">
                        <Clock className="h-3.5 w-3.5" />
                        <span>{loc.workingHours}</span>
                      </p>
                      <p className="mt-2 text-xs leading-relaxed text-zinc-600">
                        {loc.deliveryNote}
                      </p>
                    </div>
                    <Link
                      href={`/arac-filosu?alis=${encodeURIComponent(loc.shortName)}`}
                      className="mt-5 inline-flex items-center gap-1.5 text-xs font-extrabold text-[#111317] hover:text-[#FF5F00]"
                    >
                      <span>Bu Noktadan Araçları Gör</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                ))}
            </div>
          </div>
        </section>

        {/* Google Maps Reviews */}
        <GoogleReviewsSection reviews={reviews} settings={settings} />

        {/* Blog & News */}
        {latestPosts.length > 0 && (
          <section className="bg-white py-14 sm:py-20">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                  <p className="text-xs font-extrabold tracking-wider text-[#C44200] uppercase">
                    Blog &amp; Haberler
                  </p>
                  <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#111317] sm:text-3xl">
                    Gaziantep Gezi ve Araç Kiralama Rehberi
                  </h2>
                </div>
                <Link
                  href="/blog"
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-[#111317] hover:text-[#FF5F00]"
                >
                  <span>Tüm Yazılar</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
                {latestPosts.map((post) => (
                  <article
                    key={post.id}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm transition hover:shadow-md"
                  >
                    <Link
                      href={`/blog/${post.slug}`}
                      className="relative aspect-[16/9] w-full bg-zinc-100"
                    >
                      <SafeImage
                        src={post.coverImage}
                        alt={post.title}
                        fill
                        sizes="(max-width: 768px) 100vw, 33vw"
                        className="object-cover transition duration-300 group-hover:scale-105"
                      />
                    </Link>
                    <div className="flex flex-1 flex-col justify-between p-5">
                      <div>
                        <div className="flex items-center justify-between text-[11px] font-bold">
                          <span className="text-[#C44200] uppercase">
                            {post.category}
                          </span>
                          <span className="text-zinc-600">{post.publishedAt}</span>
                        </div>
                        <h3 className="mt-2 text-base font-extrabold leading-snug text-[#111317] group-hover:text-[#FF5F00]">
                          <Link href={`/blog/${post.slug}`}>{post.title}</Link>
                        </h3>
                        <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-zinc-600">
                          {post.excerpt}
                        </p>
                      </div>
                      <Link
                        href={`/blog/${post.slug}`}
                        className="mt-4 inline-flex items-center gap-1.5 text-xs font-extrabold text-[#111317] hover:text-[#FF5F00]"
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

        {/* Dynamic FAQs */}
        {activeFaqs.length > 0 && (
          <section className="border-t border-zinc-200 bg-[#F4F5F7] py-14 sm:py-20">
            <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
              <div className="text-center">
                <p className="text-xs font-extrabold tracking-wider text-[#C44200] uppercase">
                  Sıkça Sorulan Sorular
                </p>
                <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#111317] sm:text-3xl">
                  Gaziantep Araç Kiralama Hakkında Merak Edilenler
                </h2>
              </div>

              <div className="mt-8 space-y-3">
                {activeFaqs.map((faq) => (
                  <details
                    key={faq.id}
                    className="group rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs"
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
        )}
      </main>

      <SiteFooter settings={settings} locations={locations} />
      <FloatingContactBar settings={settings} />
      <WelcomeCampaignModal popup={store.welcomePopup} />
    </div>
  );
}

import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Fuel,
  Gauge,
  MapPin,
  MessageCircle,
  Phone,
  Plane,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { getStore } from "@/lib/db";
import { buildFaqJsonLd, GAZIANTEP_FAQS } from "@/lib/seo";
import {
  buildWhatsAppGeneralUrl,
  buildWhatsAppVehicleUrl,
  formatTRY,
} from "@/lib/pricing";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { FloatingContactBar } from "@/components/FloatingContactBar";
import { SmartCalendarWidget } from "@/components/SmartCalendarWidget";
import { GoogleReviewsSection } from "@/components/GoogleReviewsSection";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const store = await getStore();
  const { settings, locations, vehicles, campaigns, posts, announcements, reviews } =
    store;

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

  const latestPosts = posts
    .filter((p) => p.isPublished)
    .sort((a, b) => (b.publishedAt > a.publishedAt ? 1 : -1))
    .slice(0, 3);

  const faqJsonLd = buildFaqJsonLd();

  return (
    <div className="min-h-screen bg-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      <SiteHeader settings={settings} topAnnouncement={topAnnouncement} />

      <main>
        {/* Hero + Smart Calendar */}
        <section className="relative overflow-hidden bg-[#111317] text-white">
          <div className="absolute inset-0 opacity-65">
            <Image
              src={settings.heroImage}
              alt="Gaziantep Araç Kiralama — Öztürk Rent A Car"
              fill
              priority
              sizes="100vw"
              className="object-cover object-center"
            />
          </div>
          <div className="absolute inset-0 bg-gradient-to-b from-[#111317]/80 via-[#111317]/70 to-[#111317]" />

          <div className="relative mx-auto max-w-7xl px-4 pb-12 pt-8 sm:px-6 sm:pb-16 sm:pt-14 lg:px-8">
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
                  <span>Gaziantep Havalimanı &amp; Şahinbey 7/24 Teslimat</span>
                </span>
              )}

              <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-5xl lg:leading-[1.1]">
                {settings.heroTitle}
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-zinc-300 sm:text-lg">
                {settings.heroSubtitle}
              </p>
            </div>

            <div className="mt-7 sm:mt-10">
              <SmartCalendarWidget locations={locations} />
            </div>

            {/* Trust Badges */}
            <div className="mt-6 grid grid-cols-2 gap-3 text-xs font-semibold text-zinc-300 sm:grid-cols-4 sm:text-sm">
              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5">
                <Plane className="h-4 w-4 shrink-0 text-[#FF5F00]" />
                <span>7/24 Havalimanı Karşılama</span>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#FF5F00]" />
                <span>Kaskolu &amp; Bakımlı Filo</span>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#FF5F00]" />
                <span>Online Ön Ödeme Yok</span>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5">
                <MessageCircle className="h-4 w-4 shrink-0 text-[#16A34A]" />
                <span>WhatsApp ile Anında Teyit</span>
              </div>
            </div>
          </div>
        </section>

        {/* Featured Fleet */}
        <section className="py-14 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-extrabold tracking-wider text-[#FF5F00] uppercase">
                  Gaziantep Araç Filosu
                </p>
                <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#111317] sm:text-3xl">
                  En Çok Tercih Edilen Kiralık Araçlar
                </h2>
                <p className="mt-2 max-w-2xl text-sm text-zinc-600 sm:text-base">
                  Ekonomik sınıf, otomatik sedan, SUV ve VIP araç seçeneklerimizi
                  şeffaf günlük fiyatlarıyla inceleyin.
                </p>
              </div>
              <Link
                href="/arac-filosu"
                className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#111317] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#FF5F00]"
              >
                <span>Tüm Filoyu Gör ({vehicles.length})</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {featuredVehicles.map((vehicle) => {
                const waUrl = buildWhatsAppVehicleUrl(
                  settings.whatsappNumber,
                  vehicle,
                  {}
                );
                return (
                  <article
                    key={vehicle.id}
                    className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg"
                  >
                    <div>
                      <div className="flex items-start justify-between px-5 pt-5">
                        <div>
                          <span className="rounded-md bg-orange-50 px-2.5 py-0.5 text-[11px] font-extrabold text-[#FF5F00]">
                            {vehicle.category}
                          </span>
                          <h3 className="mt-1.5 text-lg font-extrabold text-[#111317]">
                            <Link
                              href={`/arac/${vehicle.slug}`}
                              className="hover:text-[#FF5F00]"
                            >
                              {vehicle.name}
                            </Link>
                          </h3>
                        </div>
                        <div className="text-right">
                          <p className="text-xl font-extrabold text-[#111317]">
                            {formatTRY(vehicle.dailyPrice)}
                          </p>
                          <p className="text-[11px] font-medium text-zinc-500">
                            günlük başlangıç
                          </p>
                        </div>
                      </div>

                      <Link
                        href={`/arac/${vehicle.slug}`}
                        className="relative mt-2 block aspect-[16/10] w-full bg-[#F8FAFC]"
                      >
                        <Image
                          src={vehicle.imageUrl}
                          alt={`${vehicle.name} Gaziantep Oto Kiralama`}
                          fill
                          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                          className="object-contain p-3 transition duration-300 group-hover:scale-[1.03]"
                        />
                      </Link>

                      <div className="flex items-center justify-between border-y border-zinc-100 bg-zinc-50/70 px-5 py-2.5 text-xs font-semibold text-zinc-700">
                        <span className="inline-flex items-center gap-1.5">
                          <Gauge className="h-3.5 w-3.5 text-[#FF5F00]" />
                          {vehicle.transmission}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Fuel className="h-3.5 w-3.5 text-[#FF5F00]" />
                          {vehicle.fuel}
                        </span>
                        <span>{vehicle.seats} Kişi</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-5 gap-2 p-4">
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="col-span-3 flex h-11 items-center justify-center gap-1.5 rounded-xl bg-[#16A34A] px-3 text-xs font-extrabold text-white transition hover:bg-[#15803D]"
                      >
                        <MessageCircle className="h-4 w-4" />
                        <span>WhatsApp Sor</span>
                      </a>
                      <a
                        href={`tel:+${settings.phoneRaw}`}
                        className="col-span-2 flex h-11 items-center justify-center gap-1.5 rounded-xl border border-zinc-300 text-xs font-extrabold text-[#111317] transition hover:border-[#FF5F00] hover:text-[#FF5F00]"
                      >
                        <Phone className="h-3.5 w-3.5 text-[#FF5F00]" />
                        <span>Ara</span>
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Campaigns */}
        {activeCampaigns.length > 0 && (
          <section className="bg-[#111317] py-14 text-white sm:py-20">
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
                    className="group relative overflow-hidden rounded-2xl border border-zinc-800 bg-[#1B1E24]"
                  >
                    <div className="relative aspect-[16/9] w-full overflow-hidden">
                      <Image
                        src={camp.imageUrl}
                        alt={camp.title}
                        fill
                        sizes="(max-width: 768px) 100vw, 50vw"
                        className="object-cover transition duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#111317] via-[#111317]/40 to-transparent" />
                      <span className="absolute left-4 top-4 rounded-full bg-[#FF5F00] px-3 py-1 text-xs font-extrabold text-white">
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
                          className="inline-flex items-center gap-2 rounded-xl bg-[#FF5F00] px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-[#E55300]"
                        >
                          <span>Araçları İncele</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                        <a
                          href={buildWhatsAppGeneralUrl(
                            settings.whatsappNumber,
                            `Merhaba, "${camp.title}" kampanyanız hakkında bilgi almak istiyorum.`
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 px-4 py-2.5 text-xs font-bold text-white hover:border-zinc-500"
                        >
                          <MessageCircle className="h-3.5 w-3.5 text-[#16A34A]" />
                          <span>WhatsApp&apos;tan Sor</span>
                        </a>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Pickup Locations (Local SEO & User Clarity) */}
        <section className="py-14 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-extrabold tracking-wider text-[#FF5F00] uppercase">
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

            <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {locations
                .filter((l) => l.isActive)
                .map((loc) => (
                  <div
                    key={loc.id}
                    className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm"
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
                      <p className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#FF5F00]">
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
          <section className="py-14 sm:py-20">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                  <p className="text-xs font-extrabold tracking-wider text-[#FF5F00] uppercase">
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
                      <Image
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
                          <span className="text-[#FF5F00] uppercase">
                            {post.category}
                          </span>
                          <span className="text-zinc-400">{post.publishedAt}</span>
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

        {/* GEO & SEO Answer-First FAQ Section */}
        <section className="border-t border-zinc-200 bg-[#F6F7F9] py-14 sm:py-20">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <p className="text-xs font-extrabold tracking-wider text-[#FF5F00] uppercase">
                Sıkça Sorulan Sorular
              </p>
              <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#111317] sm:text-3xl">
                Gaziantep Araç Kiralama Hakkında Merak Edilenler
              </h2>
            </div>

            <div className="mt-8 space-y-3">
              {GAZIANTEP_FAQS.map((faq) => (
                <details
                  key={faq.question}
                  className="group rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm"
                >
                  <summary className="cursor-pointer list-none text-sm font-extrabold text-[#111317] sm:text-base">
                    <div className="flex items-center justify-between gap-4">
                      <span>{faq.question}</span>
                      <span className="text-lg font-bold text-[#FF5F00] transition group-open:rotate-45">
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

      <SiteFooter settings={settings} locations={locations} />
      <FloatingContactBar settings={settings} />
    </div>
  );
}

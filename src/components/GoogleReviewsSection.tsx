import { Star, ExternalLink, MapPin, Quote, CheckCircle2 } from "lucide-react";
import type { PublicSiteSettings, Review } from "@/lib/types";

interface GoogleReviewsSectionProps {
  reviews: Review[];
  settings: PublicSiteSettings;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

function GoogleBadgeIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

export function GoogleReviewsSection({
  reviews,
  settings,
}: GoogleReviewsSectionProps) {
  const featured = reviews.filter((r) => r.isFeatured).slice(0, 4);
  const displayList = featured.length > 0 ? featured : reviews.slice(0, 4);

  return (
    <section className="border-y border-zinc-200 bg-[#F4F5F7] py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Executive Google Summary Banner */}
        <div className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-xs sm:p-8">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <div className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-zinc-50 px-3.5 py-1.5 text-xs font-extrabold text-[#111317]">
                <GoogleBadgeIcon />
                <span>Google Haritalar Doğrulanmış Müşteri Puanı</span>
              </div>

              <div className="mt-4 flex items-center gap-4">
                <span className="text-5xl font-extrabold tracking-tight text-[#111317]">
                  {settings.googleRating.toFixed(1)}
                </span>
                <div>
                  <div className="flex items-center gap-1 text-amber-400">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} className="h-5 w-5 fill-current" />
                    ))}
                  </div>
                  <p className="mt-1 text-xs font-bold text-zinc-600">
                    {settings.googleReviewCount}+ gerçek Google Maps değerlendirmesi
                  </p>
                </div>
              </div>

              <h2 className="mt-4 text-2xl font-extrabold tracking-tight text-[#111317]">
                Müşterilerimiz Öztürk Rent A Car&apos;ı Neden Tercih Ediyor?
              </h2>
            </div>

            {/* Sub-Metrics Bars */}
            <div className="space-y-3.5 lg:col-span-4">
              {[
                { label: "Araç Temizliği & Kondisyonu", score: "5.0", pct: "100%" },
                { label: "7/24 Havalimanı Teslim Hızı", score: "5.0", pct: "98%" },
                { label: "İletişim & Şeffaf Fiyat", score: "4.9", pct: "96%" },
              ].map((m) => (
                <div key={m.label}>
                  <div className="flex justify-between text-xs font-bold text-zinc-700">
                    <span>{m.label}</span>
                    <span className="text-[#111317]">{m.score} / 5</span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-zinc-100">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#FF5F00] to-amber-500"
                      style={{ width: m.pct }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-col items-start gap-3 lg:col-span-3 lg:items-end">
              {settings.googleMapsUrl && (
                <a
                  href={settings.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#111317] px-5 py-3.5 text-sm font-extrabold text-white transition hover:bg-[#FF5F00] lg:w-auto"
                >
                  <GoogleBadgeIcon />
                  <span>Google&apos;da Tüm Yorumlar</span>
                  <ExternalLink className="h-4 w-4" />
                </a>
              )}
              <p className="flex items-center gap-1.5 text-xs font-semibold text-zinc-500">
                <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />
                <span>Gerçek kiralama deneyimleri</span>
              </p>
            </div>
          </div>
        </div>

        {/* Review Cards */}
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {displayList.map((review) => (
            <article
              key={review.id}
              className="flex flex-col justify-between rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-md"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-0.5 text-amber-400">
                    {Array.from({ length: review.rating }).map((_, idx) => (
                      <Star key={idx} className="h-4 w-4 fill-current" />
                    ))}
                  </div>
                  <div className="inline-flex items-center gap-1 rounded-full bg-zinc-50 px-2 py-0.5 text-[10px] font-bold text-zinc-600 ring-1 ring-zinc-200">
                    <GoogleBadgeIcon />
                    <span>Doğrulanmış</span>
                  </div>
                </div>

                <div className="relative mt-4">
                  <Quote className="mb-1.5 h-5 w-5 text-[#FF5F00]/30" />
                  <p className="text-sm leading-relaxed text-zinc-700">
                    {review.comment}
                  </p>
                </div>
              </div>

              <div className="mt-5 flex items-center gap-3 border-t border-zinc-100 pt-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#111317] text-xs font-extrabold text-white">
                  {getInitials(review.authorName)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-extrabold text-[#111317]">
                    {review.authorName}
                  </p>
                  <p className="flex items-center gap-1 truncate text-[11px] font-medium text-zinc-500">
                    <MapPin className="h-3 w-3 shrink-0 text-[#FF5F00]" />
                    <span>{review.locationTag}</span>
                    <span>· {review.relativeTime}</span>
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

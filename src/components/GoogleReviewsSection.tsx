import { Star, ExternalLink, MapPin } from "lucide-react";
import type { Review, SiteSettings } from "@/lib/types";

interface GoogleReviewsSectionProps {
  reviews: Review[];
  settings: SiteSettings;
}

export function GoogleReviewsSection({
  reviews,
  settings,
}: GoogleReviewsSectionProps) {
  const featured = reviews.filter((r) => r.isFeatured).slice(0, 6);
  const displayList = featured.length > 0 ? featured : reviews.slice(0, 6);

  return (
    <section className="bg-[#F6F7F9] py-14 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-xs font-bold text-[#111317] shadow-sm ring-1 ring-zinc-200">
              <span className="flex items-center gap-0.5 text-amber-500">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className="h-3.5 w-3.5 fill-current" />
                ))}
              </span>
              <span>
                Google Haritalar {settings.googleRating.toFixed(1)} / 5 ·{" "}
                {settings.googleReviewCount}+ Müşteri Yorumu
              </span>
            </div>
            <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-[#111317] sm:text-3xl">
              Gerçek Müşterilerimizin Gaziantep Deneyimleri
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-zinc-600 sm:text-base">
              Gaziantep Havalimanı ve Şahinbey merkez ofisimizden araç kiralayan
              misafirlerimizin Google Haritalar üzerindeki güncel değerlendirmeleri.
            </p>
          </div>

          {settings.googleMapsUrl && (
            <a
              href={settings.googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-sm font-bold text-[#111317] transition hover:border-[#FF5F00] hover:text-[#FF5F00]"
            >
              <span>Tüm Google Yorumlarını Gör</span>
              <ExternalLink className="h-4 w-4" />
            </a>
          )}
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {displayList.map((review) => (
            <article
              key={review.id}
              className="flex flex-col justify-between rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-sm transition hover:shadow-md"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-0.5 text-amber-500">
                    {Array.from({ length: review.rating }).map((_, idx) => (
                      <Star key={idx} className="h-4 w-4 fill-current" />
                    ))}
                  </div>
                  <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-[11px] font-semibold text-zinc-600">
                    {review.source === "google_sync" ? "Google Doğrulanmış" : "Google Maps"}
                  </span>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-zinc-700">
                  &ldquo;{review.comment}&rdquo;
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-zinc-100 pt-3">
                <div>
                  <p className="text-sm font-bold text-[#111317]">
                    {review.authorName}
                  </p>
                  <p className="flex items-center gap-1 text-[11px] text-zinc-500">
                    <MapPin className="h-3 w-3 text-[#FF5F00]" />
                    <span>{review.locationTag}</span>
                  </p>
                </div>
                <span className="text-[11px] text-zinc-400">
                  {review.relativeTime}
                </span>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

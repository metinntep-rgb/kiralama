import type { Metadata } from "next";
import Link from "next/link";
import { SafeImage } from "@/components/SafeImage";
import { ArrowRight, Calendar } from "lucide-react";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";
import { getPublicStore } from "@/lib/db";
import { buildWhatsAppGeneralUrl } from "@/lib/pricing";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { FloatingContactBar } from "@/components/FloatingContactBar";

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const store = await getPublicStore();
  const page = store.pages.campaigns;
  return {
    title: page.seoTitle || page.title,
    description: page.seoDescription || page.subtitle,
    alternates: { canonical: "/kampanyalar" },
  };
}

export default async function CampaignsPage() {
  const store = await getPublicStore();
  const page = store.pages.campaigns;
  const topAnnouncement = store.announcements.find(
    (a) => a.isActive && a.placement === "top-bar"
  );
  const activeCampaigns = store.campaigns
    .filter((c) => c.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <div className="min-h-screen bg-[#F6F7F9]">
      <SiteHeader settings={store.settings} topAnnouncement={topAnnouncement} />

      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-extrabold tracking-wider text-[#C44200] uppercase">
            {page.eyebrow}
          </p>
          <h1 className="mt-1.5 text-3xl font-extrabold text-[#111317] sm:text-4xl">
            {page.title}
          </h1>
          <p className="mt-2 text-sm text-zinc-600 sm:text-base">
            {page.subtitle}
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
          {activeCampaigns.map((camp) => (
            <article
              key={camp.id}
              className="overflow-hidden rounded-3xl border border-zinc-200 bg-white shadow-sm"
            >
              <div className="relative aspect-[16/9] w-full bg-zinc-900">
                <SafeImage
                  src={camp.imageUrl}
                  alt={camp.title}
                  fill
                  sizes="(max-width: 768px) 100vw, 50vw"
                  className="object-cover"
                />
                <span className="absolute left-4 top-4 rounded-full bg-[#C44200] px-3 py-1 text-xs font-extrabold text-white">
                  {camp.badgeText}
                </span>
              </div>
              <div className="p-6">
                <h2 className="text-xl font-extrabold text-[#111317]">
                  {camp.title}
                </h2>
                <p className="mt-1.5 text-sm font-semibold text-zinc-700">
                  {camp.subtitle}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-zinc-600">
                  {camp.description}
                </p>
                {camp.validUntil && (
                  <p className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-500">
                    <Calendar className="h-3.5 w-3.5 text-[#FF5F00]" />
                    <span>Geçerlilik Tarihi: {camp.validUntil}</span>
                  </p>
                )}
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link
                    href="/arac-filosu"
                    className="inline-flex items-center gap-2 rounded-xl bg-[#111317] px-5 py-2.5 text-xs font-extrabold text-white transition hover:bg-[#C44200]"
                  >
                    <span>Araç Filosunu Gör</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <a
                    href={buildWhatsAppGeneralUrl(
                      store.settings.whatsappNumber,
                      `Merhaba, "${camp.title}" kampanyasından yararlanmak istiyorum.`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${camp.title} — WhatsApp Bilgi Al`}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#15803D] px-5 py-2.5 text-xs font-extrabold text-white hover:bg-[#166534]"
                  >
                    <WhatsAppIcon className="h-4 w-4" />
                    <span>WhatsApp Bilgi Al</span>
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      </main>

      <SiteFooter settings={store.settings} locations={store.locations} />
      <FloatingContactBar settings={store.settings} />
    </div>
  );
}

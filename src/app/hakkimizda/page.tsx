import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck, Award, Users, ArrowRight } from "lucide-react";
import { getPublicStore } from "@/lib/db";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { FloatingContactBar } from "@/components/FloatingContactBar";

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const store = await getPublicStore();
  const page = store.pages.about;
  return {
    title: page.seoTitle || page.title,
    description: page.seoDescription || page.subtitle,
    alternates: { canonical: "/hakkimizda" },
  };
}

export default async function AboutPage() {
  const store = await getPublicStore();
  const page = store.pages.about;
  const topAnnouncement = store.announcements.find(
    (a) => a.isActive && a.placement === "top-bar"
  );
  const paragraphs = page.body.split(/\n+/).filter(Boolean);

  return (
    <div className="min-h-screen bg-white">
      <SiteHeader settings={store.settings} topAnnouncement={topAnnouncement} />

      <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <p className="text-xs font-extrabold tracking-wider text-[#FF5F00] uppercase">
          {page.eyebrow}
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[#111317] sm:text-4xl">
          {page.title}
        </h1>
        <p className="mt-3 text-base font-medium text-zinc-500">
          {page.subtitle}
        </p>

        <div className="mt-6 space-y-4 text-base leading-relaxed text-zinc-600">
          {paragraphs.map((p, idx) => (
            <p key={idx}>{p}</p>
          ))}
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-3">
          <div className="rounded-2xl border border-zinc-200 p-6">
            <Award className="h-7 w-7 text-[#FF5F00]" />
            <h2 className="mt-4 text-lg font-extrabold text-[#111317]">
              14+ Yıllık Yerel Deneyim
            </h2>
            <p className="mt-2 text-sm text-zinc-600">
              Gaziantep&apos;in her bölgesini ve havalimanı operasyonunu bilen
              deneyimli saha ekibi.
            </p>
          </div>
          <div className="rounded-2xl border border-zinc-200 p-6">
            <ShieldCheck className="h-7 w-7 text-[#FF5F00]" />
            <h2 className="mt-4 text-lg font-extrabold text-[#111317]">
              Tam Bakımlı &amp; Kaskolu Filo
            </h2>
            <p className="mt-2 text-sm text-zinc-600">
              Her teslimat öncesi teknik kontrol, iç-dış detaylı temizlik ve tam
              rent a car sigorta güvencesi.
            </p>
          </div>
          <div className="rounded-2xl border border-zinc-200 p-6">
            <Users className="h-7 w-7 text-[#FF5F00]" />
            <h2 className="mt-4 text-lg font-extrabold text-[#111317]">
              7/24 Doğrudan İletişim
            </h2>
            <p className="mt-2 text-sm text-zinc-600">
              Çağrı merkezi kuyruğu olmadan doğrudan Şahinbey merkez ve havalimanı
              ekibimizle iletişim.
            </p>
          </div>
        </div>

        <div className="mt-10">
          <Link
            href="/arac-filosu"
            className="inline-flex items-center gap-2 rounded-xl bg-[#FF5F00] px-6 py-3.5 text-sm font-extrabold text-white"
          >
            <span>Araç Filomuzu İnceleyin</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </main>

      <SiteFooter settings={store.settings} locations={store.locations} />
      <FloatingContactBar settings={store.settings} />
    </div>
  );
}

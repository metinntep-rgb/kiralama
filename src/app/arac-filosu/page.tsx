import type { Metadata } from "next";
import { getPublicStore } from "@/lib/db";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { FloatingContactBar } from "@/components/FloatingContactBar";
import { FleetCatalogClient } from "@/components/FleetCatalogClient";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const store = await getPublicStore();
  const page = store.pages.fleet;
  return {
    title: page.seoTitle || page.title,
    description: page.seoDescription || page.subtitle,
    alternates: { canonical: "/arac-filosu" },
  };
}

interface FleetPageProps {
  searchParams: Promise<{
    alis?: string;
    iade?: string;
    alisTarih?: string;
    alisSaat?: string;
    iadeTarih?: string;
    iadeSaat?: string;
  }>;
}

export default async function FleetPage({ searchParams }: FleetPageProps) {
  const params = await searchParams;
  const store = await getPublicStore();
  const page = store.pages.fleet;
  const topAnnouncement = store.announcements.find(
    (a) => a.isActive && a.placement === "top-bar"
  );

  return (
    <div className="min-h-screen bg-[#F4F5F7]">
      <SiteHeader settings={store.settings} topAnnouncement={topAnnouncement} />

      <main>
        <section className="border-b border-zinc-200 bg-white py-8 sm:py-10">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <p className="text-xs font-extrabold tracking-wider text-[#FF5F00] uppercase">
              {page.eyebrow}
            </p>
            <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#111317] sm:text-4xl">
              {page.title}
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-zinc-600 sm:text-base">
              {page.subtitle}
            </p>
          </div>
        </section>

        <FleetCatalogClient
          vehicles={store.vehicles.filter((v) => v.isAvailable)}
          locations={store.locations}
          settings={store.settings}
          initialQuery={{
            pickupLocation: params.alis,
            returnLocation: params.iade,
            pickupDate: params.alisTarih,
            pickupTime: params.alisSaat,
            returnDate: params.iadeTarih,
            returnTime: params.iadeSaat,
          }}
        />
      </main>

      <SiteFooter settings={store.settings} locations={store.locations} />
      <FloatingContactBar settings={store.settings} />
    </div>
  );
}

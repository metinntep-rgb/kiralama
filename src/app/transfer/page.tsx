import type { Metadata } from "next";
import { getPublicStore } from "@/lib/db";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { FloatingContactBar } from "@/components/FloatingContactBar";
import { TransferCalculatorClient } from "@/components/TransferCalculatorClient";

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const store = await getPublicStore();
  const page = store.pages.transfer;
  return {
    title: page.seoTitle || page.title,
    description: page.seoDescription || page.subtitle,
    keywords: [
      "gaziantep tek yön araç kiralama",
      "gaziantep drop hizmeti",
      "gaziantep havalimanı transfer",
      "gaziantep şehirlerarası araç bırakma",
    ],
    alternates: { canonical: "/transfer" },
  };
}

export default async function TransferPage() {
  const store = await getPublicStore();
  const page = store.pages.transfer;
  const topAnnouncement = store.announcements.find(
    (a) => a.isActive && a.placement === "top-bar"
  );

  return (
    <div className="min-h-screen bg-[#F4F5F7]">
      <SiteHeader settings={store.settings} topAnnouncement={topAnnouncement} />

      <main>
        <section className="border-b border-zinc-800 bg-[#111317] py-12 text-white sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <p className="text-xs font-extrabold tracking-wider text-[#FF5F00] uppercase">
              {page.eyebrow}
            </p>
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
              {page.title}
            </h1>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-zinc-300 sm:text-base">
              {page.subtitle}
            </p>
          </div>
        </section>

        <TransferCalculatorClient
          routes={store.transfers}
          settings={store.settings}
        />
      </main>

      <SiteFooter settings={store.settings} locations={store.locations} />
      <FloatingContactBar settings={store.settings} />
    </div>
  );
}

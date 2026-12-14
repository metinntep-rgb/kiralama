import Link from "next/link";
import { ArrowLeft, FileText, Phone } from "lucide-react";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";
import { getPublicStore } from "@/lib/db";
import { buildWhatsAppGeneralUrl } from "@/lib/pricing";
import type { LegalPageKey } from "@/lib/types";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { FloatingContactBar } from "@/components/FloatingContactBar";

export async function LegalPageView({ pageKey }: { pageKey: LegalPageKey }) {
  const store = await getPublicStore();
  const page = store.legalPages[pageKey];
  const topAnnouncement = store.announcements.find(
    (a) => a.isActive && a.placement === "top-bar"
  );
  const blocks = page.content.split(/\n\n+/).filter(Boolean);
  const allLegal = Object.values(store.legalPages);

  return (
    <div className="min-h-screen bg-[#F4F5F7]">
      <SiteHeader settings={store.settings} topAnnouncement={topAnnouncement} />

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-bold text-zinc-600 hover:text-[#FF5F00]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Ana Sayfaya Dön</span>
        </Link>

        <div className="mt-5 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Sidebar Legal Menu */}
          <aside className="lg:col-span-4">
            <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs lg:sticky lg:top-24">
              <p className="px-2 pb-2 text-xs font-extrabold tracking-wider text-zinc-400 uppercase">
                Yasal &amp; Sözleşme Bilgileri
              </p>
              <nav className="space-y-1">
                {allLegal.map((item) => {
                  const active = item.key === pageKey;
                  return (
                    <Link
                      key={item.key}
                      href={`/${item.slug}`}
                      className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-bold transition ${
                        active
                          ? "bg-[#111317] text-white"
                          : "text-zinc-700 hover:bg-zinc-100"
                      }`}
                    >
                      <FileText
                        className={`h-4 w-4 shrink-0 ${
                          active ? "text-[#FF5F00]" : "text-zinc-400"
                        }`}
                      />
                      <span>{item.title}</span>
                    </Link>
                  );
                })}
              </nav>

              <div className="mt-5 rounded-xl border border-zinc-100 bg-zinc-50 p-4 text-xs">
                <p className="font-extrabold text-[#111317]">
                  {store.settings.companyName}
                </p>
                <p className="mt-1 text-zinc-600">{store.settings.address}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <a
                    href={`tel:+${store.settings.phoneRaw}`}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#2563EB] px-3 py-1.5 font-bold text-white"
                  >
                    <Phone className="h-3 w-3" />
                    <span>{store.settings.phoneDisplay}</span>
                  </a>
                  <a
                    href={buildWhatsAppGeneralUrl(store.settings.whatsappNumber)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg bg-[#16A34A] px-3 py-1.5 font-bold text-white"
                  >
                    <WhatsAppIcon className="h-3.5 w-3.5" />
                    <span>WhatsApp</span>
                  </a>
                </div>
              </div>
            </div>
          </aside>

          {/* Main Document Body */}
          <article className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-xs sm:p-10 lg:col-span-8">
            <p className="text-xs font-extrabold tracking-wider text-[#FF5F00] uppercase">
              Kurumsal Bilgilendirme · Son Güncelleme: {page.updatedAt}
            </p>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[#111317] sm:text-3xl">
              {page.title}
            </h1>
            <p className="mt-2 text-sm font-medium text-zinc-500">
              {page.summary}
            </p>

            <div className="mt-8 space-y-5 border-t border-zinc-100 pt-6 text-sm leading-relaxed text-zinc-700">
              {blocks.map((block, idx) => (
                <div key={idx} className="whitespace-pre-line">
                  {block}
                </div>
              ))}
            </div>
          </article>
        </div>
      </main>

      <SiteFooter settings={store.settings} locations={store.locations} />
      <FloatingContactBar settings={store.settings} />
    </div>
  );
}

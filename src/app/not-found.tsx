import Link from "next/link";
import { headers } from "next/headers";
import { permanentRedirect } from "next/navigation";
import { ArrowRight, Calculator, Car, Compass, Home } from "lucide-react";
import { getPublicStore, getStoreFresh, saveCollection } from "@/lib/db";
import {
  isTrackable404Path,
  normalizeRoutePath,
  suggestRedirectTarget,
} from "@/lib/seo-engine/redirects";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export const dynamic = "force-dynamic";

export default async function NotFoundPage() {
  let redirectTarget: string | null = null;
  let missingPath = "";

  if (process.env.NEXT_PHASE !== "phase-production-build") {
    try {
      const hdrs = await headers();
      const rawPath = hdrs.get("x-pathname") || "";
      if (rawPath) {
        missingPath = normalizeRoutePath(rawPath);
        const fullStore = await getStoreFresh();
        const redirects = fullStore.seoAutopilot.redirects || [];
        const matchedRule = redirects.find(
          (r) => r.isActive && normalizeRoutePath(r.fromPath) === missingPath
        );

        if (matchedRule) {
          const nextRedirects = redirects.map((r) =>
            r.id === matchedRule.id ? { ...r, hits: (r.hits || 0) + 1 } : r
          );
          try {
            await saveCollection("seoAutopilot", {
              ...fullStore.seoAutopilot,
              redirects: nextRedirects,
            });
          } catch {
            // Non-blocking hit update
          }
          redirectTarget = matchedRule.toPath;
        } else if (isTrackable404Path(missingPath)) {
          const nowIso = new Date().toISOString();
          const existingLogs = fullStore.seoAutopilot.notFoundLogs || [];
          const existingIdx = existingLogs.findIndex(
            (item) => normalizeRoutePath(item.path) === missingPath
          );

          const nextLogs = [...existingLogs];
          if (existingIdx >= 0) {
            nextLogs[existingIdx] = {
              ...nextLogs[existingIdx],
              hits: (nextLogs[existingIdx].hits || 0) + 1,
              lastSeenAt: nowIso,
              resolved: false,
            };
          } else {
            nextLogs.unshift({
              path: missingPath,
              hits: 1,
              firstSeenAt: nowIso,
              lastSeenAt: nowIso,
              suggestedTarget: suggestRedirectTarget(
                missingPath,
                fullStore.vehicles,
                fullStore.posts
              ),
              resolved: false,
            });
          }

          const cappedLogs = nextLogs
            .sort((a, b) => b.hits - a.hits || b.lastSeenAt.localeCompare(a.lastSeenAt))
            .slice(0, 60);

          try {
            await saveCollection("seoAutopilot", {
              ...fullStore.seoAutopilot,
              notFoundLogs: cappedLogs,
            });
          } catch {
            // Never break 404 page rendering if DB is unavailable
          }
        }
      }
    } catch {
      // Safe fallback when headers() unavailable
    }
  }

  if (redirectTarget) {
    permanentRedirect(redirectTarget);
  }

  const store = await getPublicStore();
  const topAnnouncement = store.announcements.find(
    (a) => a.isActive && a.placement === "top-bar"
  );

  return (
    <div className="min-h-screen bg-[#F6F7F9]">
      <SiteHeader settings={store.settings} topAnnouncement={topAnnouncement} />

      <main className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6 sm:py-24">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3.5 py-1 text-xs font-extrabold text-[#C44200]">
          <Compass className="h-3.5 w-3.5" />
          404 · Sayfa Bulunamadı
        </span>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#111317] sm:text-5xl">
          Aradığınız Sayfa Taşınmış Olabilir
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-zinc-600 sm:text-base">
          {missingPath ? (
            <>
              <code className="rounded bg-zinc-200/70 px-1.5 py-0.5 text-xs font-bold text-[#111317]">
                {missingPath}
              </code>{" "}
              adresi şu an bulunamadı. Aşağıdaki hızlı bağlantılardan devam
              edebilirsiniz.
            </>
          ) : (
            "Ulaşmaya çalıştığınız sayfa artık yayında değil veya adresi değişmiş olabilir."
          )}
        </p>

        <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Link
            href="/"
            className="flex flex-col items-center justify-center rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs transition hover:border-[#FF5F00]"
          >
            <Home className="h-5 w-5 text-[#FF5F00]" />
            <span className="mt-2 text-sm font-extrabold text-[#111317]">
              Ana Sayfa
            </span>
          </Link>
          <Link
            href="/arac-filosu"
            className="flex flex-col items-center justify-center rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs transition hover:border-[#FF5F00]"
          >
            <Car className="h-5 w-5 text-[#FF5F00]" />
            <span className="mt-2 text-sm font-extrabold text-[#111317]">
              Araç Filosu
            </span>
          </Link>
          <Link
            href="/rota-ve-maliyet-hesaplayici"
            className="flex flex-col items-center justify-center rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs transition hover:border-[#FF5F00]"
          >
            <Calculator className="h-5 w-5 text-[#FF5F00]" />
            <span className="mt-2 text-sm font-extrabold text-[#111317]">
              Maliyet Hesaplayıcı
            </span>
          </Link>
        </div>

        <Link
          href="/iletisim"
          className="mt-8 inline-flex items-center gap-2 rounded-xl bg-[#111317] px-6 py-3 text-xs font-extrabold text-white transition hover:bg-[#FF5F00]"
        >
          <span>Yardım İçin İletişime Geçin</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </main>

      <SiteFooter settings={store.settings} locations={store.locations} />
    </div>
  );
}

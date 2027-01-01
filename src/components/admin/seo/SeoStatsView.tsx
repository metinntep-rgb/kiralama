"use client";

import { useState } from "react";
import {
  BarChart3,
  Globe,
  Loader2,
  Plus,
  RefreshCw,
  TrendingUp,
} from "lucide-react";
import type { SiteStore } from "@/lib/types";

interface SeoStatsViewProps {
  store: SiteStore;
  hasSerperKey: boolean;
  hasGscConfig: boolean;
  trackingBusy: boolean;
  onRankCheck: (keyword?: string) => Promise<void>;
  onManualRank: (payload: {
    keyword: string;
    position: number | null;
    topCompetitor?: string;
  }) => Promise<void>;
  onGscSync: () => Promise<void>;
}

const MATURITY_STAGES = [
  "Kurulum",
  "İlk İndeks",
  "Sıralama Yükselişi",
  "Trafik Büyümesi",
];

export function SeoStatsView({
  store,
  hasSerperKey,
  hasGscConfig,
  trackingBusy,
  onRankCheck,
  onManualRank,
  onGscSync,
}: SeoStatsViewProps) {
  const [subTab, setSubTab] = useState<"ranks" | "gsc">("ranks");
  const [range, setRange] = useState<"4w" | "12w" | "all">("12w");
  const [mKeyword, setMKeyword] = useState("");
  const [mPosition, setMPosition] = useState("");
  const [mComp, setMComp] = useState("");

  const { rankHistory, gscSnapshot, topics } = store.seoAutopilot;
  const publishedPosts = store.posts.filter((p) => p.isPublished);

  // Determine maturity stage
  const rankedKeywords = Array.from(
    new Map(rankHistory.map((r) => [r.keyword, r])).values()
  );
  const top10Count = rankedKeywords.filter(
    (r) => r.position !== null && r.position <= 10
  ).length;
  const positioned = rankedKeywords.filter((r) => r.position !== null);
  const avgPosition =
    positioned.length > 0
      ? Number(
          (
            positioned.reduce((sum, r) => sum + (r.position || 0), 0) /
            positioned.length
          ).toFixed(1)
        )
      : null;
  const targetedVolume = topics.reduce((sum, t) => sum + t.estimatedVolume, 0);

  const stageIndex =
    (gscSnapshot?.clicks || 0) >= 50 || top10Count >= 3
      ? 3
      : positioned.length >= 2 || publishedPosts.length >= 6
        ? 2
        : publishedPosts.length >= 1
          ? 1
          : 0;

  // Filter trend snapshots
  const cutoffMs =
    range === "4w"
      ? Date.now() - 28 * 86400_000
      : range === "12w"
        ? Date.now() - 84 * 86400_000
        : 0;
  const trendData = [...rankHistory]
    .filter(
      (r) =>
        r.position !== null &&
        (cutoffMs === 0 || new Date(r.checkedAt).getTime() >= cutoffMs)
    )
    .reverse()
    .slice(-16);

  // Blog internal traffic fallback from store.analytics
  const blogPageCounts = new Map<string, number>();
  let totalBlogViews = 0;
  let totalBlogCta = 0;
  for (const s of store.analytics.sessions) {
    let touchedBlog = false;
    for (const p of s.pagesVisited) {
      if (p.startsWith("/blog")) {
        touchedBlog = true;
        totalBlogViews += 1;
        blogPageCounts.set(p, (blogPageCounts.get(p) || 0) + 1);
      }
    }
    if (touchedBlog && s.ctaClicks > 0) {
      totalBlogCta += s.ctaClicks;
    }
  }
  const topBlogPages = Array.from(blogPageCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8);

  return (
    <div className="space-y-5">
      {/* Sub Tabs */}
      <div className="inline-flex rounded-2xl border border-zinc-200 bg-white p-1 shadow-xs">
        <button
          type="button"
          onClick={() => setSubTab("ranks")}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold ${
            subTab === "ranks"
              ? "bg-[#111317] text-white"
              : "text-zinc-600 hover:text-[#111317]"
          }`}
        >
          <TrendingUp className="h-3.5 w-3.5" />
          <span>Google Sıralaması</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab("gsc")}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold ${
            subTab === "gsc"
              ? "bg-[#111317] text-white"
              : "text-zinc-600 hover:text-[#111317]"
          }`}
        >
          <BarChart3 className="h-3.5 w-3.5" />
          <span>Search Console / Trafik</span>
        </button>
      </div>

      {subTab === "ranks" ? (
        <div className="space-y-5">
          {/* 4 KPI Cards */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs">
              <p className="text-xs font-bold text-zinc-500">Ort. Pozisyon</p>
              <p className="mt-1.5 text-2xl font-black text-[#111317]">
                {avgPosition !== null ? `#${avgPosition}` : "—"}
              </p>
            </div>
            <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs">
              <p className="text-xs font-bold text-zinc-500">İlk 10&apos;daki</p>
              <p className="mt-1.5 text-2xl font-black text-emerald-700">
                {top10Count}
              </p>
            </div>
            <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs">
              <p className="text-xs font-bold text-zinc-500">
                Sıralamaya Giren
              </p>
              <p className="mt-1.5 text-2xl font-black text-[#111317]">
                {positioned.length}
              </p>
            </div>
            <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs">
              <p className="text-xs font-bold text-zinc-500">
                Hedef Arama Hacmi
              </p>
              <p className="mt-1.5 text-2xl font-black text-[#C44200]">
                {targetedVolume.toLocaleString("tr-TR")}
              </p>
            </div>
          </div>

          {/* 4-Stage SEO Maturity Stepper */}
          <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs">
            <p className="text-xs font-extrabold text-[#111317]">
              SEO Olgunluk Aşaması:{" "}
              <span className="text-[#C44200]">
                {MATURITY_STAGES[stageIndex]}
              </span>
            </p>
            <div className="mt-3 grid grid-cols-4 gap-2">
              {MATURITY_STAGES.map((stage, i) => (
                <div key={stage} className="space-y-1.5">
                  <div
                    className={`h-2 rounded-full ${
                      i <= stageIndex ? "bg-[#FF5F00]" : "bg-zinc-200"
                    }`}
                  />
                  <p
                    className={`text-[11px] font-bold ${
                      i <= stageIndex ? "text-[#111317]" : "text-zinc-400"
                    }`}
                  >
                    {i + 1}. {stage}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Trend Chart */}
          <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-extrabold text-[#111317]">
                Sıralama Trendi
              </h4>
              <div className="flex gap-1.5">
                {(["4w", "12w", "all"] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setRange(k)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                      range === k
                        ? "bg-[#111317] text-white"
                        : "bg-zinc-100 text-zinc-600"
                    }`}
                  >
                    {k === "4w" ? "4 Hafta" : k === "12w" ? "12 Hafta" : "Tümü"}
                  </button>
                ))}
              </div>
            </div>
            {trendData.length < 2 ? (
              <p className="mt-4 rounded-xl bg-zinc-50 p-6 text-center text-xs text-zinc-500">
                Trend grafiği için en az 2 sıralama kaydı gerekir. Aşağıdan
                canlı kontrol yapın veya manuel kayıt ekleyin.
              </p>
            ) : (
              <svg
                viewBox="0 0 600 160"
                className="mt-4 h-40 w-full overflow-visible"
              >
                <line x1="20" y1="20" x2="580" y2="20" stroke="#e4e4e7" />
                <line x1="20" y1="80" x2="580" y2="80" stroke="#e4e4e7" />
                <line x1="20" y1="140" x2="580" y2="140" stroke="#e4e4e7" />
                <text x="2" y="24" fontSize="10" fill="#71717a">
                  #1
                </text>
                <text x="2" y="84" fontSize="10" fill="#71717a">
                  #15
                </text>
                <text x="2" y="144" fontSize="10" fill="#71717a">
                  #30+
                </text>
                <polyline
                  fill="none"
                  stroke="#FF5F00"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={trendData
                    .map((pt, idx) => {
                      const x =
                        24 +
                        (idx / Math.max(1, trendData.length - 1)) * 552;
                      const pos = Math.min(30, Math.max(1, pt.position || 30));
                      const y = 20 + ((pos - 1) / 29) * 120;
                      return `${x},${y}`;
                    })
                    .join(" ")}
                />
                {trendData.map((pt, idx) => {
                  const x =
                    24 + (idx / Math.max(1, trendData.length - 1)) * 552;
                  const pos = Math.min(30, Math.max(1, pt.position || 30));
                  const y = 20 + ((pos - 1) / 29) * 120;
                  return (
                    <circle key={pt.id} cx={x} cy={y} r="4.5" fill="#111317" />
                  );
                })}
              </svg>
            )}
          </div>

          {/* Actions: Serper Live Check + Manual Rank Entry */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs">
              <h4 className="text-sm font-extrabold text-[#111317]">
                Canlı Google Sıralama Kontrolü (Serper API)
              </h4>
              <p className="mt-1 text-xs text-zinc-500">
                {hasSerperKey
                  ? "Serper API anahtarınız aktif. En fazla 5 hedef kelimenin Google Türkiye sırasını anlık sorgular."
                  : "İsteğe bağlı: Site & API Ayarları'na ücretsiz serper.dev anahtarı eklerseniz tek tıkla canlı sıralama sorgulayabilirsiniz."}
              </p>
              <button
                type="button"
                disabled={trackingBusy || !hasSerperKey}
                onClick={() => onRankCheck()}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#FF5F00] px-4 py-2.5 text-xs font-extrabold text-white disabled:opacity-50"
              >
                {trackingBusy ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Globe className="h-3.5 w-3.5" />
                )}
                <span>Serper ile Canlı Kontrol Et</span>
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!mKeyword.trim()) return;
                await onManualRank({
                  keyword: mKeyword.trim(),
                  position: mPosition.trim() ? Number(mPosition) : null,
                  topCompetitor: mComp.trim() || undefined,
                });
                setMKeyword("");
                setMPosition("");
                setMComp("");
              }}
              className="space-y-2.5 rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs"
            >
              <h4 className="text-sm font-extrabold text-[#111317]">
                Manuel Sıralama Kaydı Ekle
              </h4>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <input
                  type="text"
                  required
                  value={mKeyword}
                  onChange={(e) => setMKeyword(e.target.value)}
                  placeholder="Anahtar kelime"
                  className="rounded-xl border border-zinc-200 px-3 py-2 text-xs sm:col-span-2"
                />
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={mPosition}
                  onChange={(e) => setMPosition(e.target.value)}
                  placeholder="Sıra (1-100)"
                  className="rounded-xl border border-zinc-200 px-3 py-2 text-xs"
                />
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={mComp}
                  onChange={(e) => setMComp(e.target.value)}
                  placeholder="İlk sıradaki rakip (opsiyonel)"
                  className="flex-1 rounded-xl border border-zinc-200 px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  disabled={trackingBusy}
                  className="inline-flex items-center gap-1 rounded-xl bg-[#111317] px-4 py-2 text-xs font-extrabold text-white"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Kaydet</span>
                </button>
              </div>
            </form>
          </div>

          {/* Rank History Table */}
          <div className="overflow-x-auto rounded-2xl border border-zinc-200 bg-white shadow-xs">
            <table className="w-full min-w-[600px] text-left text-xs">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-[11px] font-extrabold text-zinc-500 uppercase">
                <tr>
                  <th className="px-4 py-3">Anahtar Kelime</th>
                  <th className="px-3 py-3">Google Sırası</th>
                  <th className="px-3 py-3">Üst Rakip</th>
                  <th className="px-3 py-3">Kaynak</th>
                  <th className="px-4 py-3">Tarih</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {rankHistory.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="p-6 text-center text-zinc-500"
                    >
                      Henüz sıralama kaydı bulunmuyor.
                    </td>
                  </tr>
                ) : (
                  rankHistory.slice(0, 20).map((r) => (
                    <tr key={r.id}>
                      <td className="px-4 py-3 font-bold text-[#111317]">
                        {r.keyword}
                      </td>
                      <td className="px-3 py-3 font-black">
                        {r.position !== null ? (
                          <span
                            className={`rounded-full px-2.5 py-0.5 ${
                              r.position <= 10
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-zinc-100 text-zinc-700"
                            }`}
                          >
                            #{r.position}
                          </span>
                        ) : (
                          <span className="text-zinc-400">İlk 30 dışı</span>
                        )}
                      </td>
                      <td className="px-3 py-3 text-zinc-600">
                        {r.topCompetitor || "—"}
                      </td>
                      <td className="px-3 py-3">
                        <span className="rounded bg-zinc-100 px-2 py-0.5 text-[10px] font-bold uppercase text-zinc-600">
                          {r.source}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-zinc-500">
                        {r.checkedAt.slice(0, 10)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {/* GSC Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs">
            <div>
              <h4 className="text-sm font-extrabold text-[#111317]">
                Google Search Console &amp; Site İçi Blog Trafiği
              </h4>
              <p className="mt-0.5 text-xs text-zinc-500">
                {hasGscConfig
                  ? "Search Console API bağlantısı tanımlı. Son 28 günlük verileri çekebilirsiniz."
                  : "İsteğe bağlı GSC bağlantısı kurulana kadar aşağıdaki gerçek site içi blog trafiğiniz gösterilir."}
              </p>
            </div>
            <button
              type="button"
              disabled={trackingBusy || !hasGscConfig}
              onClick={onGscSync}
              className="inline-flex items-center gap-2 rounded-xl bg-[#111317] px-4 py-2.5 text-xs font-extrabold text-white disabled:opacity-50"
            >
              {trackingBusy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              <span>GSC Senkronize Et</span>
            </button>
          </div>

          {gscSnapshot && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <div className="rounded-2xl border border-zinc-200 bg-white p-4">
                  <p className="text-xs font-bold text-zinc-500">Tıklama</p>
                  <p className="mt-1 text-2xl font-black text-[#111317]">
                    {gscSnapshot.clicks.toLocaleString("tr-TR")}
                  </p>
                </div>
                <div className="rounded-2xl border border-zinc-200 bg-white p-4">
                  <p className="text-xs font-bold text-zinc-500">Gösterim</p>
                  <p className="mt-1 text-2xl font-black text-[#111317]">
                    {gscSnapshot.impressions.toLocaleString("tr-TR")}
                  </p>
                </div>
                <div className="rounded-2xl border border-zinc-200 bg-white p-4">
                  <p className="text-xs font-bold text-zinc-500">TO (CTR)</p>
                  <p className="mt-1 text-2xl font-black text-emerald-700">
                    %{gscSnapshot.ctr}
                  </p>
                </div>
                <div className="rounded-2xl border border-zinc-200 bg-white p-4">
                  <p className="text-xs font-bold text-zinc-500">Ort. Sıra</p>
                  <p className="mt-1 text-2xl font-black text-[#C44200]">
                    {gscSnapshot.position}
                  </p>
                </div>
              </div>

              {gscSnapshot.topQueries.length > 0 && (
                <div className="overflow-x-auto rounded-2xl border border-zinc-200 bg-white shadow-xs">
                  <table className="w-full min-w-[560px] text-left text-xs">
                    <thead className="border-b border-zinc-200 bg-zinc-50 text-[11px] font-extrabold text-zinc-500 uppercase">
                      <tr>
                        <th className="px-4 py-3">Arama Sorgusu</th>
                        <th className="px-3 py-3">Tıklama</th>
                        <th className="px-3 py-3">Gösterim</th>
                        <th className="px-3 py-3">TO</th>
                        <th className="px-4 py-3">Sıra</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {gscSnapshot.topQueries.map((q) => (
                        <tr key={q.query}>
                          <td className="px-4 py-2.5 font-bold text-[#111317]">
                            {q.query}
                          </td>
                          <td className="px-3 py-2.5">{q.clicks}</td>
                          <td className="px-3 py-2.5">{q.impressions}</td>
                          <td className="px-3 py-2.5">%{q.ctr}</td>
                          <td className="px-4 py-2.5 font-bold">{q.position}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Live Internal Blog Traffic */}
          <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs">
            <h4 className="text-sm font-extrabold text-[#111317]">
              Site İçi Blog Trafiği (Gerçek Ziyaretçi Verisi)
            </h4>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:max-w-md">
              <div className="rounded-xl bg-zinc-50 p-3">
                <p className="text-[11px] font-bold text-zinc-500">
                  Blog Sayfa Görüntüleme
                </p>
                <p className="mt-0.5 text-xl font-black text-[#111317]">
                  {totalBlogViews}
                </p>
              </div>
              <div className="rounded-xl bg-zinc-50 p-3">
                <p className="text-[11px] font-bold text-zinc-500">
                  Blog Kaynaklı CTA
                </p>
                <p className="mt-0.5 text-xl font-black text-[#C44200]">
                  {totalBlogCta}
                </p>
              </div>
            </div>
            {topBlogPages.length > 0 && (
              <div className="mt-4 space-y-2">
                {topBlogPages.map(([path, cnt]) => (
                  <div
                    key={path}
                    className="flex items-center justify-between rounded-xl bg-zinc-50 px-3.5 py-2 text-xs"
                  >
                    <span className="truncate font-semibold text-zinc-700">
                      {path}
                    </span>
                    <span className="font-black text-[#111317]">
                      {cnt} ziyaret
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

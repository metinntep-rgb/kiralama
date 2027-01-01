"use client";

import { useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  Globe,
  Loader2,
  Play,
  Radar,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import type { SeoAutopilotConfig, SiteStore } from "@/lib/types";
import { scoreArticleSeo } from "@/lib/seo-engine/scorer";

interface SeoOverviewViewProps {
  store: SiteStore;
  storageMeta?: {
    storageMode: "postgres" | "local-json";
    vercelWithoutDb?: boolean;
    blobActive: boolean;
    cronSecretConfigured?: boolean;
    envGeminiConfigured?: boolean;
    envSerperConfigured?: boolean;
  };
  hasSerperKey: boolean;
  hasGscConfig: boolean;
  savingConfig: boolean;
  runningAutopilot: boolean;
  scheduling: boolean;
  onUpdateConfig: (patch: Partial<SeoAutopilotConfig>) => void;
  onRunAutopilotNow: (forceGenerateNext: boolean) => Promise<void>;
  onAutoSchedule: (frequencyDays: number) => Promise<void>;
  onNavigate: (view: "overview" | "queue" | "calendar" | "audit" | "stats") => void;
}

export function SeoOverviewView({
  store,
  storageMeta,
  hasSerperKey,
  hasGscConfig,
  savingConfig,
  runningAutopilot,
  scheduling,
  onUpdateConfig,
  onRunAutopilotNow,
  onAutoSchedule,
  onNavigate,
}: SeoOverviewViewProps) {
  const [forceNext, setForceNext] = useState(true);
  const { seoAutopilot, posts, analytics, settings } = store;
  const { config, topics, gscSnapshot, rankHistory, cronLogs = [] } = seoAutopilot;

  const publishedPosts = posts.filter((p) => p.isPublished);
  const pendingPosts = posts.filter(
    (p) => !p.isPublished && p.approvalStatus === "pending_approval"
  );
  const poolCount = topics.filter((t) => t.status === "pool").length;
  const queuedTopics = topics
    .filter((t) => t.status === "queued")
    .sort((a, b) => (a.scheduledDate || "9999").localeCompare(b.scheduledDate || "9999"));
  const nextTopic = queuedTopics[0];

  const scores = publishedPosts.map((p) =>
    typeof p.seoScore === "number" ? p.seoScore : scoreArticleSeo(p, posts).score
  );
  const avgScore =
    scores.length > 0
      ? Math.round(scores.reduce((sum, s) => sum + s, 0) / scores.length)
      : 0;

  const blogViews = analytics.sessions.reduce(
    (acc, s) => acc + s.pagesVisited.filter((p) => p.startsWith("/blog")).length,
    0
  );

  const latestRankMap = new Map<string, number>();
  for (const r of rankHistory) {
    if (r.position !== null && !latestRankMap.has(r.keyword)) {
      latestRankMap.set(r.keyword, r.position);
    }
  }
  const rankVals = Array.from(latestRankMap.values());
  const avgRank =
    rankVals.length > 0
      ? (rankVals.reduce((a, b) => a + b, 0) / rankVals.length).toFixed(1)
      : null;

  const today = new Date();
  const next14Days = Array.from({ length: 14 }, (_, idx) => {
    const d = new Date(today);
    d.setDate(today.getDate() + idx);
    const iso = d.toISOString().slice(0, 10);
    const dayTopics = queuedTopics.filter((t) => t.scheduledDate === iso);
    const dayPublished = publishedPosts.filter((p) => p.publishedAt === iso);
    return {
      iso,
      dayNum: d.getDate(),
      dayLabel: d.toLocaleDateString("tr-TR", { weekday: "short" }),
      count: dayTopics.length,
      publishedCount: dayPublished.length,
    };
  });

  const publishedDateCounts = new Map<string, number>();
  for (const p of publishedPosts) {
    if (p.publishedAt) {
      publishedDateCounts.set(
        p.publishedAt,
        (publishedDateCounts.get(p.publishedAt) || 0) + 1
      );
    }
  }
  const heatmapDays = Array.from({ length: 112 }, (_, idx) => {
    const d = new Date(today);
    d.setDate(today.getDate() - (111 - idx));
    const iso = d.toISOString().slice(0, 10);
    return { iso, count: publishedDateCounts.get(iso) || 0 };
  });

  const hasGemini = Boolean(
    settings.geminiApiKey?.trim() || storageMeta?.envGeminiConfigured
  );
  const cronSecretOk = Boolean(storageMeta?.cronSecretConfigured);
  const dbOk =
    storageMeta?.storageMode === "postgres" || !storageMeta?.vercelWithoutDb;

  return (
    <div className="space-y-5">
      {/* Dark SEOTANK-style Hero Card */}
      <div className="rounded-3xl bg-[#111317] p-6 text-white shadow-sm sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FF5F00]/20 px-3 py-1 text-xs font-extrabold text-[#FFA24D]">
                <Globe className="h-3.5 w-3.5" />
                {config.targetDomain || "www.ozturkrentacar.com"}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                  hasGemini
                    ? "bg-emerald-500/15 text-emerald-300"
                    : "bg-zinc-800 text-zinc-400"
                }`}
              >
                <Sparkles className="h-3 w-3" />
                {hasGemini ? "Gemini AI Bağlı" : "Gemini Anahtarı Bekliyor"}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                  cronSecretOk
                    ? "bg-emerald-500/15 text-emerald-300"
                    : "bg-amber-500/20 text-amber-300"
                }`}
              >
                <CalendarClock className="h-3 w-3" />
                {cronSecretOk
                  ? "Cron Aktif (07:00 UTC)"
                  : "CRON_SECRET Bekliyor"}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                  hasSerperKey || storageMeta?.envSerperConfigured
                    ? "bg-sky-500/20 text-sky-300"
                    : "bg-zinc-800 text-zinc-400"
                }`}
              >
                <Radar className="h-3 w-3" />
                {hasSerperKey || storageMeta?.envSerperConfigured
                  ? "Serper SERP Aktif"
                  : "Serper Opsiyonel"}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                  hasGscConfig
                    ? "bg-purple-500/20 text-purple-300"
                    : "bg-zinc-800 text-zinc-400"
                }`}
              >
                <TrendingUp className="h-3 w-3" />
                {hasGscConfig ? "Search Console Bağlı" : "GSC Opsiyonel"}
              </span>
            </div>

            <div>
              <h3 className="text-xl font-extrabold tracking-tight sm:text-2xl">
                {config.autoPublish && !config.approvalMode
                  ? "SEO Otopilot Yayında — Tam Otomatik Mod"
                  : "SEO Otopilot Hazır — Güvenli Onay Modu"}
              </h3>
              <p className="mt-1 text-sm text-zinc-300">
                {nextTopic ? (
                  <>
                    Sıradaki planlı makale:{" "}
                    <strong className="text-white">{nextTopic.title}</strong>{" "}
                    <span className="text-[#FFA24D]">
                      ({nextTopic.scheduledDate || "Tarih bekliyor"})
                    </span>
                  </>
                ) : (
                  "Takvimde bekleyen konu yok. Otomatik yenileme açıkken cron yeni konu keşfedip planlar."
                )}
              </p>
            </div>

            {config.lastCronSummary && (
              <p className="text-xs text-zinc-400">
                Son otopilot çalışması: {config.lastCronSummary}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-2.5 rounded-2xl border border-zinc-800 bg-zinc-900/90 p-4 sm:min-w-[260px]">
            <label className="flex cursor-pointer items-center justify-between gap-3">
              <div>
                <p className="text-xs font-extrabold text-white">Otomatik Yayınla</p>
                <p className="text-[11px] text-zinc-400">Cron zamanında canlıya alır</p>
              </div>
              <input
                type="checkbox"
                checked={config.autoPublish}
                disabled={savingConfig}
                onChange={(e) =>
                  onUpdateConfig({
                    autoPublish: e.target.checked,
                    approvalMode: e.target.checked ? false : true,
                  })
                }
                className="h-4 w-4 accent-[#FF5F00]"
              />
            </label>
            <div className="h-px bg-zinc-800" />
            <label className="flex cursor-pointer items-center justify-between gap-3">
              <div>
                <p className="text-xs font-extrabold text-white">Onay Modu</p>
                <p className="text-[11px] text-zinc-400">
                  Üretilen taslak onay bekler
                </p>
              </div>
              <input
                type="checkbox"
                checked={config.approvalMode}
                disabled={savingConfig}
                onChange={(e) =>
                  onUpdateConfig({
                    approvalMode: e.target.checked,
                    autoPublish: e.target.checked ? false : config.autoPublish,
                  })
                }
                className="h-4 w-4 accent-[#FF5F00]"
              />
            </label>
          </div>
        </div>
      </div>

      {/* Cron Health & Hands-off Automation Control Card */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h4 className="text-sm font-extrabold text-[#111317]">
              Otomatik Cron Sağlık &amp; Kontrol Merkezi
            </h4>
            <p className="mt-0.5 text-xs text-zinc-500">
              Vercel Cron her gün <strong>07:00 UTC (10:00 TSİ)</strong>{" "}
              saatinde çalışır; konu yenileme, otomatik takvimleme, makale + 2
              görsel üretimi ve IndexNow bildirimini tek döngüde yürütür.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
            <span
              className={`rounded-full px-2.5 py-1 ${
                dbOk
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-red-50 text-red-700"
              }`}
            >
              Veritabanı: {storageMeta?.storageMode === "postgres" ? "Postgres ✓" : "Yerel"}
            </span>
            <span
              className={`rounded-full px-2.5 py-1 ${
                cronSecretOk
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-amber-50 text-amber-800"
              }`}
            >
              CRON_SECRET: {cronSecretOk ? "Tanımlı ✓" : "Eksik"}
            </span>
            <span
              className={`rounded-full px-2.5 py-1 ${
                hasGemini
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-amber-50 text-amber-800"
              }`}
            >
              Gemini: {hasGemini ? "Hazır ✓" : "Eksik"}
            </span>
            <span
              className={`rounded-full px-2.5 py-1 ${
                config.enableIndexNow
                  ? "bg-sky-50 text-sky-700"
                  : "bg-zinc-100 text-zinc-500"
              }`}
            >
              IndexNow: {config.enableIndexNow ? "Açık ✓" : "Kapalı"}
            </span>
          </div>
        </div>

        {!cronSecretOk && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div>
              <p className="font-extrabold">
                Vercel&apos;de otomatik cron için CRON_SECRET gerekli!
              </p>
              <p className="mt-0.5 leading-relaxed">
                Vercel Dashboard → <strong>Settings → Environment Variables</strong>{" "}
                bölümüne <code>CRON_SECRET</code> adıyla uzun rastgele bir değer
                ekleyip yeniden deploy ettiğinizde her gün 10:00 TSİ&apos;de
                otomatik çalışır. Aşağıdaki butonla dilediğiniz an manuel test
                edebilirsiniz.
              </p>
            </div>
          </div>
        )}

        <div className="mt-4 grid grid-cols-1 gap-3 border-t border-zinc-100 pt-4 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="block text-[11px] font-bold text-zinc-600">
              Yayın Sıklığı
            </label>
            <select
              value={config.publishFrequencyDays || 3}
              disabled={savingConfig}
              onChange={(e) =>
                onUpdateConfig({ publishFrequencyDays: Number(e.target.value) })
              }
              className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs font-bold"
            >
              <option value={1}>Her gün (1 günde bir)</option>
              <option value={2}>2 günde bir</option>
              <option value={3}>3 günde bir</option>
              <option value={4}>Haftada ~2 (4 günde bir)</option>
              <option value={7}>Haftada 1 (7 günde bir)</option>
            </select>
          </div>

          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-bold text-zinc-700">
            <input
              type="checkbox"
              checked={config.autoRefillQueue}
              disabled={savingConfig}
              onChange={(e) =>
                onUpdateConfig({ autoRefillQueue: e.target.checked })
              }
              className="h-4 w-4 accent-[#FF5F00]"
            />
            <span>Kuyruk bitince konu yenile</span>
          </label>

          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-bold text-zinc-700">
            <input
              type="checkbox"
              checked={config.autoSchedulePool}
              disabled={savingConfig}
              onChange={(e) =>
                onUpdateConfig({ autoSchedulePool: e.target.checked })
              }
              className="h-4 w-4 accent-[#FF5F00]"
            />
            <span>Havuzu otomatik takvimle</span>
          </label>

          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-bold text-zinc-700">
            <input
              type="checkbox"
              checked={config.enableInternalLinking}
              disabled={savingConfig}
              onChange={(e) =>
                onUpdateConfig({ enableInternalLinking: e.target.checked })
              }
              className="h-4 w-4 accent-[#FF5F00]"
            />
            <span>Akıllı iç linkleme</span>
          </label>

          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-bold text-zinc-700">
            <input
              type="checkbox"
              checked={config.enableIndexNow}
              disabled={savingConfig}
              onChange={(e) =>
                onUpdateConfig({ enableIndexNow: e.target.checked })
              }
              className="h-4 w-4 accent-[#FF5F00]"
            />
            <span>IndexNow anında bildirim</span>
          </label>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-zinc-600">
            <input
              type="checkbox"
              checked={forceNext}
              onChange={(e) => setForceNext(e.target.checked)}
              className="h-3.5 w-3.5 accent-[#FF5F00]"
            />
            <span>Manuel testte tarihi gelmese bile sıradaki konuyu üret</span>
          </label>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={scheduling || runningAutopilot}
              onClick={() => onAutoSchedule(config.publishFrequencyDays || 3)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-4 py-2 text-xs font-extrabold text-[#111317] hover:border-[#FF5F00] disabled:opacity-50"
            >
              {scheduling ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <CalendarClock className="h-3.5 w-3.5 text-[#FF5F00]" />
              )}
              <span>30 Günlük Takvimi Otomatik Doldur</span>
            </button>
            <button
              type="button"
              disabled={runningAutopilot || scheduling}
              onClick={() => onRunAutopilotNow(forceNext)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#111317] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#FF5F00] disabled:opacity-50"
            >
              {runningAutopilot ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Play className="h-3.5 w-3.5" />
              )}
              <span>
                {runningAutopilot
                  ? "Otopilot Çalışıyor..."
                  : "Otopilotu Şimdi Çalıştır (Test)"}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-zinc-500">Yayındaki Makale</p>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-3xl font-black text-[#111317]">
            {publishedPosts.length}
          </p>
          <p className="mt-1 text-xs font-medium text-zinc-500">
            {pendingPosts.length > 0
              ? `${pendingPosts.length} yazı onay bekliyor`
              : "Tümü canlı ve indekslenmeye açık"}
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-zinc-500">Ortalama SEO Skoru</p>
            <ShieldCheck className="h-4 w-4 text-[#FF5F00]" />
          </div>
          <p className="mt-2 text-3xl font-black text-[#111317]">
            {avgScore}
            <span className="text-base font-bold text-zinc-400">/100</span>
          </p>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-zinc-100">
            <div
              className={`h-full rounded-full ${
                avgScore >= 80
                  ? "bg-emerald-500"
                  : avgScore >= 60
                    ? "bg-[#FF5F00]"
                    : "bg-amber-500"
              }`}
              style={{ width: `${Math.min(100, avgScore)}%` }}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-zinc-500">
              Kuyruk &amp; Onay Bekleyen
            </p>
            <Clock className="h-4 w-4 text-sky-600" />
          </div>
          <p className="mt-2 text-3xl font-black text-[#111317]">
            {queuedTopics.length + pendingPosts.length}
          </p>
          <p className="mt-1 text-xs font-medium text-zinc-500">
            {queuedTopics.length} planlı · {pendingPosts.length} onay bekliyor
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-zinc-500">
              {gscSnapshot ? "Google Görünme (28g)" : "Blog Trafiği & Sıra"}
            </p>
            <Activity className="h-4 w-4 text-purple-600" />
          </div>
          <p className="mt-2 text-3xl font-black text-[#111317]">
            {gscSnapshot
              ? gscSnapshot.impressions.toLocaleString("tr-TR")
              : avgRank
                ? `#${avgRank}`
                : blogViews}
          </p>
          <p className="mt-1 text-xs font-medium text-zinc-500">
            {gscSnapshot
              ? `${gscSnapshot.clicks} tıklama · %${gscSnapshot.ctr} TO`
              : avgRank
                ? `Ort. Google sırası · ${blogViews} blog görüntüleme`
                : "Site içi blog görüntüleme sayısı"}
          </p>
        </div>
      </div>

      {/* Pipeline Strip */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm font-extrabold text-[#111317]">
            İçerik İş Akışı Hattı
          </h4>
          <button
            type="button"
            onClick={() => onNavigate("queue")}
            className="inline-flex items-center gap-1 text-xs font-extrabold text-[#C44200] hover:underline"
          >
            <span>İçerik Kuyruğunu Yönet</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            { label: "Konu Havuzu", count: poolCount, tone: "bg-zinc-100 text-zinc-700" },
            {
              label: "Takvimde Planlı",
              count: queuedTopics.length,
              tone: "bg-sky-50 text-sky-700",
            },
            {
              label: "Onay Bekliyor",
              count: pendingPosts.length,
              tone: "bg-amber-50 text-amber-800",
            },
            {
              label: "Yayında",
              count: publishedPosts.length,
              tone: "bg-emerald-50 text-emerald-700",
            },
          ].map((stage, idx) => (
            <button
              key={stage.label}
              type="button"
              onClick={() => onNavigate(idx === 1 ? "calendar" : "queue")}
              className={`rounded-2xl border border-zinc-200/80 p-4 text-left transition hover:border-[#FF5F00] ${stage.tone}`}
            >
              <p className="text-[11px] font-bold uppercase tracking-wide opacity-80">
                {idx + 1}. {stage.label}
              </p>
              <p className="mt-1 text-2xl font-black">{stage.count}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Next 14 Days + 16-Week Rhythm Heatmap */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs lg:col-span-7">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-extrabold text-[#111317]">
              Önümüzdeki 14 Gün Yayın Planı
            </h4>
            <button
              type="button"
              onClick={() => onNavigate("calendar")}
              className="text-xs font-extrabold text-[#C44200] hover:underline"
            >
              Takvimi Aç →
            </button>
          </div>
          <div className="mt-4 grid grid-cols-7 gap-2">
            {next14Days.map((day) => (
              <div
                key={day.iso}
                className={`flex flex-col items-center rounded-xl border p-2 text-center ${
                  day.count > 0
                    ? "border-[#FF5F00] bg-orange-50 text-[#C44200]"
                    : day.publishedCount > 0
                      ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                      : "border-zinc-200 bg-zinc-50 text-zinc-500"
                }`}
              >
                <span className="text-[10px] font-bold uppercase">
                  {day.dayLabel}
                </span>
                <span className="mt-0.5 text-sm font-black">{day.dayNum}</span>
                <span className="mt-1 text-[10px] font-extrabold">
                  {day.count > 0
                    ? `${day.count} planlı`
                    : day.publishedCount > 0
                      ? `${day.publishedCount} yayın`
                      : "—"}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs lg:col-span-5">
          <h4 className="text-sm font-extrabold text-[#111317]">
            16 Haftalık Yayın Ritmi
          </h4>
          <p className="mt-1 text-xs text-zinc-500">
            Son 112 gündeki blog yayın yoğunluğu
          </p>
          <div className="mt-4 grid grid-cols-16 gap-1">
            {heatmapDays.map((cell) => (
              <div
                key={cell.iso}
                title={`${cell.iso}: ${cell.count} yayın`}
                className={`aspect-square rounded-[3px] ${
                  cell.count >= 2
                    ? "bg-[#C44200]"
                    : cell.count === 1
                      ? "bg-[#FF5F00]"
                      : "bg-zinc-200/80"
                }`}
              />
            ))}
          </div>
          <div className="mt-3 flex items-center justify-between text-[11px] font-semibold text-zinc-500">
            <span>16 hafta önce</span>
            <div className="flex items-center gap-1.5">
              <span>Az</span>
              <span className="h-2.5 w-2.5 rounded-[2px] bg-zinc-200" />
              <span className="h-2.5 w-2.5 rounded-[2px] bg-[#FF5F00]" />
              <span className="h-2.5 w-2.5 rounded-[2px] bg-[#C44200]" />
              <span>Çok</span>
            </div>
          </div>
        </div>
      </div>

      {/* Cron & Autopilot Log History */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs">
        <h4 className="text-sm font-extrabold text-[#111317]">
          Son Otopilot &amp; Cron Çalışma Günlüğü
        </h4>
        {cronLogs.length === 0 ? (
          <p className="mt-3 rounded-xl bg-zinc-50 p-4 text-center text-xs text-zinc-500">
            Henüz çalışma kaydı yok. Yukarıdan &ldquo;Otopilotu Şimdi Çalıştır
            (Test)&rdquo; butonuna tıklayarak ilk döngüyü başlatabilirsiniz.
          </p>
        ) : (
          <div className="mt-3 divide-y divide-zinc-100">
            {cronLogs.slice(0, 10).map((log) => (
              <div
                key={log.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                        log.status === "ok"
                          ? "bg-emerald-50 text-emerald-700"
                          : log.status === "error"
                            ? "bg-red-50 text-red-700"
                            : "bg-zinc-100 text-zinc-600"
                      }`}
                    >
                      {log.status === "ok"
                        ? "Başarılı"
                        : log.status === "error"
                          ? "Hata"
                          : "Atlandı"}
                    </span>
                    <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] font-bold text-zinc-600 uppercase">
                      {log.trigger === "cron" ? "Cron" : "Manuel"}
                    </span>
                    {log.indexNowOk !== undefined && (
                      <span className="text-[10px] font-bold text-sky-700">
                        IndexNow {log.indexNowOk ? "✓" : "✗"}
                      </span>
                    )}
                    {log.webhookOk !== undefined && (
                      <span className="text-[10px] font-bold text-purple-700">
                        Webhook {log.webhookOk ? "✓" : "✗"}
                      </span>
                    )}
                    {log.telegramOk !== undefined && (
                      <span className="text-[10px] font-bold text-emerald-700">
                        Telegram {log.telegramOk ? "✓" : "✗"}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 font-medium text-zinc-700">{log.summary}</p>
                </div>
                <span className="shrink-0 text-[11px] font-semibold text-zinc-400">
                  {new Date(log.ranAt).toLocaleString("tr-TR")}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Globe,
  Loader2,
  Plus,
  Radar,
  ShieldAlert,
  Sparkles,
  Target,
  XCircle,
} from "lucide-react";
import type {
  SeoContentGapItem,
  SeoSiteAuditReport,
  SeoSuggestedTopic,
  SiteStore,
} from "@/lib/types";

interface SeoAuditViewProps {
  store: SiteStore;
  auditing: boolean;
  gapAnalyzing: boolean;
  onRunAudit: (payload: {
    mode: "self" | "url";
    url?: string;
    language: string;
  }) => Promise<void>;
  onAnalyzeGap: (competitorUrl: string, language: string) => Promise<void>;
  onAddSuggestedTopic: (topic: SeoSuggestedTopic) => Promise<void>;
  onAddGapTopic: (gap: SeoContentGapItem) => Promise<void>;
}

const AUDIT_CATEGORIES = [
  "Meta & Başlık",
  "Teknik & İndeks",
  "Yapısal Veri & AEO",
  "İçerik & Görsel",
  "Sitemap & Çakışma",
] as const;

export function SeoAuditView({
  store,
  auditing,
  gapAnalyzing,
  onRunAudit,
  onAnalyzeGap,
  onAddSuggestedTopic,
  onAddGapTopic,
}: SeoAuditViewProps) {
  const [urlInput, setUrlInput] = useState("");
  const [gapUrlInput, setGapUrlInput] = useState("");
  const [lang, setLang] = useState(
    store.seoAutopilot.config.defaultLanguage || "tr"
  );
  const audits = store.seoAutopilot.audits;
  const contentGaps = store.seoAutopilot.contentGaps || [];
  const latestGap = contentGaps[0] || null;
  const [selectedId, setSelectedId] = useState<string | null>(
    audits[0]?.id || null
  );

  const activeAudit: SeoSiteAuditReport | null =
    audits.find((a) => a.id === selectedId) || audits[0] || null;

  const passCount =
    activeAudit?.checks.filter((c) => c.status === "pass").length || 0;
  const warnCount =
    activeAudit?.checks.filter((c) => c.status === "warn").length || 0;
  const failCount =
    activeAudit?.checks.filter((c) => c.status === "fail").length || 0;

  return (
    <div className="space-y-5">
      {/* Audit Control Bar */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[240px] flex-1">
            <label className="block text-xs font-extrabold text-zinc-700">
              Dış / Rakip Site URL&apos;si (23 Noktalı Teknik SEO Röntgeni)
            </label>
            <input
              type="text"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="orneksite.com veya https://rakip.com"
              className="mt-1.5 w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm font-medium"
            />
          </div>
          <div>
            <label className="block text-xs font-extrabold text-zinc-700">
              Dil
            </label>
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value)}
              className="mt-1.5 rounded-xl border border-zinc-200 px-3 py-2.5 text-xs font-bold"
            >
              <option value="tr">TR</option>
              <option value="en">EN</option>
              <option value="de">DE</option>
              <option value="fr">FR</option>
              <option value="es">ES</option>
              <option value="nl">NL</option>
              <option value="ru">RU</option>
              <option value="ar">AR</option>
            </select>
          </div>
          <button
            type="button"
            disabled={auditing || !urlInput.trim()}
            onClick={() =>
              onRunAudit({ mode: "url", url: urlInput.trim(), language: lang })
            }
            className="inline-flex items-center gap-2 rounded-xl bg-[#111317] px-5 py-2.5 text-xs font-extrabold text-white hover:bg-[#FF5F00] disabled:opacity-50"
          >
            {auditing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Globe className="h-4 w-4" />
            )}
            <span>URL Analiz Et</span>
          </button>
          <button
            type="button"
            disabled={auditing}
            onClick={() => onRunAudit({ mode: "self", language: lang })}
            className="inline-flex items-center gap-2 rounded-xl bg-[#FF5F00] px-5 py-2.5 text-xs font-extrabold text-white hover:bg-[#e55500] disabled:opacity-50"
          >
            {auditing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Radar className="h-4 w-4" />
            )}
            <span>Kendi Sitemi Tara</span>
          </button>
        </div>

        {audits.length > 1 && (
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-zinc-100 pt-3">
            <span className="text-[11px] font-bold text-zinc-500">
              Geçmiş Taramalar:
            </span>
            <select
              value={activeAudit?.id || ""}
              onChange={(e) => setSelectedId(e.target.value)}
              className="rounded-lg border border-zinc-200 px-2.5 py-1 text-xs font-semibold"
            >
              {audits.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.url} — {a.overallScore}/100 ({a.checkedAt.slice(0, 10)})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {!activeAudit ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-10 text-center">
          <Radar className="mx-auto h-10 w-10 text-[#FF5F00]" />
          <h4 className="mt-3 text-base font-extrabold text-[#111317]">
            Henüz SEO Röntgeni Çalıştırılmadı
          </h4>
          <p className="mx-auto mt-1 max-w-md text-xs text-zinc-500">
            &ldquo;Kendi Sitemi Tara&rdquo; butonuna tıklayarak Öztürk Rent A
            Car&apos;ın 23 noktalı teknik SEO röntgenini, sitemap mükerrer başlık
            analizini ve AI marka profilini çıkarabilirsiniz.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Summary Header */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="flex items-center gap-5 rounded-2xl bg-[#111317] p-6 text-white lg:col-span-5">
              <div className="flex h-24 w-24 shrink-0 flex-col items-center justify-center rounded-full border-4 border-[#FF5F00] bg-zinc-900">
                <span className="text-3xl font-black">
                  {activeAudit.overallScore}
                </span>
                <span className="text-[10px] font-bold text-zinc-400">
                  / 100
                </span>
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-[#FFA24D]">
                  {activeAudit.url}
                </p>
                <p className="mt-1 text-lg font-extrabold">
                  23 Noktalı Teknik Röntgen
                </p>
                <div className="mt-2 flex flex-wrap gap-2 text-[11px] font-bold">
                  <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-emerald-300">
                    ✓ {passCount} Geçti
                  </span>
                  <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-amber-300">
                    ⚠ {warnCount} Uyarı
                  </span>
                  <span className="rounded-full bg-red-500/20 px-2 py-0.5 text-red-300">
                    ✗ {failCount} Kritik
                  </span>
                </div>
                <p className="mt-2 text-[11px] text-zinc-400">
                  HTTP {activeAudit.httpStatus} · {activeAudit.responseTimeMs} ms
                  · {activeAudit.sitemapUrlCount} sitemap URL
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs lg:col-span-7">
              <p className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#C44200] uppercase">
                <Sparkles className="h-3.5 w-3.5" />
                Marka &amp; Hedef Kitle Profili
              </p>
              <div className="mt-3 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                <div className="rounded-xl bg-zinc-50 p-3">
                  <p className="font-bold text-zinc-500">Algılanan Sektör</p>
                  <p className="mt-0.5 font-extrabold text-[#111317]">
                    {activeAudit.brandProfile.detectedSector}
                  </p>
                </div>
                <div className="rounded-xl bg-zinc-50 p-3">
                  <p className="font-bold text-zinc-500">Marka Tonu</p>
                  <p className="mt-0.5 font-extrabold text-[#111317]">
                    {activeAudit.brandProfile.brandTone}
                  </p>
                </div>
              </div>
              <p className="mt-3 text-xs text-zinc-600">
                <strong>Hedef Kitle:</strong>{" "}
                {activeAudit.brandProfile.targetAudience}
              </p>
              <p className="mt-1.5 text-xs text-zinc-600">
                {activeAudit.brandProfile.summary}
              </p>
            </div>
          </div>

          {/* Duplicate Titles Warning */}
          {activeAudit.duplicateTitles.length > 0 && (
            <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950">
              <p className="flex items-center gap-1.5 font-extrabold">
                <ShieldAlert className="h-4 w-4 text-amber-600" />
                Sitemap Mükerrer Başlık Tespiti (
                {activeAudit.duplicateTitles.length} grup)
              </p>
              <ul className="mt-2 space-y-1.5">
                {activeAudit.duplicateTitles.map((dup, i) => (
                  <li key={i} className="rounded-lg bg-white/80 p-2">
                    <p className="font-bold">&ldquo;{dup.title}&rdquo;</p>
                    <p className="text-[11px] text-zinc-600">
                      {dup.urls.join(" · ")}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* 23 Checks Grouped by Category */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {AUDIT_CATEGORIES.map((cat) => {
              const items = activeAudit.checks.filter(
                (c) => c.category === cat
              );
              if (items.length === 0) return null;
              return (
                <div
                  key={cat}
                  className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs"
                >
                  <h4 className="text-sm font-extrabold text-[#111317]">
                    {cat}{" "}
                    <span className="text-xs font-semibold text-zinc-400">
                      ({items.filter((i) => i.status === "pass").length}/
                      {items.length})
                    </span>
                  </h4>
                  <div className="mt-3 space-y-2">
                    {items.map((chk) => (
                      <div
                        key={chk.id}
                        className={`rounded-xl border p-3 text-xs ${
                          chk.status === "pass"
                            ? "border-emerald-200/80 bg-emerald-50/40"
                            : chk.status === "warn"
                              ? "border-amber-200 bg-amber-50/60"
                              : "border-red-200 bg-red-50/60"
                        }`}
                      >
                        <div className="flex items-start gap-2">
                          {chk.status === "pass" ? (
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                          ) : chk.status === "warn" ? (
                            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                          ) : (
                            <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="font-extrabold text-[#111317]">
                              {chk.label}
                            </p>
                            <p className="mt-0.5 break-words text-[11px] text-zinc-600">
                              {chk.detail}
                            </p>
                            {chk.status !== "pass" && (
                              <p className="mt-1 rounded-lg bg-white/80 px-2 py-1 text-[11px] font-semibold text-zinc-800">
                                💡 Çözüm: {chk.fixInstruction}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Suggested Topics from Audit */}
          {activeAudit.suggestedTopics.length > 0 && (
            <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs">
              <h4 className="text-sm font-extrabold text-[#111317]">
                Bu Analizden Çıkan Çakışmayan Konu Önerileri
              </h4>
              <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                {activeAudit.suggestedTopics.map((topic, idx) => (
                  <div
                    key={idx}
                    className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-zinc-50 p-4"
                  >
                    <div>
                      <span className="rounded bg-orange-100 px-2 py-0.5 text-[10px] font-extrabold text-[#C44200]">
                        {topic.format} · ~{topic.estimatedVolume}/ay
                      </span>
                      <p className="mt-2 text-xs font-extrabold text-[#111317]">
                        {topic.title}
                      </p>
                      <p className="mt-1 text-[11px] font-semibold text-zinc-600">
                        Kelime: {topic.focusKeyword}
                      </p>
                      <p className="mt-1 text-[11px] text-zinc-500">
                        {topic.rationale}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onAddSuggestedTopic(topic)}
                      className="mt-3 inline-flex w-fit items-center gap-1 rounded-xl bg-[#111317] px-3 py-1.5 text-[11px] font-extrabold text-white hover:bg-[#FF5F00]"
                    >
                      <Plus className="h-3 w-3" />
                      <span>Konu Havuzuna Ekle</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Competitor Content Gap Scanner */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="inline-flex items-center gap-1.5 text-sm font-extrabold text-[#111317]">
              <Target className="h-4 w-4 text-[#FF5F00]" />
              <span>Rakip İçerik Boşluğu (Content Gap) Tarayıcısı</span>
            </h4>
            <p className="mt-0.5 text-xs text-zinc-500">
              Rakip rent a car sitesinin sitemap ve başlıklarını tarayıp{" "}
              <strong>&ldquo;rakipte var, bizde yok&rdquo;</strong> konularını
              çakışma korumalı olarak listeler.
            </p>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          <input
            type="text"
            value={gapUrlInput}
            onChange={(e) => setGapUrlInput(e.target.value)}
            placeholder="rakipsite.com veya https://www.rakiprentacar.com"
            className="min-w-[240px] flex-1 rounded-xl border border-zinc-200 px-3.5 py-2.5 text-xs font-medium"
          />
          <button
            type="button"
            disabled={gapAnalyzing || !gapUrlInput.trim()}
            onClick={() => onAnalyzeGap(gapUrlInput.trim(), lang)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#111317] px-5 py-2.5 text-xs font-extrabold text-white hover:bg-[#FF5F00] disabled:opacity-50"
          >
            {gapAnalyzing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Target className="h-4 w-4" />
            )}
            <span>
              {gapAnalyzing ? "Taranıyor..." : "İçerik Boşluğunu Bul"}
            </span>
          </button>
        </div>

        {latestGap && (
          <div className="mt-4 space-y-3 border-t border-zinc-100 pt-4">
            <p className="text-xs font-bold text-zinc-600">
              Son Analiz:{" "}
              <strong className="text-[#111317]">{latestGap.competitorUrl}</strong>{" "}
              ({latestGap.competitorUrlCount} sitemap URL incelendi ·{" "}
              {latestGap.gaps.length} fırsat bulundu)
            </p>
            {latestGap.gaps.length === 0 ? (
              <p className="rounded-xl bg-zinc-50 p-4 text-center text-xs text-zinc-500">
                Bu rakipte bizde olmayan yeni bir içerik boşluğu tespit edilmedi.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                {latestGap.gaps.map((gap, i) => (
                  <div
                    key={i}
                    className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-zinc-50 p-4"
                  >
                    <div>
                      <span className="rounded bg-sky-100 px-2 py-0.5 text-[10px] font-extrabold text-sky-800">
                        {gap.format} · ~{gap.estimatedVolume}/ay
                      </span>
                      <p className="mt-2 text-xs font-extrabold text-[#111317]">
                        {gap.title}
                      </p>
                      <p className="mt-1 text-[11px] font-semibold text-zinc-600">
                        Kelime: {gap.focusKeyword}
                      </p>
                      <p className="mt-1 text-[11px] text-zinc-500">
                        {gap.reason}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onAddGapTopic(gap)}
                      className="mt-3 inline-flex w-fit items-center gap-1 rounded-xl bg-[#FF5F00] px-3 py-1.5 text-[11px] font-extrabold text-white"
                    >
                      <Plus className="h-3 w-3" />
                      <span>Konu Havuzuna Ekle</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

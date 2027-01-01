"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  Eye,
  FileCode2,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from "lucide-react";
import type {
  BlogPost,
  PostCategory,
  SeoContentFormat,
  SeoCoverStyle,
  SeoTopicItem,
  SiteStore,
} from "@/lib/types";
import {
  checkKeywordCannibalization,
  exportArticleAsHtml,
  exportArticleAsMarkdown,
  scoreArticleSeo,
} from "@/lib/seo-engine/scorer";

type FilterKey =
  | "all"
  | "pool"
  | "queued"
  | "pending_approval"
  | "published"
  | "custom";

interface SeoContentQueueViewProps {
  store: SiteStore;
  busyTopicId: string | null;
  boostingPostId: string | null;
  discovering: boolean;
  previewBusy: string | null;
  onDiscoverTopics: (payload: {
    language: string;
    count: number;
    focusArea: string;
    competitorDomain: string;
  }) => Promise<void>;
  onAddCustomTopic: (payload: {
    title: string;
    focusKeyword: string;
    format: SeoContentFormat;
    category: PostCategory;
    coverStyle: SeoCoverStyle;
    language: string;
    scheduledDate?: string;
    forceAdd?: boolean;
  }) => Promise<boolean>;
  onGenerateTopic: (topicId: string, publishImmediately?: boolean) => Promise<void>;
  onBoostPost: (postId: string) => Promise<void>;
  onScheduleTopic: (topicId: string, date: string) => void;
  onDeleteTopic: (topicId: string) => void;
  onPostAction: (
    postId: string,
    action: "approve" | "unpublish" | "regenerate_cover" | "regenerate_infographic"
  ) => Promise<void>;
  onDeletePost: (postId: string) => void;
}

const LANGUAGES = [
  { code: "tr", label: "Türkçe" },
  { code: "en", label: "English" },
  { code: "de", label: "Deutsch" },
  { code: "fr", label: "Français" },
  { code: "es", label: "Español" },
  { code: "nl", label: "Nederlands" },
  { code: "ru", label: "Русский" },
  { code: "ar", label: "العربية" },
];

const FORMATS: SeoContentFormat[] = ["Rehber", "Bilgi", "Nasıl Yapılır", "Haber"];
const STYLES: SeoCoverStyle[] = [
  "Foto",
  "Editoryal",
  "İnfografik",
  "Vektör",
  "Minimal",
];
const CATEGORIES: PostCategory[] = [
  "Araç Kiralama İpuçları",
  "Gaziantep Rehberi",
  "Haberler",
  "Duyuru",
];

function downloadTextFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function scoreColorClass(score: number): string {
  if (score >= 80) return "text-emerald-700 bg-emerald-50 border-emerald-200";
  if (score >= 60) return "text-[#C44200] bg-orange-50 border-orange-200";
  return "text-amber-700 bg-amber-50 border-amber-200";
}

export function SeoContentQueueView({
  store,
  busyTopicId,
  boostingPostId,
  discovering,
  previewBusy,
  onDiscoverTopics,
  onAddCustomTopic,
  onGenerateTopic,
  onBoostPost,
  onScheduleTopic,
  onDeleteTopic,
  onPostAction,
  onDeletePost,
}: SeoContentQueueViewProps) {
  const [filter, setFilter] = useState<FilterKey>("all");
  const [search, setSearch] = useState("");
  const [showUpcoming, setShowUpcoming] = useState(true);
  const [showArticles, setShowArticles] = useState(true);
  const [discoverOpen, setDiscoverOpen] = useState(false);
  const [customOpen, setCustomOpen] = useState(false);
  const [previewPostId, setPreviewPostId] = useState<string | null>(null);

  // Discover form state
  const [discLang, setDiscLang] = useState(
    store.seoAutopilot.config.defaultLanguage || "tr"
  );
  const [discCount, setDiscCount] = useState(5);
  const [discFocus, setDiscFocus] = useState("");
  const [discCompetitor, setDiscCompetitor] = useState("");

  // Custom keyword form state
  const [cTitle, setCTitle] = useState("");
  const [cKeyword, setCKeyword] = useState("");
  const [cFormat, setCFormat] = useState<SeoContentFormat>("Rehber");
  const [cCategory, setCCategory] = useState<PostCategory>(
    "Araç Kiralama İpuçları"
  );
  const [cStyle, setCStyle] = useState<SeoCoverStyle>(
    store.seoAutopilot.config.defaultCoverStyle || "Editoryal"
  );
  const [cLang, setCLang] = useState(
    store.seoAutopilot.config.defaultLanguage || "tr"
  );
  const [cDate, setCDate] = useState("");

  const upcomingTopics = store.seoAutopilot.topics.filter(
    (t) => t.status === "pool" || t.status === "queued" || t.status === "generating"
  );
  const pendingPosts = store.posts.filter(
    (p) => !p.isPublished && p.approvalStatus === "pending_approval"
  );
  const publishedPosts = store.posts.filter((p) => p.isPublished);

  const counts = {
    all: upcomingTopics.length + store.posts.length,
    pool: upcomingTopics.filter((t) => t.status === "pool").length,
    queued: upcomingTopics.filter((t) => t.status === "queued").length,
    pending_approval: pendingPosts.length,
    published: publishedPosts.length,
    custom: upcomingTopics.filter((t) => t.isCustomKeyword).length,
  };

  const q = search.trim().toLowerCase();

  const filteredTopics = useMemo(() => {
    return upcomingTopics.filter((t) => {
      if (filter === "published" || filter === "pending_approval") return false;
      if (filter === "pool" && t.status !== "pool") return false;
      if (filter === "queued" && t.status !== "queued") return false;
      if (filter === "custom" && !t.isCustomKeyword) return false;
      if (
        q &&
        !t.title.toLowerCase().includes(q) &&
        !t.focusKeyword.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [upcomingTopics, filter, q]);

  const filteredPosts = useMemo(() => {
    return store.posts.filter((p) => {
      if (filter === "pool" || filter === "queued" || filter === "custom") {
        return false;
      }
      if (filter === "published" && !p.isPublished) return false;
      if (
        filter === "pending_approval" &&
        (p.isPublished || p.approvalStatus !== "pending_approval")
      ) {
        return false;
      }
      if (
        q &&
        !p.title.toLowerCase().includes(q) &&
        !(p.focusKeyword || "").toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [store.posts, filter, q]);

  const liveConflict = useMemo(() => {
    if (!cKeyword.trim() && !cTitle.trim()) return null;
    const res = checkKeywordCannibalization(
      cKeyword,
      cTitle,
      store.posts,
      store.seoAutopilot.topics
    );
    return res.hasConflict ? res.conflicts[0] : null;
  }, [cKeyword, cTitle, store.posts, store.seoAutopilot.topics]);

  const previewPost: BlogPost | null = previewPostId
    ? store.posts.find((p) => p.id === previewPostId) || null
    : null;
  const previewScore = previewPost
    ? scoreArticleSeo(previewPost, store.posts)
    : null;

  const siteOrigin = `https://${store.seoAutopilot.config.targetDomain || "www.ozturkrentacar.com"}`;

  async function handleDiscoverSubmit(e: React.FormEvent) {
    e.preventDefault();
    await onDiscoverTopics({
      language: discLang,
      count: discCount,
      focusArea: discFocus,
      competitorDomain: discCompetitor,
    });
    setDiscoverOpen(false);
  }

  async function handleCustomSubmit(e: React.FormEvent, forceAdd = false) {
    e.preventDefault();
    const ok = await onAddCustomTopic({
      title: cTitle,
      focusKeyword: cKeyword,
      format: cFormat,
      category: cCategory,
      coverStyle: cStyle,
      language: cLang,
      scheduledDate: cDate || undefined,
      forceAdd,
    });
    if (ok) {
      setCTitle("");
      setCKeyword("");
      setCDate("");
      setCustomOpen(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Makale veya odak anahtar kelime ara..."
            className="w-full rounded-xl border border-zinc-200 py-2 pr-3 pl-9 text-xs font-medium"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setDiscoverOpen((v) => !v);
              setCustomOpen(false);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3.5 py-2 text-xs font-extrabold text-[#111317] hover:border-[#FF5F00]"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#FF5F00]" />
            <span>AI ile Konu Keşfet</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setCustomOpen((v) => !v);
              setDiscoverOpen(false);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF5F00] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#e55500]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Özel Kelime Ekle</span>
          </button>
        </div>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            ["all", "Tümü", counts.all],
            ["pool", "Havuzda", counts.pool],
            ["queued", "Kuyrukta", counts.queued],
            ["pending_approval", "Onay Bekliyor", counts.pending_approval],
            ["published", "Yayında", counts.published],
            ["custom", "Kendi Kelimeleriniz", counts.custom],
          ] as Array<[FilterKey, string, number]>
        ).map(([key, label, count]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition ${
              filter === key
                ? "border-[#111317] bg-[#111317] text-white"
                : "border-zinc-200 bg-white text-zinc-700 hover:border-[#FF5F00]"
            }`}
          >
            <span>{label}</span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] font-black ${
                filter === key
                  ? "bg-[#FF5F00] text-white"
                  : "bg-zinc-100 text-zinc-600"
              }`}
            >
              {count}
            </span>
          </button>
        ))}
      </div>

      {/* AI Topic Discovery Drawer */}
      {discoverOpen && (
        <form
          onSubmit={handleDiscoverSubmit}
          className="space-y-3 rounded-2xl border border-orange-200 bg-orange-50/60 p-5"
        >
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-extrabold text-[#111317]">
              AI Konu Keşfi (Çakışma Korumalı)
            </h4>
            <button type="button" onClick={() => setDiscoverOpen(false)}>
              <X className="h-4 w-4 text-zinc-500" />
            </button>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="text-[11px] font-bold text-zinc-700">Dil</label>
              <select
                value={discLang}
                onChange={(e) => setDiscLang(e.target.value)}
                className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label} ({l.code.toUpperCase()})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[11px] font-bold text-zinc-700">
                Öneri Sayısı
              </label>
              <input
                type="number"
                min={1}
                max={10}
                value={discCount}
                onChange={(e) => setDiscCount(Number(e.target.value) || 5)}
                className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-zinc-700">
                Odak Alan (Opsiyonel)
              </label>
              <input
                type="text"
                value={discFocus}
                onChange={(e) => setDiscFocus(e.target.value)}
                placeholder="Örn: düğün aracı, OSB filo, kış"
                className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-zinc-700">
                Rakip Domain (Opsiyonel)
              </label>
              <input
                type="text"
                value={discCompetitor}
                onChange={(e) => setDiscCompetitor(e.target.value)}
                placeholder="rakipsite.com"
                className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={discovering}
              className="inline-flex items-center gap-2 rounded-xl bg-[#111317] px-5 py-2.5 text-xs font-extrabold text-white disabled:opacity-60"
            >
              {discovering ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5 text-[#FF5F00]" />
              )}
              <span>
                {discovering ? "Keşfediliyor..." : "Çakışmayan Konuları Bul"}
              </span>
            </button>
          </div>
        </form>
      )}

      {/* Custom Topic Form */}
      {customOpen && (
        <form
          onSubmit={(e) => handleCustomSubmit(e, false)}
          className="space-y-3 rounded-2xl border border-zinc-300 bg-white p-5 shadow-xs"
        >
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-extrabold text-[#111317]">
              Özel Anahtar Kelime / Konu Ekle
            </h4>
            <button type="button" onClick={() => setCustomOpen(false)}>
              <X className="h-4 w-4 text-zinc-500" />
            </button>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div>
              <label className="text-[11px] font-bold text-zinc-700">
                Makale Başlığı
              </label>
              <input
                type="text"
                required
                value={cTitle}
                onChange={(e) => setCTitle(e.target.value)}
                placeholder="Gaziantep'te Düğün İçin Şoförlü Araç Kiralama"
                className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs font-semibold"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-zinc-700">
                Odak Anahtar Kelime
              </label>
              <input
                type="text"
                required
                value={cKeyword}
                onChange={(e) => setCKeyword(e.target.value)}
                placeholder="gaziantep şoförlü düğün arabası"
                className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs font-semibold"
              />
            </div>
          </div>

          {liveConflict && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div>
                <p className="font-extrabold">Çakışma (Cannibalization) Uyarısı!</p>
                <p>
                  &ldquo;{liveConflict.title}&rdquo; — {liveConflict.reason}
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <select
              value={cFormat}
              onChange={(e) => setCFormat(e.target.value as SeoContentFormat)}
              className="rounded-xl border border-zinc-200 px-2.5 py-2 text-xs"
            >
              {FORMATS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
            <select
              value={cCategory}
              onChange={(e) => setCCategory(e.target.value as PostCategory)}
              className="rounded-xl border border-zinc-200 px-2.5 py-2 text-xs"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              value={cStyle}
              onChange={(e) => setCStyle(e.target.value as SeoCoverStyle)}
              className="rounded-xl border border-zinc-200 px-2.5 py-2 text-xs"
            >
              {STYLES.map((s) => (
                <option key={s} value={s}>
                  Kapak: {s}
                </option>
              ))}
            </select>
            <select
              value={cLang}
              onChange={(e) => setCLang(e.target.value)}
              className="rounded-xl border border-zinc-200 px-2.5 py-2 text-xs"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={cDate}
              onChange={(e) => setCDate(e.target.value)}
              title="Yayın tarihi (opsiyonel)"
              className="rounded-xl border border-zinc-200 px-2.5 py-2 text-xs"
            />
          </div>

          <div className="flex flex-wrap justify-end gap-2">
            {liveConflict && (
              <button
                type="button"
                onClick={(e) => handleCustomSubmit(e, true)}
                className="rounded-xl border border-amber-400 bg-amber-50 px-4 py-2 text-xs font-extrabold text-amber-900"
              >
                Yine de Ekle
              </button>
            )}
            <button
              type="submit"
              className="rounded-xl bg-[#FF5F00] px-5 py-2 text-xs font-extrabold text-white"
            >
              Konu Havuzuna / Takvime Ekle
            </button>
          </div>
        </form>
      )}

      {/* Upcoming Topics Table */}
      {(filter === "all" ||
        filter === "pool" ||
        filter === "queued" ||
        filter === "custom") && (
        <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xs">
          <button
            type="button"
            onClick={() => setShowUpcoming((v) => !v)}
            className="flex w-full items-center justify-between bg-zinc-50 px-5 py-3 text-left"
          >
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#111317]">
              Sıradaki Konular ({filteredTopics.length})
            </span>
            {showUpcoming ? (
              <ChevronUp className="h-4 w-4 text-zinc-500" />
            ) : (
              <ChevronDown className="h-4 w-4 text-zinc-500" />
            )}
          </button>

          {showUpcoming && (
            <div className="overflow-x-auto">
              {filteredTopics.length === 0 ? (
                <p className="p-6 text-center text-xs text-zinc-500">
                  Bu filtrede bekleyen konu yok.
                </p>
              ) : (
                <table className="w-full min-w-[780px] text-left text-xs">
                  <thead className="border-y border-zinc-200 bg-white text-[11px] font-extrabold text-zinc-500 uppercase">
                    <tr>
                      <th className="px-4 py-3">Konu &amp; Format</th>
                      <th className="px-3 py-3">Hedef Kelime</th>
                      <th className="px-3 py-3">Tahmini Hacim / CPC</th>
                      <th className="px-3 py-3">Plan Tarihi</th>
                      <th className="px-3 py-3">Durum</th>
                      <th className="px-4 py-3 text-right">İşlem</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {filteredTopics.map((topic: SeoTopicItem) => {
                      const isBusy = busyTopicId === topic.id;
                      return (
                        <tr key={topic.id} className="hover:bg-zinc-50/70">
                          <td className="max-w-[320px] px-4 py-3">
                            <p className="font-extrabold text-[#111317]">
                              {topic.title}
                            </p>
                            <div className="mt-1 flex flex-wrap gap-1.5 text-[10px] font-bold">
                              <span className="rounded bg-orange-50 px-1.5 py-0.5 text-[#C44200]">
                                {topic.format}
                              </span>
                              <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-zinc-600">
                                ~{topic.targetWordCount} kelime
                              </span>
                              <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-zinc-600">
                                {topic.coverStyle}
                              </span>
                              <span className="rounded bg-sky-50 px-1.5 py-0.5 text-sky-700 uppercase">
                                {topic.language}
                              </span>
                            </div>
                          </td>
                          <td className="px-3 py-3 font-semibold text-zinc-700">
                            {topic.focusKeyword}
                          </td>
                          <td className="px-3 py-3">
                            <p className="font-extrabold text-[#111317]">
                              {topic.estimatedVolume.toLocaleString("tr-TR")}/ay
                            </p>
                            <div className="mt-1 flex gap-0.5" title={`Reklam değeri: ${topic.cpcStrength}/5`}>
                              {[1, 2, 3, 4, 5].map((dot) => (
                                <span
                                  key={dot}
                                  className={`h-1.5 w-3 rounded-full ${
                                    dot <= topic.cpcStrength
                                      ? "bg-[#FF5F00]"
                                      : "bg-zinc-200"
                                  }`}
                                />
                              ))}
                            </div>
                          </td>
                          <td className="px-3 py-3">
                            <input
                              type="date"
                              value={topic.scheduledDate || ""}
                              onChange={(e) =>
                                onScheduleTopic(topic.id, e.target.value)
                              }
                              className="rounded-lg border border-zinc-200 px-2 py-1 text-[11px] font-semibold"
                            />
                          </td>
                          <td className="px-3 py-3">
                            <span
                              className={`inline-block rounded-full px-2.5 py-1 text-[10px] font-extrabold ${
                                topic.status === "queued"
                                  ? "bg-sky-50 text-sky-700"
                                  : "bg-zinc-100 text-zinc-600"
                              }`}
                            >
                              {topic.status === "queued" ? "Kuyrukta" : "Havuzda"}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={isBusy || Boolean(busyTopicId)}
                                onClick={() => onGenerateTopic(topic.id)}
                                className="inline-flex items-center gap-1 rounded-lg bg-[#111317] px-3 py-1.5 text-[11px] font-extrabold text-white hover:bg-[#FF5F00] disabled:opacity-50"
                              >
                                {isBusy ? (
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                ) : (
                                  <Sparkles className="h-3 w-3" />
                                )}
                                <span>{isBusy ? "Üretiliyor..." : "Üret"}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteTopic(topic.id)}
                                title="Konuyu Sil"
                                className="rounded-lg border border-zinc-200 p-1.5 text-zinc-500 hover:border-red-300 hover:text-red-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </div>
      )}

      {/* Produced Articles Table */}
      {(filter === "all" ||
        filter === "pending_approval" ||
        filter === "published") && (
        <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xs">
          <button
            type="button"
            onClick={() => setShowArticles((v) => !v)}
            className="flex w-full items-center justify-between bg-zinc-50 px-5 py-3 text-left"
          >
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#111317]">
              Makaleler ({filteredPosts.length})
            </span>
            {showArticles ? (
              <ChevronUp className="h-4 w-4 text-zinc-500" />
            ) : (
              <ChevronDown className="h-4 w-4 text-zinc-500" />
            )}
          </button>

          {showArticles && (
            <div className="overflow-x-auto">
              {filteredPosts.length === 0 ? (
                <p className="p-6 text-center text-xs text-zinc-500">
                  Bu filtrede makale yok.
                </p>
              ) : (
                <table className="w-full min-w-[780px] text-left text-xs">
                  <thead className="border-y border-zinc-200 bg-white text-[11px] font-extrabold text-zinc-500 uppercase">
                    <tr>
                      <th className="px-4 py-3">Makale</th>
                      <th className="px-3 py-3">Hedef Kelime</th>
                      <th className="px-3 py-3">Tarih</th>
                      <th className="px-3 py-3 text-center">SEO Skoru</th>
                      <th className="px-3 py-3">Durum</th>
                      <th className="px-4 py-3 text-right">İşlemler</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {filteredPosts.map((post) => {
                      const computedScore =
                        typeof post.seoScore === "number"
                          ? post.seoScore
                          : scoreArticleSeo(post, store.posts).score;
                      return (
                        <tr key={post.id} className="hover:bg-zinc-50/70">
                          <td className="max-w-[330px] px-4 py-3">
                            <p className="font-extrabold text-[#111317]">
                              {post.title}
                            </p>
                            <div className="mt-1 flex flex-wrap gap-1.5 text-[10px] font-bold">
                              <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-zinc-600">
                                {post.category}
                              </span>
                              {post.infographicImage && (
                                <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-emerald-700">
                                  İnfografik ✓
                                </span>
                              )}
                              {post.faqs && post.faqs.length > 0 && (
                                <span className="rounded bg-purple-50 px-1.5 py-0.5 text-purple-700">
                                  {post.faqs.length} SSS
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-3 py-3 text-zinc-600">
                            {post.focusKeyword || "—"}
                          </td>
                          <td className="px-3 py-3 font-semibold text-zinc-600">
                            {post.publishedAt}
                          </td>
                          <td className="px-3 py-3 text-center">
                            <span
                              className={`inline-flex items-center justify-center rounded-full border px-2.5 py-1 text-xs font-black ${scoreColorClass(
                                computedScore
                              )}`}
                            >
                              {computedScore}
                            </span>
                          </td>
                          <td className="px-3 py-3">
                            <span
                              className={`inline-block rounded-full px-2.5 py-1 text-[10px] font-extrabold ${
                                post.isPublished
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-amber-50 text-amber-800"
                              }`}
                            >
                              {post.isPublished ? "Yayında" : "Onay Bekliyor"}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex flex-wrap items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => setPreviewPostId(post.id)}
                                className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-zinc-700 hover:border-[#FF5F00]"
                              >
                                <Eye className="h-3 w-3" />
                                <span>Rapor</span>
                              </button>
                              <button
                                type="button"
                                disabled={Boolean(boostingPostId)}
                                onClick={() => onBoostPost(post.id)}
                                title="AI + SSS + İnfografik + Akıllı İç Link ile 95+ SEO skoruna yükselt"
                                className="inline-flex items-center gap-1 rounded-lg bg-orange-50 px-2.5 py-1.5 text-[11px] font-extrabold text-[#C44200] hover:bg-orange-100 disabled:opacity-50"
                              >
                                {boostingPostId === post.id ? (
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                ) : (
                                  <Wand2 className="h-3 w-3" />
                                )}
                                <span>İyileştir</span>
                              </button>
                              {!post.isPublished && (
                                <button
                                  type="button"
                                  onClick={() => onPostAction(post.id, "approve")}
                                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-extrabold text-white"
                                >
                                  <CheckCircle2 className="h-3 w-3" />
                                  <span>Yayınla</span>
                                </button>
                              )}
                              <button
                                type="button"
                                title="HTML indir"
                                onClick={() =>
                                  downloadTextFile(
                                    `${post.slug}.html`,
                                    exportArticleAsHtml(post, siteOrigin),
                                    "text/html;charset=utf-8"
                                  )
                                }
                                className="rounded-lg border border-zinc-200 p-1.5 text-zinc-600 hover:border-[#FF5F00]"
                              >
                                <FileCode2 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                title="Markdown indir"
                                onClick={() =>
                                  downloadTextFile(
                                    `${post.slug}.md`,
                                    exportArticleAsMarkdown(post, siteOrigin),
                                    "text/markdown;charset=utf-8"
                                  )
                                }
                                className="rounded-lg border border-zinc-200 p-1.5 text-zinc-600 hover:border-[#FF5F00]"
                              >
                                <Download className="h-3.5 w-3.5" />
                              </button>
                              {post.isPublished && (
                                <a
                                  href={`/blog/${post.slug}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title="Sitede Gör"
                                  className="rounded-lg border border-zinc-200 p-1.5 text-zinc-600 hover:border-[#FF5F00] hover:text-[#FF5F00]"
                                >
                                  <ExternalLink className="h-3.5 w-3.5" />
                                </a>
                              )}
                              <button
                                type="button"
                                onClick={() => onDeletePost(post.id)}
                                title="Makaleyi Sil"
                                className="rounded-lg border border-zinc-200 p-1.5 text-zinc-400 hover:border-red-300 hover:text-red-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </div>
      )}

      {/* Article Preview & 12-Point SEO Checklist Modal */}
      {previewPost && previewScore && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-zinc-200 bg-[#111317] px-6 py-4 text-white">
              <div>
                <p className="text-[11px] font-bold text-[#FFA24D] uppercase">
                  SEO Skor &amp; Önizleme Raporu
                </p>
                <h3 className="mt-0.5 text-base font-extrabold leading-snug">
                  {previewPost.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewPostId(null)}
                className="rounded-xl bg-zinc-800 p-2 text-zinc-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid flex-1 grid-cols-1 gap-5 overflow-y-auto p-6 lg:grid-cols-12">
              {/* Left: visuals & content preview */}
              <div className="space-y-4 lg:col-span-7">
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-xs font-extrabold text-zinc-600">
                      Kapak Görseli
                    </span>
                    <button
                      type="button"
                      disabled={Boolean(previewBusy)}
                      onClick={() =>
                        onPostAction(previewPost.id, "regenerate_cover")
                      }
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[#C44200] hover:underline"
                    >
                      <RefreshCw
                        className={`h-3 w-3 ${
                          previewBusy === "regenerate_cover" ? "animate-spin" : ""
                        }`}
                      />
                      <span>Kapağı Yenile</span>
                    </button>
                  </div>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewPost.coverImage}
                    alt={previewPost.coverAlt || previewPost.title}
                    className="aspect-[16/9] w-full rounded-2xl border border-zinc-200 object-cover"
                  />
                </div>

                {previewPost.infographicImage && (
                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <span className="text-xs font-extrabold text-zinc-600">
                        Özet İnfografik
                      </span>
                      <button
                        type="button"
                        disabled={Boolean(previewBusy)}
                        onClick={() =>
                          onPostAction(previewPost.id, "regenerate_infographic")
                        }
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-[#C44200] hover:underline"
                      >
                        <RefreshCw
                          className={`h-3 w-3 ${
                            previewBusy === "regenerate_infographic"
                              ? "animate-spin"
                              : ""
                          }`}
                        />
                        <span>İnfografiği Yenile</span>
                      </button>
                    </div>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={previewPost.infographicImage}
                      alt={previewPost.infographicAlt || "İnfografik"}
                      className="w-full rounded-2xl border border-zinc-200 bg-zinc-50"
                    />
                  </div>
                )}

                <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4">
                  <p className="text-xs font-extrabold text-[#111317]">
                    İçerik Özeti ({previewScore.wordCount} kelime ·{" "}
                    {previewScore.headingCount} başlık)
                  </p>
                  <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-zinc-700">
                    {previewPost.content.slice(0, 1200)}
                    {previewPost.content.length > 1200 ? "..." : ""}
                  </p>
                </div>

                {previewPost.faqs && previewPost.faqs.length > 0 && (
                  <div className="rounded-2xl border border-zinc-200 bg-white p-4">
                    <p className="text-xs font-extrabold text-[#111317]">
                      SSS / FAQPage Şeması ({previewPost.faqs.length} soru)
                    </p>
                    <ul className="mt-2 space-y-2 text-xs">
                      {previewPost.faqs.map((f, i) => (
                        <li key={i} className="rounded-xl bg-zinc-50 p-2.5">
                          <p className="font-bold text-[#111317]">{f.question}</p>
                          <p className="mt-0.5 text-zinc-600">{f.answer}</p>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Right: 12-point SEO score checklist */}
              <div className="space-y-4 lg:col-span-5">
                <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-5 text-center">
                  <p className="text-xs font-bold text-zinc-500">
                    Makale SEO &amp; AEO Puanı
                  </p>
                  <p className="mt-1 text-5xl font-black text-[#111317]">
                    {previewScore.score}
                    <span className="text-lg font-bold text-zinc-400">/100</span>
                  </p>
                  <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-zinc-200">
                    <div
                      className={`h-full rounded-full ${
                        previewScore.score >= 80
                          ? "bg-emerald-500"
                          : previewScore.score >= 60
                            ? "bg-[#FF5F00]"
                            : "bg-amber-500"
                      }`}
                      style={{ width: `${previewScore.score}%` }}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  {previewScore.checks.map((chk) => (
                    <div
                      key={chk.id}
                      className={`rounded-xl border p-3 text-xs ${
                        chk.passed
                          ? "border-emerald-200 bg-emerald-50/60"
                          : "border-amber-200 bg-amber-50/70"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#111317]">
                          {chk.passed ? "✓ " : "⚠ "}
                          {chk.label}
                        </span>
                        <span className="shrink-0 font-black text-zinc-600">
                          {chk.points}/{chk.maxPoints}
                        </span>
                      </div>
                      {chk.tip && (
                        <p className="mt-1 text-[11px] text-amber-900">{chk.tip}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200 bg-zinc-50 px-6 py-3.5">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() =>
                    downloadTextFile(
                      `${previewPost.slug}.html`,
                      exportArticleAsHtml(previewPost, siteOrigin),
                      "text/html;charset=utf-8"
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3.5 py-2 text-xs font-bold"
                >
                  <FileCode2 className="h-3.5 w-3.5" />
                  <span>HTML İndir</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadTextFile(
                      `${previewPost.slug}.md`,
                      exportArticleAsMarkdown(previewPost, siteOrigin),
                      "text/markdown;charset=utf-8"
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3.5 py-2 text-xs font-bold"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Markdown İndir</span>
                </button>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={Boolean(boostingPostId)}
                  onClick={() => onBoostPost(previewPost.id)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF5F00] px-4 py-2 text-xs font-extrabold text-white disabled:opacity-50"
                >
                  {boostingPostId === previewPost.id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Wand2 className="h-3.5 w-3.5" />
                  )}
                  <span>SEO İyileştir</span>
                </button>
                {previewPost.isPublished ? (
                  <button
                    type="button"
                    disabled={Boolean(previewBusy)}
                    onClick={() => onPostAction(previewPost.id, "unpublish")}
                    className="rounded-xl border border-zinc-300 bg-white px-4 py-2 text-xs font-bold text-zinc-700"
                  >
                    Taslağa Al
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={Boolean(previewBusy)}
                    onClick={() => onPostAction(previewPost.id, "approve")}
                    className="rounded-xl bg-emerald-600 px-5 py-2 text-xs font-extrabold text-white"
                  >
                    Onayla ve Sitede Yayınla
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

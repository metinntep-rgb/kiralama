"use client";

import { useState } from "react";
import {
  ArrowRightLeft,
  BarChart3,
  Calendar,
  LayoutDashboard,
  ListChecks,
  Radar,
  Send,
  Settings2,
} from "lucide-react";
import type {
  BlogPost,
  CollectionKey,
  PostCategory,
  SeoAutopilotConfig,
  SeoAutopilotStore,
  SeoContentFormat,
  SeoContentGapItem,
  SeoCoverStyle,
  SeoSuggestedTopic,
  SiteStore,
} from "@/lib/types";
import { SeoOverviewView } from "@/components/admin/seo/SeoOverviewView";
import { SeoContentQueueView } from "@/components/admin/seo/SeoContentQueueView";
import { SeoCalendarView } from "@/components/admin/seo/SeoCalendarView";
import { SeoAuditView } from "@/components/admin/seo/SeoAuditView";
import { SeoRedirectsView } from "@/components/admin/seo/SeoRedirectsView";
import { SeoStatsView } from "@/components/admin/seo/SeoStatsView";

type SubView = "overview" | "queue" | "calendar" | "audit" | "redirects" | "stats";

interface SeoAutopilotTabProps {
  store: SiteStore;
  saving: boolean;
  storageMeta?: {
    storageMode: "postgres" | "local-json";
    vercelWithoutDb?: boolean;
    blobActive: boolean;
    cronSecretConfigured?: boolean;
    envGeminiConfigured?: boolean;
    envSerperConfigured?: boolean;
  };
  onPatchStore: (partial: Partial<SiteStore>) => void;
  onSaveCollection: <K extends CollectionKey>(
    collection: K,
    payload: SiteStore[K],
    successMessage: string
  ) => Promise<void>;
  onNotify: (type: "ok" | "err", text: string) => void;
}

const SUB_TABS: Array<{
  id: SubView;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "overview", label: "Genel Bakış", icon: LayoutDashboard },
  { id: "queue", label: "İçerik & Kuyruk", icon: ListChecks },
  { id: "calendar", label: "Takvim", icon: Calendar },
  { id: "audit", label: "Site Analizi (23 Nokta)", icon: Radar },
  { id: "redirects", label: "404 Avcısı", icon: ArrowRightLeft },
  { id: "stats", label: "İstatistikler", icon: BarChart3 },
];

export function SeoAutopilotTab({
  store,
  saving,
  storageMeta,
  onPatchStore,
  onSaveCollection,
  onNotify,
}: SeoAutopilotTabProps) {
  const [view, setView] = useState<SubView>("overview");
  const [busyTopicId, setBusyTopicId] = useState<string | null>(null);
  const [boostingPostId, setBoostingPostId] = useState<string | null>(null);
  const [discovering, setDiscovering] = useState(false);
  const [auditing, setAuditing] = useState(false);
  const [gapAnalyzing, setGapAnalyzing] = useState(false);
  const [trackingBusy, setTrackingBusy] = useState(false);
  const [redirectsBusy, setRedirectsBusy] = useState(false);
  const [runningAutopilot, setRunningAutopilot] = useState(false);
  const [scheduling, setScheduling] = useState(false);
  const [previewBusy, setPreviewBusy] = useState<string | null>(null);
  const [showConfig, setShowConfig] = useState(false);

  const hasSerperKey = Boolean(store.settings.serperApiKey?.trim());
  const hasGscConfig = Boolean(
    store.settings.gscSiteUrl?.trim() && store.settings.gscAccessToken?.trim()
  );

  async function handleUpdateConfig(patch: Partial<SeoAutopilotConfig>) {
    const nextAutopilot: SeoAutopilotStore = {
      ...store.seoAutopilot,
      config: {
        ...store.seoAutopilot.config,
        ...patch,
      },
    };
    onPatchStore({ seoAutopilot: nextAutopilot });
    await onSaveCollection(
      "seoAutopilot",
      nextAutopilot,
      "SEO Otopilot ayarı güncellendi."
    );
  }

  async function handleRunAutopilotNow(forceGenerateNext: boolean) {
    setRunningAutopilot(true);
    try {
      const res = await fetch("/api/admin/seo/autopilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "run_now", forceGenerateNext }),
      });
      const data = (await res.json()) as {
        error?: string;
        logEntry?: { summary: string };
        posts?: BlogPost[];
        seoAutopilot?: SeoAutopilotStore;
      };
      if (!res.ok) throw new Error(data.error || "Otopilot çalıştırılamadı.");
      onPatchStore({
        ...(data.posts ? { posts: data.posts } : {}),
        ...(data.seoAutopilot ? { seoAutopilot: data.seoAutopilot } : {}),
      });
      onNotify("ok", data.logEntry?.summary || "Otopilot döngüsü tamamlandı.");
    } catch (err) {
      onNotify("err", err instanceof Error ? err.message : "Hata oluştu.");
    } finally {
      setRunningAutopilot(false);
    }
  }

  async function handleAutoSchedule(frequencyDays: number) {
    setScheduling(true);
    try {
      const res = await fetch("/api/admin/seo/autopilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "auto_schedule", frequencyDays }),
      });
      const data = (await res.json()) as {
        error?: string;
        message?: string;
        seoAutopilot?: SeoAutopilotStore;
      };
      if (!res.ok) throw new Error(data.error || "Takvim doldurulamadı.");
      if (data.seoAutopilot) {
        onPatchStore({ seoAutopilot: data.seoAutopilot });
      }
      onNotify("ok", data.message || "Takvim güncellendi.");
    } catch (err) {
      onNotify("err", err instanceof Error ? err.message : "Hata oluştu.");
    } finally {
      setScheduling(false);
    }
  }

  async function handleTestIntegration(
    action: "test_indexnow" | "test_webhook" | "test_telegram"
  ) {
    try {
      const res = await fetch("/api/admin/seo/autopilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = (await res.json()) as { ok?: boolean; detail?: string; error?: string };
      if (!res.ok || data.ok === false) {
        throw new Error(data.detail || data.error || "Test başarısız.");
      }
      onNotify("ok", data.detail || "Test başarılı.");
    } catch (err) {
      onNotify("err", err instanceof Error ? err.message : "Test hatası.");
    }
  }

  async function handleDiscoverTopics(payload: {
    language: string;
    count: number;
    focusArea: string;
    competitorDomain: string;
  }) {
    setDiscovering(true);
    try {
      const res = await fetch("/api/admin/seo/topics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "discover", ...payload }),
      });
      const data = (await res.json()) as {
        error?: string;
        addedCount?: number;
        warnings?: string[];
        seoAutopilot?: SeoAutopilotStore;
      };
      if (!res.ok) throw new Error(data.error || "Konu keşfi başarısız.");
      if (data.seoAutopilot) {
        onPatchStore({ seoAutopilot: data.seoAutopilot });
      }
      const warnSuffix = data.warnings?.length
        ? ` (${data.warnings.join(" ")})`
        : "";
      onNotify(
        "ok",
        `${data.addedCount || 0} yeni çakışmayan konu havuza eklendi.${warnSuffix}`
      );
    } catch (err) {
      onNotify("err", err instanceof Error ? err.message : "Hata oluştu.");
    } finally {
      setDiscovering(false);
    }
  }

  async function handleAddCustomTopic(payload: {
    title: string;
    focusKeyword: string;
    format: SeoContentFormat;
    category: PostCategory;
    coverStyle: SeoCoverStyle;
    language: string;
    scheduledDate?: string;
    forceAdd?: boolean;
  }): Promise<boolean> {
    try {
      const res = await fetch("/api/admin/seo/topics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "add_custom", topic: payload }),
      });
      const data = (await res.json()) as {
        error?: string;
        seoAutopilot?: SeoAutopilotStore;
      };
      if (!res.ok) throw new Error(data.error || "Konu eklenemedi.");
      if (data.seoAutopilot) {
        onPatchStore({ seoAutopilot: data.seoAutopilot });
      }
      onNotify("ok", "Özel konu havuza / takvime eklendi.");
      return true;
    } catch (err) {
      onNotify("err", err instanceof Error ? err.message : "Hata oluştu.");
      return false;
    }
  }

  async function handleAddSuggestedTopic(
    topic: SeoSuggestedTopic | SeoContentGapItem
  ) {
    try {
      const res = await fetch("/api/admin/seo/topics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "add_from_audit",
          topic: {
            title: topic.title,
            focusKeyword: topic.focusKeyword,
            format: topic.format,
            category: topic.category,
            estimatedVolume: topic.estimatedVolume,
            cpcStrength: topic.cpcStrength,
          },
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        seoAutopilot?: SeoAutopilotStore;
      };
      if (!res.ok) throw new Error(data.error || "Konu eklenemedi.");
      if (data.seoAutopilot) {
        onPatchStore({ seoAutopilot: data.seoAutopilot });
      }
      onNotify("ok", "Önerilen konu havuza eklendi.");
    } catch (err) {
      onNotify("err", err instanceof Error ? err.message : "Hata oluştu.");
    }
  }

  async function handleGenerateTopic(
    topicId: string,
    publishImmediately?: boolean
  ) {
    setBusyTopicId(topicId);
    try {
      const res = await fetch("/api/admin/seo/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topicId, publishImmediately }),
      });
      const data = (await res.json()) as {
        error?: string;
        post?: BlogPost;
        scoreReport?: { score: number };
        posts?: BlogPost[];
        seoAutopilot?: SeoAutopilotStore;
      };
      if (!res.ok) throw new Error(data.error || "Makale üretilemedi.");
      onPatchStore({
        ...(data.posts ? { posts: data.posts } : {}),
        ...(data.seoAutopilot ? { seoAutopilot: data.seoAutopilot } : {}),
      });
      const statusLabel = data.post?.isPublished
        ? "yayınlandı"
        : "onay bekliyor";
      onNotify(
        "ok",
        `Makale + 2 görsel üretildi (${data.scoreReport?.score ?? 0}/100) — ${statusLabel}.`
      );
      setView("queue");
    } catch (err) {
      onNotify("err", err instanceof Error ? err.message : "Üretim hatası.");
    } finally {
      setBusyTopicId(null);
    }
  }

  async function handleBoostPost(postId: string) {
    setBoostingPostId(postId);
    try {
      const res = await fetch("/api/admin/seo/boost", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ postId }),
      });
      const data = (await res.json()) as {
        error?: string;
        scoreReport?: { score: number };
        posts?: BlogPost[];
        indexNowDetail?: string;
      };
      if (!res.ok) throw new Error(data.error || "İyileştirme başarısız.");
      if (data.posts) {
        onPatchStore({ posts: data.posts });
      }
      onNotify(
        "ok",
        `Makale SEO/AEO ile iyileştirildi (${data.scoreReport?.score ?? 0}/100).${
          data.indexNowDetail ? ` ${data.indexNowDetail}` : ""
        }`
      );
    } catch (err) {
      onNotify("err", err instanceof Error ? err.message : "Hata oluştu.");
    } finally {
      setBoostingPostId(null);
    }
  }

  function handleScheduleTopic(topicId: string, date: string) {
    const nextAutopilot: SeoAutopilotStore = {
      ...store.seoAutopilot,
      topics: store.seoAutopilot.topics.map((t) =>
        t.id === topicId
          ? {
              ...t,
              scheduledDate: date || undefined,
              status: date ? "queued" : "pool",
            }
          : t
      ),
    };
    onPatchStore({ seoAutopilot: nextAutopilot });
    void onSaveCollection(
      "seoAutopilot",
      nextAutopilot,
      date ? `Yayın tarihi ${date} olarak güncellendi.` : "Konu havuza alındı."
    );
  }

  function handleDeleteTopic(topicId: string) {
    const nextAutopilot: SeoAutopilotStore = {
      ...store.seoAutopilot,
      topics: store.seoAutopilot.topics.filter((t) => t.id !== topicId),
    };
    onPatchStore({ seoAutopilot: nextAutopilot });
    void onSaveCollection("seoAutopilot", nextAutopilot, "Konu silindi.");
  }

  function handleDeletePost(postId: string) {
    const nextPosts = store.posts.filter((p) => p.id !== postId);
    onPatchStore({ posts: nextPosts });
    void onSaveCollection("posts", nextPosts, "Makale silindi.");
  }

  async function handlePostAction(
    postId: string,
    action: "approve" | "unpublish" | "regenerate_cover" | "regenerate_infographic"
  ) {
    setPreviewBusy(action);
    try {
      const res = await fetch("/api/admin/seo/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ postId, action }),
      });
      const data = (await res.json()) as {
        error?: string;
        posts?: BlogPost[];
        seoAutopilot?: SeoAutopilotStore;
      };
      if (!res.ok) throw new Error(data.error || "İşlem başarısız.");
      onPatchStore({
        ...(data.posts ? { posts: data.posts } : {}),
        ...(data.seoAutopilot ? { seoAutopilot: data.seoAutopilot } : {}),
      });
      const messages: Record<typeof action, string> = {
        approve: "Makale onaylandı, yayınlandı ve IndexNow/bildirimler tetiklendi.",
        unpublish: "Makale taslağa / onay bekleme durumuna alındı.",
        regenerate_cover: "Kapak görseli yeniden oluşturuldu.",
        regenerate_infographic: "Özet infografik yeniden oluşturuldu.",
      };
      onNotify("ok", messages[action]);
    } catch (err) {
      onNotify("err", err instanceof Error ? err.message : "Hata oluştu.");
    } finally {
      setPreviewBusy(null);
    }
  }

  async function handleRunAudit(payload: {
    mode: "self" | "url";
    url?: string;
    language: string;
  }) {
    setAuditing(true);
    try {
      const res = await fetch("/api/admin/seo/audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        error?: string;
        report?: { overallScore: number };
        seoAutopilot?: SeoAutopilotStore;
      };
      if (!res.ok) throw new Error(data.error || "Site analizi başarısız.");
      if (data.seoAutopilot) {
        onPatchStore({ seoAutopilot: data.seoAutopilot });
      }
      onNotify(
        "ok",
        `23 noktalı SEO röntgeni tamamlandı (${data.report?.overallScore ?? 0}/100).`
      );
    } catch (err) {
      onNotify("err", err instanceof Error ? err.message : "Analiz hatası.");
    } finally {
      setAuditing(false);
    }
  }

  async function handleAnalyzeGap(competitorUrl: string, language: string) {
    setGapAnalyzing(true);
    try {
      const res = await fetch("/api/admin/seo/gap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ competitorUrl, language }),
      });
      const data = (await res.json()) as {
        error?: string;
        gapReport?: { gaps: SeoContentGapItem[] };
        seoAutopilot?: SeoAutopilotStore;
      };
      if (!res.ok) throw new Error(data.error || "İçerik boşluğu analizi başarısız.");
      if (data.seoAutopilot) {
        onPatchStore({ seoAutopilot: data.seoAutopilot });
      }
      onNotify(
        "ok",
        `Rakip taraması bitti: ${data.gapReport?.gaps.length ?? 0} eksik konu fırsatı bulundu.`
      );
    } catch (err) {
      onNotify("err", err instanceof Error ? err.message : "Hata oluştu.");
    } finally {
      setGapAnalyzing(false);
    }
  }

  async function handleRankCheck(keyword?: string) {
    setTrackingBusy(true);
    try {
      const res = await fetch("/api/admin/seo/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "rank_check", keyword }),
      });
      const data = (await res.json()) as {
        error?: string;
        message?: string;
        seoAutopilot?: SeoAutopilotStore;
      };
      if (!res.ok) throw new Error(data.error || "Sıralama kontrolü başarısız.");
      if (data.seoAutopilot) {
        onPatchStore({ seoAutopilot: data.seoAutopilot });
      }
      onNotify("ok", data.message || "Sıralamalar güncellendi.");
    } catch (err) {
      onNotify("err", err instanceof Error ? err.message : "Hata oluştu.");
    } finally {
      setTrackingBusy(false);
    }
  }

  async function handleManualRank(payload: {
    keyword: string;
    position: number | null;
    topCompetitor?: string;
  }) {
    setTrackingBusy(true);
    try {
      const res = await fetch("/api/admin/seo/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "manual_rank", ...payload }),
      });
      const data = (await res.json()) as {
        error?: string;
        message?: string;
        seoAutopilot?: SeoAutopilotStore;
      };
      if (!res.ok) throw new Error(data.error || "Kayıt eklenemedi.");
      if (data.seoAutopilot) {
        onPatchStore({ seoAutopilot: data.seoAutopilot });
      }
      onNotify("ok", data.message || "Manuel sıralama kaydedildi.");
    } catch (err) {
      onNotify("err", err instanceof Error ? err.message : "Hata oluştu.");
    } finally {
      setTrackingBusy(false);
    }
  }

  async function handleGscSync() {
    setTrackingBusy(true);
    try {
      const res = await fetch("/api/admin/seo/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "gsc_sync" }),
      });
      const data = (await res.json()) as {
        error?: string;
        message?: string;
        seoAutopilot?: SeoAutopilotStore;
      };
      if (!res.ok) throw new Error(data.error || "GSC senkronizasyonu başarısız.");
      if (data.seoAutopilot) {
        onPatchStore({ seoAutopilot: data.seoAutopilot });
      }
      onNotify("ok", data.message || "GSC verileri güncellendi.");
    } catch (err) {
      onNotify("err", err instanceof Error ? err.message : "Hata oluştu.");
    } finally {
      setTrackingBusy(false);
    }
  }

  async function handleRedirectAction(payload: {
    action: "add" | "toggle" | "delete" | "dismiss_404" | "clear_404";
    fromPath?: string;
    toPath?: string;
    statusCode?: 301 | 308;
    id?: string;
    path?: string;
  }): Promise<boolean> {
    setRedirectsBusy(true);
    try {
      const res = await fetch("/api/admin/seo/redirects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        error?: string;
        message?: string;
        seoAutopilot?: SeoAutopilotStore;
      };
      if (!res.ok) throw new Error(data.error || "Yönlendirme işlemi başarısız.");
      if (data.seoAutopilot) {
        onPatchStore({ seoAutopilot: data.seoAutopilot });
      }
      onNotify("ok", data.message || "Güncellendi.");
      return true;
    } catch (err) {
      onNotify("err", err instanceof Error ? err.message : "Hata oluştu.");
      return false;
    } finally {
      setRedirectsBusy(false);
    }
  }

  const pendingBadge = store.posts.filter(
    (p) => !p.isPublished && p.approvalStatus === "pending_approval"
  ).length;
  const notFoundBadge = (store.seoAutopilot.notFoundLogs || []).filter(
    (l) => !l.resolved
  ).length;
  const cfg = store.seoAutopilot.config;

  return (
    <div className="space-y-5">
      {/* Header & Sub Navigation */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-[#111317]">
              SEO Otopilot Stüdyosu
            </h2>
            <p className="text-xs text-zinc-500">
              Tam otomatik cron, akıllı iç linkleme, IndexNow, içerik
              iyileştirici, rakip boşluk analizi ve bildirimler
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowConfig((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-xs font-bold text-zinc-700 hover:border-[#FF5F00]"
          >
            <Settings2 className="h-3.5 w-3.5" />
            <span>Marka Sesi &amp; Otomasyon Ayarları</span>
          </button>
        </div>

        {showConfig && (
          <div className="mt-4 space-y-4 border-t border-zinc-100 pt-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="text-[11px] font-bold text-zinc-600">
                  Hedef Alan Adı
                </label>
                <input
                  type="text"
                  value={cfg.targetDomain}
                  onChange={(e) =>
                    onPatchStore({
                      seoAutopilot: {
                        ...store.seoAutopilot,
                        config: { ...cfg, targetDomain: e.target.value },
                      },
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-zinc-600">
                  Varsayılan Dil
                </label>
                <select
                  value={cfg.defaultLanguage}
                  onChange={(e) =>
                    onPatchStore({
                      seoAutopilot: {
                        ...store.seoAutopilot,
                        config: { ...cfg, defaultLanguage: e.target.value },
                      },
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs"
                >
                  <option value="tr">Türkçe (TR)</option>
                  <option value="en">English (EN)</option>
                  <option value="de">Deutsch (DE)</option>
                  <option value="fr">Français (FR)</option>
                  <option value="es">Español (ES)</option>
                  <option value="nl">Nederlands (NL)</option>
                  <option value="ru">Русский (RU)</option>
                  <option value="ar">العربية (AR)</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] font-bold text-zinc-600">
                  Varsayılan Kapak Stili
                </label>
                <select
                  value={cfg.defaultCoverStyle}
                  onChange={(e) =>
                    onPatchStore({
                      seoAutopilot: {
                        ...store.seoAutopilot,
                        config: {
                          ...cfg,
                          defaultCoverStyle: e.target.value as SeoCoverStyle,
                        },
                      },
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs"
                >
                  <option value="Editoryal">Editoryal</option>
                  <option value="Foto">Foto</option>
                  <option value="İnfografik">İnfografik</option>
                  <option value="Vektör">Vektör</option>
                  <option value="Minimal">Minimal</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-[11px] font-bold text-zinc-600">
                Marka Sesi &amp; Editoryal Talimat (AI bu tona göre yazar)
              </label>
              <textarea
                rows={2}
                value={cfg.brandVoicePrompt}
                onChange={(e) =>
                  onPatchStore({
                    seoAutopilot: {
                      ...store.seoAutopilot,
                      config: { ...cfg, brandVoicePrompt: e.target.value },
                    },
                  })
                }
                className="mt-1 w-full rounded-xl border border-zinc-200 p-2.5 text-xs"
              />
            </div>

            {/* IndexNow, Webhook & Telegram settings */}
            <div className="grid grid-cols-1 gap-3 border-t border-zinc-100 pt-3 lg:grid-cols-3">
              <div className="space-y-2 rounded-xl border border-zinc-200 bg-zinc-50 p-3">
                <label className="flex items-center gap-2 text-xs font-extrabold text-[#111317]">
                  <input
                    type="checkbox"
                    checked={cfg.enableIndexNow}
                    onChange={(e) =>
                      onPatchStore({
                        seoAutopilot: {
                          ...store.seoAutopilot,
                          config: { ...cfg, enableIndexNow: e.target.checked },
                        },
                      })
                    }
                    className="h-3.5 w-3.5 accent-[#FF5F00]"
                  />
                  IndexNow Anında İndeksleme
                </label>
                <input
                  type="text"
                  value={cfg.indexNowKey}
                  onChange={(e) =>
                    onPatchStore({
                      seoAutopilot: {
                        ...store.seoAutopilot,
                        config: { ...cfg, indexNowKey: e.target.value },
                      },
                    })
                  }
                  placeholder="IndexNow Anahtarı"
                  className="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-[11px] font-mono"
                />
                <button
                  type="button"
                  onClick={() => handleTestIntegration("test_indexnow")}
                  className="inline-flex items-center gap-1 rounded-lg border border-zinc-300 bg-white px-2.5 py-1 text-[11px] font-bold hover:border-[#FF5F00]"
                >
                  <Send className="h-3 w-3" />
                  <span>IndexNow Test Et</span>
                </button>
              </div>

              <div className="space-y-2 rounded-xl border border-zinc-200 bg-zinc-50 p-3">
                <label className="flex items-center gap-2 text-xs font-extrabold text-[#111317]">
                  <input
                    type="checkbox"
                    checked={cfg.enableWebhookPublish}
                    onChange={(e) =>
                      onPatchStore({
                        seoAutopilot: {
                          ...store.seoAutopilot,
                          config: {
                            ...cfg,
                            enableWebhookPublish: e.target.checked,
                          },
                        },
                      })
                    }
                    className="h-3.5 w-3.5 accent-[#FF5F00]"
                  />
                  Harici Site / Webhook Yayın
                </label>
                <input
                  type="url"
                  value={cfg.webhookUrl || ""}
                  onChange={(e) =>
                    onPatchStore({
                      seoAutopilot: {
                        ...store.seoAutopilot,
                        config: { ...cfg, webhookUrl: e.target.value },
                      },
                    })
                  }
                  placeholder="https://digersiteniz.com/webhook"
                  className="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-[11px]"
                />
                <button
                  type="button"
                  onClick={() => handleTestIntegration("test_webhook")}
                  className="inline-flex items-center gap-1 rounded-lg border border-zinc-300 bg-white px-2.5 py-1 text-[11px] font-bold hover:border-[#FF5F00]"
                >
                  <Send className="h-3 w-3" />
                  <span>Webhook Test Et</span>
                </button>
              </div>

              <div className="space-y-2 rounded-xl border border-zinc-200 bg-zinc-50 p-3">
                <label className="flex items-center gap-2 text-xs font-extrabold text-[#111317]">
                  <input
                    type="checkbox"
                    checked={cfg.enableTelegramNotify}
                    onChange={(e) =>
                      onPatchStore({
                        seoAutopilot: {
                          ...store.seoAutopilot,
                          config: {
                            ...cfg,
                            enableTelegramNotify: e.target.checked,
                          },
                        },
                      })
                    }
                    className="h-3.5 w-3.5 accent-[#FF5F00]"
                  />
                  Telegram Bildirimi
                </label>
                <input
                  type="text"
                  value={cfg.telegramChatId || ""}
                  onChange={(e) =>
                    onPatchStore({
                      seoAutopilot: {
                        ...store.seoAutopilot,
                        config: { ...cfg, telegramChatId: e.target.value },
                      },
                    })
                  }
                  placeholder="Telegram Chat ID (ör. 123456789)"
                  className="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-[11px]"
                />
                <button
                  type="button"
                  onClick={() => handleTestIntegration("test_telegram")}
                  className="inline-flex items-center gap-1 rounded-lg border border-zinc-300 bg-white px-2.5 py-1 text-[11px] font-bold hover:border-[#FF5F00]"
                >
                  <Send className="h-3 w-3" />
                  <span>Telegram Test Et</span>
                </button>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                disabled={saving}
                onClick={() =>
                  onSaveCollection(
                    "seoAutopilot",
                    store.seoAutopilot,
                    "SEO Otopilot ve otomasyon ayarları kaydedildi."
                  )
                }
                className="rounded-xl bg-[#FF5F00] px-4 py-2 text-xs font-extrabold text-white"
              >
                Otomasyon Ayarlarını Kaydet
              </button>
            </div>
          </div>
        )}

        <div className="mt-4 flex flex-wrap gap-2 border-t border-zinc-100 pt-3">
          {SUB_TABS.map((t) => {
            const Icon = t.icon;
            const active = view === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setView(t.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                  active
                    ? "bg-[#111317] text-white"
                    : "bg-zinc-100 text-zinc-700 hover:bg-orange-50 hover:text-[#C44200]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{t.label}</span>
                {t.id === "queue" && pendingBadge > 0 && (
                  <span className="rounded-full bg-[#FF5F00] px-1.5 py-0.5 text-[10px] font-black text-white">
                    {pendingBadge}
                  </span>
                )}
                {t.id === "redirects" && notFoundBadge > 0 && (
                  <span className="rounded-full bg-red-500 px-1.5 py-0.5 text-[10px] font-black text-white">
                    {notFoundBadge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Subview */}
      {view === "overview" && (
        <SeoOverviewView
          store={store}
          storageMeta={storageMeta}
          hasSerperKey={hasSerperKey}
          hasGscConfig={hasGscConfig}
          savingConfig={saving}
          runningAutopilot={runningAutopilot}
          scheduling={scheduling}
          onUpdateConfig={handleUpdateConfig}
          onRunAutopilotNow={handleRunAutopilotNow}
          onAutoSchedule={handleAutoSchedule}
          onNavigate={setView}
        />
      )}

      {view === "queue" && (
        <SeoContentQueueView
          store={store}
          busyTopicId={busyTopicId}
          boostingPostId={boostingPostId}
          discovering={discovering}
          previewBusy={previewBusy}
          onDiscoverTopics={handleDiscoverTopics}
          onAddCustomTopic={handleAddCustomTopic}
          onGenerateTopic={handleGenerateTopic}
          onBoostPost={handleBoostPost}
          onScheduleTopic={handleScheduleTopic}
          onDeleteTopic={handleDeleteTopic}
          onPostAction={handlePostAction}
          onDeletePost={handleDeletePost}
        />
      )}

      {view === "calendar" && (
        <SeoCalendarView
          store={store}
          busyTopicId={busyTopicId}
          onGenerateTopic={(id) => handleGenerateTopic(id)}
          onScheduleTopic={handleScheduleTopic}
        />
      )}

      {view === "audit" && (
        <SeoAuditView
          store={store}
          auditing={auditing}
          gapAnalyzing={gapAnalyzing}
          onRunAudit={handleRunAudit}
          onAnalyzeGap={handleAnalyzeGap}
          onAddSuggestedTopic={handleAddSuggestedTopic}
          onAddGapTopic={handleAddSuggestedTopic}
        />
      )}

      {view === "redirects" && (
        <SeoRedirectsView
          store={store}
          busy={redirectsBusy}
          onRedirectAction={handleRedirectAction}
        />
      )}

      {view === "stats" && (
        <SeoStatsView
          store={store}
          hasSerperKey={hasSerperKey}
          hasGscConfig={hasGscConfig}
          trackingBusy={trackingBusy}
          onRankCheck={handleRankCheck}
          onManualRank={handleManualRank}
          onGscSync={handleGscSync}
        />
      )}
    </div>
  );
}

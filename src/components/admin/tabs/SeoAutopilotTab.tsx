"use client";

import { useState } from "react";
import {
  BarChart3,
  Calendar,
  LayoutDashboard,
  ListChecks,
  Radar,
  Settings2,
} from "lucide-react";
import type {
  BlogPost,
  CollectionKey,
  PostCategory,
  SeoAutopilotStore,
  SeoContentFormat,
  SeoCoverStyle,
  SeoSuggestedTopic,
  SiteStore,
} from "@/lib/types";
import { SeoOverviewView } from "@/components/admin/seo/SeoOverviewView";
import { SeoContentQueueView } from "@/components/admin/seo/SeoContentQueueView";
import { SeoCalendarView } from "@/components/admin/seo/SeoCalendarView";
import { SeoAuditView } from "@/components/admin/seo/SeoAuditView";
import { SeoStatsView } from "@/components/admin/seo/SeoStatsView";

type SubView = "overview" | "queue" | "calendar" | "audit" | "stats";

interface SeoAutopilotTabProps {
  store: SiteStore;
  saving: boolean;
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
  { id: "stats", label: "İstatistikler", icon: BarChart3 },
];

export function SeoAutopilotTab({
  store,
  saving,
  onPatchStore,
  onSaveCollection,
  onNotify,
}: SeoAutopilotTabProps) {
  const [view, setView] = useState<SubView>("overview");
  const [busyTopicId, setBusyTopicId] = useState<string | null>(null);
  const [discovering, setDiscovering] = useState(false);
  const [auditing, setAuditing] = useState(false);
  const [trackingBusy, setTrackingBusy] = useState(false);
  const [previewBusy, setPreviewBusy] = useState<string | null>(null);
  const [showConfig, setShowConfig] = useState(false);

  const hasSerperKey = Boolean(store.settings.serperApiKey?.trim());
  const hasGscConfig = Boolean(
    store.settings.gscSiteUrl?.trim() && store.settings.gscAccessToken?.trim()
  );

  async function handleToggleConfig(patch: {
    autoPublish?: boolean;
    approvalMode?: boolean;
  }) {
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
      "SEO Otopilot yayın modu güncellendi."
    );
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

  async function handleAddSuggestedTopic(topic: SeoSuggestedTopic) {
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
        approve: "Makale onaylandı ve sitede yayınlandı.",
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

  const pendingBadge = store.posts.filter(
    (p) => !p.isPublished && p.approvalStatus === "pending_approval"
  ).length;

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
              23 noktalı site röntgeni, çakışma korumalı konu havuzu, AI makale
              + 2 görsel üretimi ve sıralama takibi
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowConfig((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-xs font-bold text-zinc-700 hover:border-[#FF5F00]"
          >
            <Settings2 className="h-3.5 w-3.5" />
            <span>Marka Sesi &amp; Varsayılanlar</span>
          </button>
        </div>

        {showConfig && (
          <div className="mt-4 space-y-3 border-t border-zinc-100 pt-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="text-[11px] font-bold text-zinc-600">
                  Hedef Alan Adı
                </label>
                <input
                  type="text"
                  value={store.seoAutopilot.config.targetDomain}
                  onChange={(e) =>
                    onPatchStore({
                      seoAutopilot: {
                        ...store.seoAutopilot,
                        config: {
                          ...store.seoAutopilot.config,
                          targetDomain: e.target.value,
                        },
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
                  value={store.seoAutopilot.config.defaultLanguage}
                  onChange={(e) =>
                    onPatchStore({
                      seoAutopilot: {
                        ...store.seoAutopilot,
                        config: {
                          ...store.seoAutopilot.config,
                          defaultLanguage: e.target.value,
                        },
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
                  value={store.seoAutopilot.config.defaultCoverStyle}
                  onChange={(e) =>
                    onPatchStore({
                      seoAutopilot: {
                        ...store.seoAutopilot,
                        config: {
                          ...store.seoAutopilot.config,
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
                value={store.seoAutopilot.config.brandVoicePrompt}
                onChange={(e) =>
                  onPatchStore({
                    seoAutopilot: {
                      ...store.seoAutopilot,
                      config: {
                        ...store.seoAutopilot.config,
                        brandVoicePrompt: e.target.value,
                      },
                    },
                  })
                }
                className="mt-1 w-full rounded-xl border border-zinc-200 p-2.5 text-xs"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                disabled={saving}
                onClick={() =>
                  onSaveCollection(
                    "seoAutopilot",
                    store.seoAutopilot,
                    "SEO Otopilot ayarları kaydedildi."
                  )
                }
                className="rounded-xl bg-[#FF5F00] px-4 py-2 text-xs font-extrabold text-white"
              >
                Marka Ayarlarını Kaydet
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
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Subview */}
      {view === "overview" && (
        <SeoOverviewView
          store={store}
          hasSerperKey={hasSerperKey}
          hasGscConfig={hasGscConfig}
          savingConfig={saving}
          onToggleConfig={handleToggleConfig}
          onNavigate={setView}
        />
      )}

      {view === "queue" && (
        <SeoContentQueueView
          store={store}
          busyTopicId={busyTopicId}
          discovering={discovering}
          previewBusy={previewBusy}
          onDiscoverTopics={handleDiscoverTopics}
          onAddCustomTopic={handleAddCustomTopic}
          onGenerateTopic={handleGenerateTopic}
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
          onRunAudit={handleRunAudit}
          onAddSuggestedTopic={handleAddSuggestedTopic}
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

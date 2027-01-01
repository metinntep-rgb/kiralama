"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  BarChart3,
  Car,
  CheckCircle2,
  ExternalLink,
  FileText,
  Gift,
  LayoutTemplate,
  LogOut,
  MapPin,
  Megaphone,
  Navigation,
  Percent,
  Radar,
  Scale,
  Settings,
  Sparkles,
  Star,
} from "lucide-react";
import type { CollectionKey, SiteStore } from "@/lib/types";
import { GeminiAssistantDrawer } from "@/components/admin/GeminiAssistantDrawer";
import { AnalyticsPanelTab } from "@/components/admin/AnalyticsPanelTab";
import { LegalPagesTab } from "@/components/admin/LegalPagesTab";
import { VehiclesTab } from "@/components/admin/tabs/VehiclesTab";
import { WelcomePopupTab } from "@/components/admin/tabs/WelcomePopupTab";
import { PagesAndFaqsTab } from "@/components/admin/tabs/PagesAndFaqsTab";
import { TransfersTab } from "@/components/admin/tabs/TransfersTab";
import { LocationsTab } from "@/components/admin/tabs/LocationsTab";
import { AnnouncementsTab } from "@/components/admin/tabs/AnnouncementsTab";
import { CampaignsTab } from "@/components/admin/tabs/CampaignsTab";
import { PostsTab } from "@/components/admin/tabs/PostsTab";
import { ReviewsTab } from "@/components/admin/tabs/ReviewsTab";
import { SeoAutopilotTab } from "@/components/admin/tabs/SeoAutopilotTab";
import { SettingsTab } from "@/components/admin/tabs/SettingsTab";

interface AdminDashboardClientProps {
  initialStore: SiteStore;
  storageMeta: {
    storageMode: "postgres" | "local-json";
    vercelWithoutDb?: boolean;
    blobActive: boolean;
    cronSecretConfigured?: boolean;
    envGeminiConfigured?: boolean;
    envSerperConfigured?: boolean;
  };
}

type TabId =
  | "vehicles"
  | "welcome"
  | "analytics"
  | "seo-autopilot"
  | "pages"
  | "legal"
  | "transfers"
  | "locations"
  | "announcements"
  | "campaigns"
  | "posts"
  | "reviews"
  | "settings";

const TABS: Array<{
  id: TabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "vehicles", label: "Araçlar & Fiyatlar", icon: Car },
  { id: "welcome", label: "Açılış Kampanyası", icon: Gift },
  { id: "analytics", label: "Giriş-Çıkış & Trafik", icon: BarChart3 },
  { id: "seo-autopilot", label: "SEO Otopilot", icon: Radar },
  { id: "pages", label: "Sayfalar & SSS", icon: LayoutTemplate },
  { id: "legal", label: "Yasal Sayfalar", icon: Scale },
  { id: "transfers", label: "Transfer & Drop", icon: Navigation },
  { id: "locations", label: "Kiralama Noktaları", icon: MapPin },
  { id: "announcements", label: "Duyurular", icon: Megaphone },
  { id: "campaigns", label: "Kampanyalar", icon: Percent },
  { id: "posts", label: "Blog & Haberler", icon: FileText },
  { id: "reviews", label: "Google Yorumları", icon: Star },
  { id: "settings", label: "Site & API Ayarları", icon: Settings },
];

export function AdminDashboardClient({
  initialStore,
  storageMeta,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const [store, setStore] = useState<SiteStore>(initialStore);
  const [activeTab, setActiveTab] = useState<TabId>("vehicles");
  const [saving, setSaving] = useState(false);
  const [syncingReviews, setSyncingReviews] = useState(false);
  const [refreshingAnalytics, setRefreshingAnalytics] = useState(false);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );
  const [aiOpen, setAiOpen] = useState(false);

  function notify(type: "ok" | "err", text: string) {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  }

  async function saveCollectionToServer<K extends CollectionKey>(
    collection: K,
    payload: SiteStore[K],
    successMessage: string
  ) {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/store", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ collection, payload }),
      });
      if (res.status === 401) {
        notify("err", "Oturumunuz sona erdi, lütfen tekrar giriş yapın.");
        router.refresh();
        return;
      }
      const data = (await res.json()) as {
        error?: string;
        vercelWithoutDb?: boolean;
      };
      if (!res.ok) throw new Error(data.error || "Kaydedilemedi.");
      if (data.vercelWithoutDb) {
        notify(
          "err",
          "Uyarı: Vercel'de DATABASE_URL bağlı olmadığı için bu kayıt kalıcı değil. Lütfen Vercel Storage üzerinden Postgres ekleyin."
        );
      } else {
        notify("ok", successMessage);
      }
      router.refresh();
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Hata oluştu.");
    } finally {
      setSaving(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/admin/auth", { method: "DELETE" });
    router.refresh();
  }

  async function handleRefreshAnalytics() {
    setRefreshingAnalytics(true);
    try {
      const res = await fetch("/api/admin/store", { cache: "no-store" });
      if (res.status === 401) {
        notify("err", "Oturumunuz sona erdi, lütfen tekrar giriş yapın.");
        router.refresh();
        return;
      }
      const json = (await res.json()) as { store?: SiteStore };
      if (json.store) {
        setStore((prev) => ({ ...prev, analytics: json.store!.analytics }));
        notify("ok", "Ziyaretçi giriş-çıkış verileri güncellendi.");
      }
    } finally {
      setRefreshingAnalytics(false);
    }
  }

  async function handleResetAnalytics() {
    const emptyAnalytics = { totalPageViews: 0, totalCtaClicks: 0, sessions: [] };
    setStore((prev) => ({ ...prev, analytics: emptyAnalytics }));
    await saveCollectionToServer(
      "analytics",
      emptyAnalytics,
      "Analitik verileri sıfırlandı."
    );
  }

  async function handleSyncGoogleReviews() {
    setSyncingReviews(true);
    try {
      const res = await fetch("/api/admin/reviews-sync", { method: "POST" });
      if (res.status === 401) {
        notify("err", "Oturumunuz sona erdi, lütfen tekrar giriş yapın.");
        router.refresh();
        return;
      }
      const data = (await res.json()) as {
        syncedCount?: number;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || "Senkronizasyon başarısız.");
      const storeRes = await fetch("/api/admin/store");
      const storeJson = (await storeRes.json()) as { store?: SiteStore };
      if (storeJson.store) setStore(storeJson.store);
      notify("ok", `Google Maps'ten ${data.syncedCount ?? 0} güncel yorum çekildi.`);
      router.refresh();
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Yorum çekilemedi.");
    } finally {
      setSyncingReviews(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F4F5F7]">
      <header className="sticky top-0 z-30 border-b border-zinc-800 bg-[#0E1014] text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-white px-2.5 py-1">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/logo.png"
                alt="Öztürk Rent A Car"
                className="h-8 w-auto object-contain"
              />
            </div>
            <div>
              <h1 className="text-sm font-extrabold sm:text-base">
                Kurumsal Yönetim Paneli
              </h1>
              <p className="text-[11px] text-zinc-400">
                Veri:{" "}
                {storageMeta.storageMode === "postgres"
                  ? "PostgreSQL (Kalıcı Bulut)"
                  : "Geçici / Yerel JSON"}{" "}
                · Medya: {storageMeta.blobActive ? "Vercel Blob" : "Otomatik WebP"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setAiOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF5F00] px-3.5 py-2 text-xs font-extrabold text-white transition hover:bg-[#E55300]"
            >
              <Sparkles className="h-4 w-4" />
              <span>Gemini AI Asistan</span>
            </button>
            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 px-3 py-2 text-xs font-bold text-zinc-200 hover:bg-zinc-800"
            >
              <span>Siteyi Gör</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 px-3 py-2 text-xs font-bold text-zinc-300 hover:bg-zinc-800"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Çıkış</span>
            </button>
          </div>
        </div>
      </header>

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-[#111317] px-4 py-3 text-sm font-bold text-white shadow-xl ring-1 ring-white/10">
          <CheckCircle2
            className={`h-4 w-4 ${
              toast.type === "ok" ? "text-[#16A34A]" : "text-red-500"
            }`}
          />
          <span>{toast.text}</span>
        </div>
      )}

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {storageMeta.vercelWithoutDb && (
          <div className="mb-6 flex flex-col gap-2 rounded-2xl border border-red-300 bg-red-50 p-4 text-xs text-red-950 shadow-xs sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
              <div>
                <p className="text-sm font-extrabold text-red-900">
                  Vercel Kalıcı Veritabanı (DATABASE_URL) Henüz Bağlı Değil!
                </p>
                <p className="mt-0.5 leading-relaxed">
                  Vercel sunucuları kalıcı dosya yazımına izin vermez. Bu yüzden
                  panelden yaptığınız değişikliklerin ve yüklediğiniz fotoğrafların
                  canlı sitede görünmesi için Vercel projenize 1 tıkla ücretsiz bir{" "}
                  <strong>Neon Postgres (DATABASE_URL)</strong> bağlamanız gerekir
                  (Vercel Dashboard → Storage → Create Database → Neon).
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
          <div className="rounded-2xl border border-zinc-200 bg-white p-3.5 shadow-xs">
            <p className="text-[11px] font-bold text-zinc-500 uppercase">Araç Filosu</p>
            <p className="mt-1 text-2xl font-extrabold text-[#111317]">
              {store.vehicles.length}
            </p>
          </div>
          <div className="rounded-2xl border border-zinc-200 bg-white p-3.5 shadow-xs">
            <p className="text-[11px] font-bold text-zinc-500 uppercase">Noktalar</p>
            <p className="mt-1 text-2xl font-extrabold text-[#111317]">
              {store.locations.filter((l) => l.isActive).length}
            </p>
          </div>
          <div className="rounded-2xl border border-zinc-200 bg-white p-3.5 shadow-xs">
            <p className="text-[11px] font-bold text-zinc-500 uppercase">Drop / Transfer</p>
            <p className="mt-1 text-2xl font-extrabold text-[#FF5F00]">
              {store.transfers.filter((t) => t.isActive).length}
            </p>
          </div>
          <div className="rounded-2xl border border-zinc-200 bg-white p-3.5 shadow-xs">
            <p className="text-[11px] font-bold text-zinc-500 uppercase">Blog / Haber</p>
            <p className="mt-1 text-2xl font-extrabold text-[#111317]">
              {store.posts.length}
            </p>
          </div>
          <div className="col-span-2 rounded-2xl border border-zinc-200 bg-white p-3.5 shadow-xs sm:col-span-1">
            <p className="text-[11px] font-bold text-zinc-500 uppercase">Google Puanı</p>
            <p className="mt-1 text-2xl font-extrabold text-[#16A34A]">
              {store.settings.googleRating} ★
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <aside className="lg:col-span-3">
            <nav className="no-scrollbar flex gap-1.5 overflow-x-auto rounded-2xl border border-zinc-200 bg-white p-2 shadow-xs lg:sticky lg:top-20 lg:flex-col">
              {TABS.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-xs font-extrabold transition sm:text-sm ${
                      active
                        ? "bg-[#111317] text-white"
                        : "text-zinc-700 hover:bg-zinc-100"
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        active ? "text-[#FF5F00]" : "text-zinc-500"
                      }`}
                    />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>

          <main className="lg:col-span-9">
            {activeTab === "vehicles" && (
              <VehiclesTab
                vehicles={store.vehicles}
                saving={saving}
                onChange={(vehicles) => setStore((prev) => ({ ...prev, vehicles }))}
                onSave={() =>
                  saveCollectionToServer(
                    "vehicles",
                    store.vehicles,
                    "Araç filosu ve fiyatlar kaydedildi."
                  )
                }
              />
            )}

            {activeTab === "welcome" && (
              <WelcomePopupTab
                welcomePopup={store.welcomePopup}
                saving={saving}
                onChange={(welcomePopup) =>
                  setStore((prev) => ({ ...prev, welcomePopup }))
                }
                onSave={() =>
                  saveCollectionToServer(
                    "welcomePopup",
                    store.welcomePopup,
                    "Açılış kampanya penceresi güncellendi."
                  )
                }
              />
            )}

            {activeTab === "analytics" && (
              <AnalyticsPanelTab
                analytics={store.analytics}
                ga4MeasurementId={store.settings.ga4MeasurementId}
                onRefresh={handleRefreshAnalytics}
                onReset={handleResetAnalytics}
                refreshing={refreshingAnalytics}
              />
            )}

            {activeTab === "pages" && (
              <PagesAndFaqsTab
                pages={store.pages}
                faqs={store.faqs}
                saving={saving}
                onChangePages={(pages) => setStore((prev) => ({ ...prev, pages }))}
                onSavePages={() =>
                  saveCollectionToServer(
                    "pages",
                    store.pages,
                    "Sayfa içerikleri güncellendi."
                  )
                }
                onChangeFaqs={(faqs) => setStore((prev) => ({ ...prev, faqs }))}
                onSaveFaqs={() =>
                  saveCollectionToServer("faqs", store.faqs, "SSS listesi kaydedildi.")
                }
              />
            )}

            {activeTab === "legal" && (
              <LegalPagesTab
                legalPages={store.legalPages}
                onChange={(legalPages) =>
                  setStore((prev) => ({ ...prev, legalPages }))
                }
                onSave={() =>
                  saveCollectionToServer(
                    "legalPages",
                    store.legalPages,
                    "Yasal sayfalar ve sözleşme metinleri güncellendi."
                  )
                }
                saving={saving}
              />
            )}

            {activeTab === "transfers" && (
              <TransfersTab
                transfers={store.transfers}
                saving={saving}
                onChange={(transfers) =>
                  setStore((prev) => ({ ...prev, transfers }))
                }
                onSave={() =>
                  saveCollectionToServer(
                    "transfers",
                    store.transfers,
                    "Transfer ve Drop tarifeleri kaydedildi."
                  )
                }
              />
            )}

            {activeTab === "locations" && (
              <LocationsTab
                locations={store.locations}
                saving={saving}
                onChange={(locations) =>
                  setStore((prev) => ({ ...prev, locations }))
                }
                onSave={() =>
                  saveCollectionToServer(
                    "locations",
                    store.locations,
                    "Teslimat noktaları güncellendi."
                  )
                }
              />
            )}

            {activeTab === "announcements" && (
              <AnnouncementsTab
                announcements={store.announcements}
                saving={saving}
                onChange={(announcements) =>
                  setStore((prev) => ({ ...prev, announcements }))
                }
                onSave={() =>
                  saveCollectionToServer(
                    "announcements",
                    store.announcements,
                    "Duyurular güncellendi."
                  )
                }
              />
            )}

            {activeTab === "campaigns" && (
              <CampaignsTab
                campaigns={store.campaigns}
                saving={saving}
                onChange={(campaigns) =>
                  setStore((prev) => ({ ...prev, campaigns }))
                }
                onSave={() =>
                  saveCollectionToServer(
                    "campaigns",
                    store.campaigns,
                    "Kampanyalar kaydedildi."
                  )
                }
              />
            )}

            {activeTab === "posts" && (
              <PostsTab
                posts={store.posts}
                saving={saving}
                onChange={(posts) => setStore((prev) => ({ ...prev, posts }))}
                onSave={() =>
                  saveCollectionToServer(
                    "posts",
                    store.posts,
                    "Blog ve haberler kaydedildi."
                  )
                }
              />
            )}

            {activeTab === "seo-autopilot" && (
              <SeoAutopilotTab
                store={store}
                saving={saving}
                storageMeta={storageMeta}
                onPatchStore={(partial) =>
                  setStore((prev) => ({ ...prev, ...partial }))
                }
                onSaveCollection={saveCollectionToServer}
                onNotify={notify}
              />
            )}

            {activeTab === "reviews" && (
              <ReviewsTab
                reviews={store.reviews}
                saving={saving}
                syncing={syncingReviews}
                onChange={(reviews) => setStore((prev) => ({ ...prev, reviews }))}
                onSync={handleSyncGoogleReviews}
                onSave={() =>
                  saveCollectionToServer(
                    "reviews",
                    store.reviews,
                    "Yorumlar kaydedildi."
                  )
                }
              />
            )}

            {activeTab === "settings" && (
              <SettingsTab
                settings={store.settings}
                saving={saving}
                onChange={(settings) => setStore((prev) => ({ ...prev, settings }))}
                onSave={() =>
                  saveCollectionToServer(
                    "settings",
                    {
                      ...store.settings,
                      updatedAt: new Date().toISOString(),
                    },
                    "Site ayarları kaydedildi."
                  )
                }
              />
            )}
          </main>
        </div>
      </div>

      <GeminiAssistantDrawer isOpen={aiOpen} onClose={() => setAiOpen(false)} />
    </div>
  );
}

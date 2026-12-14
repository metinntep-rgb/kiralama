"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Car,
  MapPin,
  Megaphone,
  Percent,
  FileText,
  Star,
  Settings,
  Sparkles,
  LogOut,
  Plus,
  Trash2,
  Save,
  ExternalLink,
  RefreshCw,
  CheckCircle2,
  LayoutTemplate,
  Navigation,
  HelpCircle,
  BarChart3,
  Scale,
  AlertTriangle,
  Gift,
} from "lucide-react";
import type {
  Announcement,
  BlogPost,
  Campaign,
  CollectionKey,
  FaqItem,
  PageKey,
  PickupLocation,
  Review,
  SiteSettings,
  SiteStore,
  TransferRoute,
  Vehicle,
} from "@/lib/types";
import { slugifyTr } from "@/lib/pricing";
import { ImageUploadField } from "@/components/admin/ImageUploadField";
import { GeminiAssistantDrawer } from "@/components/admin/GeminiAssistantDrawer";
import { AnalyticsPanelTab } from "@/components/admin/AnalyticsPanelTab";
import { LegalPagesTab } from "@/components/admin/LegalPagesTab";

interface AdminDashboardClientProps {
  initialStore: SiteStore;
  storageMeta: {
    storageMode: "postgres" | "local-json";
    vercelWithoutDb?: boolean;
    blobActive: boolean;
  };
}

type TabId =
  | "vehicles"
  | "welcome"
  | "analytics"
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
  const [selectedPageKey, setSelectedPageKey] = useState<PageKey>("home");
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
      const res = await fetch("/api/admin/store");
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

  // Vehicles
  function addVehicle() {
    const newVeh: Vehicle = {
      id: `veh-${Date.now()}`,
      slug: `yeni-arac-${Date.now()}`,
      name: "Yeni Araç Modeli",
      brand: "Fiat",
      category: "Ekonomik",
      transmission: "Otomatik",
      fuel: "Benzin",
      seats: 5,
      doors: 4,
      luggage: 3,
      minAge: 21,
      deposit: 3000,
      dailyPrice: 1500,
      weeklyDailyPrice: 1380,
      monthlyDailyPrice: 1250,
      imageUrl: "/images/fleet/egea-sedan.jpg",
      features: ["Klima", "7/24 Yol Yardım", "Apple CarPlay"],
      description: "Gaziantep araç kiralama filomuza yeni eklenen bakımlı araç.",
      isFeatured: true,
      isAvailable: true,
      sortOrder: store.vehicles.length + 1,
      updatedAt: new Date().toISOString(),
    };
    setStore((prev) => ({ ...prev, vehicles: [newVeh, ...prev.vehicles] }));
  }

  function updateVehicle(id: string, patch: Partial<Vehicle>) {
    setStore((prev) => ({
      ...prev,
      vehicles: prev.vehicles.map((v) =>
        v.id === id
          ? {
              ...v,
              ...patch,
              slug: patch.name ? slugifyTr(patch.name) : v.slug,
              updatedAt: new Date().toISOString(),
            }
          : v
      ),
    }));
  }

  // Transfers
  function addTransfer() {
    const item: TransferRoute = {
      id: `tr-${Date.now()}`,
      fromCity: "Gaziantep",
      toCity: "Yeni Şehir / Nokta",
      serviceType: "drop",
      distanceKm: 120,
      durationText: "1 sa 30 dk",
      fee: 2500,
      notes: "Tek yön araç bırakma (Drop) hizmeti.",
      isActive: true,
      sortOrder: store.transfers.length + 1,
    };
    setStore((prev) => ({ ...prev, transfers: [item, ...prev.transfers] }));
  }

  // Locations
  function addLocation() {
    const loc: PickupLocation = {
      id: `loc-${Date.now()}`,
      name: "Yeni Teslimat Noktası",
      shortName: "Yeni Nokta",
      type: "city",
      address: "Gaziantep",
      workingHours: "7/24 Kesintisiz Hizmet",
      deliveryNote: "Randevulu araç teslimatı.",
      isActive: true,
      sortOrder: store.locations.length + 1,
    };
    setStore((prev) => ({ ...prev, locations: [...prev.locations, loc] }));
  }

  // FAQs
  function addFaq() {
    const item: FaqItem = {
      id: `faq-${Date.now()}`,
      question: "Yeni Soru?",
      answer: "Müşterilere görünecek net ve açıklayıcı cevap...",
      isActive: true,
    };
    setStore((prev) => ({ ...prev, faqs: [...prev.faqs, item] }));
  }

  // Announcements
  function addAnnouncement() {
    const ann: Announcement = {
      id: `ann-${Date.now()}`,
      title: "Yeni Duyuru",
      message: "Açılış sayfasında görünecek duyuru mesajını buraya yazın.",
      ctaLabel: "Araçları Gör",
      ctaHref: "/arac-filosu",
      placement: "top-bar",
      isActive: true,
      startsAt: "2026-01-01",
      endsAt: "2027-12-31",
    };
    setStore((prev) => ({
      ...prev,
      announcements: [ann, ...prev.announcements],
    }));
  }

  // Campaigns
  function addCampaign() {
    const camp: Campaign = {
      id: `camp-${Date.now()}`,
      slug: `kampanya-${Date.now()}`,
      title: "Yeni Kiralama Kampanyası",
      subtitle: "Kısa alt başlık",
      badgeText: "Fırsat",
      description: "Kampanya detayları...",
      imageUrl: "/images/campaign-airport.jpg",
      validUntil: "2027-12-31",
      isActive: true,
      sortOrder: store.campaigns.length + 1,
    };
    setStore((prev) => ({ ...prev, campaigns: [camp, ...prev.campaigns] }));
  }

  // Blog Posts
  function addPost() {
    const post: BlogPost = {
      id: `post-${Date.now()}`,
      slug: `yeni-yazi-${Date.now()}`,
      title: "Yeni Haber / Blog Başlığı",
      excerpt: "Yazının kısa özeti (Google arama sonuçlarında görünür).",
      content: "Yazının ana gövdesi...",
      category: "Haberler",
      coverImage: "/images/blog-kurumsal.jpg",
      seoTitle: "",
      seoDescription: "",
      publishedAt: new Date().toISOString().slice(0, 10),
      isPublished: true,
      author: "Öztürk Rent A Car",
    };
    setStore((prev) => ({ ...prev, posts: [post, ...prev.posts] }));
  }

  // Reviews
  function addReview() {
    const rev: Review = {
      id: `rev-${Date.now()}`,
      authorName: "Müşteri Adı",
      rating: 5,
      comment: "Google Haritalar üzerinden alınan gerçek müşteri yorumu...",
      relativeTime: "Yeni",
      publishedAt: new Date().toISOString().slice(0, 10),
      locationTag: "Gaziantep Havalimanı",
      source: "manual",
      isFeatured: true,
    };
    setStore((prev) => ({ ...prev, reviews: [rev, ...prev.reviews] }));
  }

  const activePageObj = store.pages[selectedPageKey];

  return (
    <div className="min-h-screen bg-[#F4F5F7]">
      {/* Executive Admin Header */}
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
                · Medya:{" "}
                {storageMeta.blobActive ? "Vercel Blob" : "Otomatik WebP"}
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

        {/* Quick Stats Summary */}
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

        {/* Layout: Sidebar + Workspace */}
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
            {/* TAB 1: VEHICLES */}
            {activeTab === "vehicles" && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white p-5">
                  <div>
                    <h2 className="text-lg font-extrabold text-[#111317]">
                      Araç Filosu &amp; Fotoğraf Stüdyosu
                    </h2>
                    <p className="text-xs text-zinc-500">
                      Yüklediğiniz her araç fotoğrafı otomatik olarak 16:10
                      stüdyo oranına dönüştürülür; dilerseniz stüdyoda kırpıp
                      parlaklık ayarlayabilirsiniz.
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={addVehicle}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-xs font-extrabold text-[#111317] hover:border-[#FF5F00]"
                    >
                      <Plus className="h-4 w-4 text-[#FF5F00]" />
                      <span>Yeni Araç</span>
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        saveCollectionToServer(
                          "vehicles",
                          store.vehicles,
                          "Araç filosu ve fiyatlar kaydedildi."
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF5F00] px-5 py-2.5 text-xs font-extrabold text-white hover:bg-[#E55300] disabled:opacity-50"
                    >
                      <Save className="h-4 w-4" />
                      <span>{saving ? "Kaydediliyor..." : "Kaydet"}</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-4">
                  {store.vehicles.map((veh) => (
                    <div
                      key={veh.id}
                      className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs"
                    >
                      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
                        <div>
                          <label className="block text-xs font-bold text-zinc-600">
                            Araç Adı
                          </label>
                          <input
                            type="text"
                            value={veh.name}
                            onChange={(e) =>
                              updateVehicle(veh.id, { name: e.target.value })
                            }
                            className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm font-bold"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-zinc-600">
                            Kategori
                          </label>
                          <select
                            value={veh.category}
                            onChange={(e) =>
                              updateVehicle(veh.id, {
                                category: e.target.value as Vehicle["category"],
                              })
                            }
                            className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
                          >
                            <option value="Ekonomik">Ekonomik</option>
                            <option value="Orta Sınıf">Orta Sınıf</option>
                            <option value="Üst Sınıf">Üst Sınıf</option>
                            <option value="SUV">SUV</option>
                            <option value="Ticari / MPV">Ticari / MPV</option>
                            <option value="Lüks">Lüks</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-zinc-600">
                            Vites / Yakıt
                          </label>
                          <div className="mt-1 grid grid-cols-2 gap-2">
                            <select
                              value={veh.transmission}
                              onChange={(e) =>
                                updateVehicle(veh.id, {
                                  transmission: e.target.value as Vehicle["transmission"],
                                })
                              }
                              className="rounded-xl border border-zinc-200 px-2 py-2 text-xs"
                            >
                              <option value="Manuel">Manuel</option>
                              <option value="Otomatik">Otomatik</option>
                            </select>
                            <select
                              value={veh.fuel}
                              onChange={(e) =>
                                updateVehicle(veh.id, {
                                  fuel: e.target.value as Vehicle["fuel"],
                                })
                              }
                              className="rounded-xl border border-zinc-200 px-2 py-2 text-xs"
                            >
                              <option value="Benzin">Benzin</option>
                              <option value="Dizel">Dizel</option>
                              <option value="Hibrit">Hibrit</option>
                              <option value="Elektrik">Elektrik</option>
                            </select>
                          </div>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          <div>
                            <label className="block text-[11px] font-bold text-zinc-600">
                              1-3 Gün (₺)
                            </label>
                            <input
                              type="number"
                              value={veh.dailyPrice}
                              onChange={(e) =>
                                updateVehicle(veh.id, {
                                  dailyPrice: Number(e.target.value),
                                })
                              }
                              className="mt-1 w-full rounded-xl border border-zinc-200 px-2 py-2 text-sm font-extrabold text-[#FF5F00]"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-zinc-600">
                              4-7 Gün (₺)
                            </label>
                            <input
                              type="number"
                              value={veh.weeklyDailyPrice}
                              onChange={(e) =>
                                updateVehicle(veh.id, {
                                  weeklyDailyPrice: Number(e.target.value),
                                })
                              }
                              className="mt-1 w-full rounded-xl border border-zinc-200 px-2 py-2 text-sm font-bold"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-zinc-600">
                              8+ Gün (₺)
                            </label>
                            <input
                              type="number"
                              value={veh.monthlyDailyPrice}
                              onChange={(e) =>
                                updateVehicle(veh.id, {
                                  monthlyDailyPrice: Number(e.target.value),
                                })
                              }
                              className="mt-1 w-full rounded-xl border border-zinc-200 px-2 py-2 text-sm font-bold"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                        <ImageUploadField
                          label="Ana Araç Fotoğrafı"
                          value={veh.imageUrl}
                          preset="vehicle"
                          onChange={(url) =>
                            updateVehicle(veh.id, { imageUrl: url })
                          }
                        />
                        <div>
                          <label className="block text-xs font-bold text-zinc-700">
                            SEO Araç Açıklaması
                          </label>
                          <textarea
                            rows={3}
                            value={veh.description}
                            onChange={(e) =>
                              updateVehicle(veh.id, {
                                description: e.target.value,
                              })
                            }
                            className="mt-1 w-full rounded-xl border border-zinc-200 p-2.5 text-xs"
                          />
                        </div>
                      </div>

                      <details className="mt-4 rounded-xl border border-zinc-200 bg-zinc-50/70 p-3.5">
                        <summary className="cursor-pointer text-xs font-extrabold text-[#111317]">
                          Detaylı Koşullar, Galeri Fotoğrafları &amp; SEO Ayarları
                        </summary>
                        <div className="mt-4 space-y-4">
                          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                            <div>
                              <label className="text-[11px] font-bold text-zinc-600">
                                Model Yılı
                              </label>
                              <input
                                type="number"
                                value={veh.year ?? 2025}
                                onChange={(e) =>
                                  updateVehicle(veh.id, {
                                    year: Number(e.target.value),
                                  })
                                }
                                className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-bold"
                              />
                            </div>
                            <div>
                              <label className="text-[11px] font-bold text-zinc-600">
                                Depozito (₺)
                              </label>
                              <input
                                type="number"
                                value={veh.deposit}
                                onChange={(e) =>
                                  updateVehicle(veh.id, {
                                    deposit: Number(e.target.value),
                                  })
                                }
                                className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-bold"
                              />
                            </div>
                            <div>
                              <label className="text-[11px] font-bold text-zinc-600">
                                Min. Yaş
                              </label>
                              <input
                                type="number"
                                value={veh.minAge}
                                onChange={(e) =>
                                  updateVehicle(veh.id, {
                                    minAge: Number(e.target.value),
                                  })
                                }
                                className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-bold"
                              />
                            </div>
                            <div>
                              <label className="text-[11px] font-bold text-zinc-600">
                                Min. Ehliyet (Yıl)
                              </label>
                              <input
                                type="number"
                                value={veh.minLicenseYears ?? 2}
                                onChange={(e) =>
                                  updateVehicle(veh.id, {
                                    minLicenseYears: Number(e.target.value),
                                  })
                                }
                                className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-bold"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                            <div>
                              <label className="text-[11px] font-bold text-zinc-600">
                                Donanımlar (Virgülle ayırın)
                              </label>
                              <input
                                type="text"
                                value={veh.features.join(", ")}
                                onChange={(e) =>
                                  updateVehicle(veh.id, {
                                    features: e.target.value
                                      .split(",")
                                      .map((s) => s.trim())
                                      .filter(Boolean),
                                  })
                                }
                                className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs"
                              />
                            </div>
                            <div>
                              <label className="text-[11px] font-bold text-zinc-600">
                                Kilometre Sınırı
                              </label>
                              <input
                                type="text"
                                value={veh.kmLimitText ?? ""}
                                onChange={(e) =>
                                  updateVehicle(veh.id, {
                                    kmLimitText: e.target.value,
                                  })
                                }
                                placeholder="Günlük 350 km · Haftalık 2.200 km · Aylık 4.500 km"
                                className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                            <div>
                              <label className="text-[11px] font-bold text-zinc-600">
                                Kasko &amp; Sigorta Kapsamı
                              </label>
                              <textarea
                                rows={2}
                                value={veh.insuranceInfo ?? ""}
                                onChange={(e) =>
                                  updateVehicle(veh.id, {
                                    insuranceInfo: e.target.value,
                                  })
                                }
                                placeholder="Boş bırakılırsa standart Rent A Car Kasko metni görünür"
                                className="mt-1 w-full rounded-lg border border-zinc-200 bg-white p-2 text-xs"
                              />
                            </div>
                            <div>
                              <label className="text-[11px] font-bold text-zinc-600">
                                Ek Sürücü Şartları
                              </label>
                              <textarea
                                rows={2}
                                value={veh.extraDriverPolicy ?? ""}
                                onChange={(e) =>
                                  updateVehicle(veh.id, {
                                    extraDriverPolicy: e.target.value,
                                  })
                                }
                                placeholder="Boş bırakılırsa standart ek sürücü metni görünür"
                                className="mt-1 w-full rounded-lg border border-zinc-200 bg-white p-2 text-xs"
                              />
                            </div>
                            <div>
                              <label className="text-[11px] font-bold text-zinc-600">
                                Yakıt Politikası
                              </label>
                              <input
                                type="text"
                                value={veh.fuelPolicy ?? ""}
                                onChange={(e) =>
                                  updateVehicle(veh.id, {
                                    fuelPolicy: e.target.value,
                                  })
                                }
                                placeholder="Eşit Yakıt Seviyesi"
                                className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs"
                              />
                            </div>
                            <div>
                              <label className="text-[11px] font-bold text-zinc-600">
                                İptal Koşulları
                              </label>
                              <input
                                type="text"
                                value={veh.cancellationPolicy ?? ""}
                                onChange={(e) =>
                                  updateVehicle(veh.id, {
                                    cancellationPolicy: e.target.value,
                                  })
                                }
                                placeholder="Teslimattan 2 saat öncesine kadar ücretsiz iptal"
                                className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                            <div>
                              <label className="text-[11px] font-bold text-zinc-600">
                                SEO Başlığı (Meta Title)
                              </label>
                              <input
                                type="text"
                                value={veh.seoTitle ?? ""}
                                onChange={(e) =>
                                  updateVehicle(veh.id, { seoTitle: e.target.value })
                                }
                                className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs"
                              />
                            </div>
                            <div>
                              <label className="text-[11px] font-bold text-zinc-600">
                                SEO Açıklaması (Meta Description)
                              </label>
                              <input
                                type="text"
                                value={veh.seoDescription ?? ""}
                                onChange={(e) =>
                                  updateVehicle(veh.id, {
                                    seoDescription: e.target.value,
                                  })
                                }
                                className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs"
                              />
                            </div>
                            <div>
                              <label className="text-[11px] font-bold text-zinc-600">
                                Görsel Alt Etiketi (SEO Alt)
                              </label>
                              <input
                                type="text"
                                value={veh.imageAlt ?? ""}
                                onChange={(e) =>
                                  updateVehicle(veh.id, { imageAlt: e.target.value })
                                }
                                className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs"
                              />
                            </div>
                          </div>

                          <div>
                            <div className="flex items-center justify-between">
                              <label className="text-[11px] font-bold text-zinc-700">
                                Ek Galeri Fotoğrafları ({(veh.gallery ?? []).length})
                              </label>
                              <button
                                type="button"
                                onClick={() =>
                                  updateVehicle(veh.id, {
                                    gallery: [
                                      ...(veh.gallery ?? []),
                                      veh.imageUrl,
                                    ],
                                  })
                                }
                                className="rounded-lg bg-[#111317] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#FF5F00]"
                              >
                                + Galeri Fotoğrafı Ekle
                              </button>
                            </div>
                            {(veh.gallery ?? []).length > 0 && (
                              <div className="mt-3 space-y-3">
                                {(veh.gallery ?? []).map((gUrl, gIdx) => (
                                  <div
                                    key={`${veh.id}-gal-${gIdx}`}
                                    className="rounded-xl border border-zinc-200 bg-white p-3"
                                  >
                                    <ImageUploadField
                                      label={`Galeri Fotoğrafı #${gIdx + 1}`}
                                      value={gUrl}
                                      preset="vehicle"
                                      onChange={(url) => {
                                        const nextGal = [...(veh.gallery ?? [])];
                                        nextGal[gIdx] = url;
                                        updateVehicle(veh.id, { gallery: nextGal });
                                      }}
                                    />
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateVehicle(veh.id, {
                                          gallery: (veh.gallery ?? []).filter(
                                            (_, idx) => idx !== gIdx
                                          ),
                                        })
                                      }
                                      className="mt-2 text-[11px] font-bold text-red-600"
                                    >
                                      Galeriden Kaldır
                                    </button>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </details>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-3">
                        <div className="flex flex-wrap items-center gap-4 text-xs font-bold">
                          <label className="inline-flex cursor-pointer items-center gap-1.5">
                            <input
                              type="checkbox"
                              checked={veh.isAvailable}
                              onChange={(e) =>
                                updateVehicle(veh.id, {
                                  isAvailable: e.target.checked,
                                })
                              }
                              className="accent-[#FF5F00]"
                            />
                            <span>Sitede Yayında</span>
                          </label>
                          <label className="inline-flex cursor-pointer items-center gap-1.5">
                            <input
                              type="checkbox"
                              checked={veh.isFeatured}
                              onChange={(e) =>
                                updateVehicle(veh.id, {
                                  isFeatured: e.target.checked,
                                })
                              }
                              className="accent-[#FF5F00]"
                            />
                            <span>Ana Sayfada Öne Çıkar</span>
                          </label>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setStore((prev) => ({
                              ...prev,
                              vehicles: prev.vehicles.filter((v) => v.id !== veh.id),
                            }))
                          }
                          className="inline-flex items-center gap-1 text-xs font-bold text-red-600 hover:underline"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Aracı Sil</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 1B: WELCOME POPUP CAMPAIGN */}
            {activeTab === "welcome" && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white p-5">
                  <div>
                    <h2 className="text-lg font-extrabold text-[#111317]">
                      Açılış Kampanya Penceresi (Site İlk Açıldığında)
                    </h2>
                    <p className="text-xs text-zinc-500">
                      Müşteriler siteyi ilk açtığında ekrana gelecek kampanya /
                      duyuru penceresini buradan açıp kapatabilirsiniz.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() =>
                      saveCollectionToServer(
                        "welcomePopup",
                        store.welcomePopup,
                        "Açılış kampanya penceresi güncellendi."
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF5F00] px-5 py-2.5 text-xs font-extrabold text-white"
                  >
                    <Save className="h-4 w-4" />
                    <span>{saving ? "Kaydediliyor..." : "Kaydet"}</span>
                  </button>
                </div>

                <div className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs">
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4">
                    <div>
                      <p className="text-sm font-extrabold text-[#111317]">
                        Kampanya Penceresi Durumu
                      </p>
                      <p className="text-xs text-zinc-500">
                        Kapattığınızda ziyaretçilere açılış kampanya penceresi
                        gösterilmez.
                      </p>
                    </div>
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-extrabold ring-1 ring-zinc-200">
                      <input
                        type="checkbox"
                        checked={store.welcomePopup.isActive}
                        onChange={(e) =>
                          setStore((prev) => ({
                            ...prev,
                            welcomePopup: {
                              ...prev.welcomePopup,
                              isActive: e.target.checked,
                            },
                          }))
                        }
                        className="h-4 w-4 accent-[#FF5F00]"
                      />
                      <span>
                        {store.welcomePopup.isActive
                          ? "Yayında (Açılışta Göster)"
                          : "Pasif (Kaldırıldı)"}
                      </span>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <label className="text-xs font-bold text-zinc-600">
                        Kampanya Başlığı
                      </label>
                      <input
                        type="text"
                        value={store.welcomePopup.title}
                        onChange={(e) =>
                          setStore((prev) => ({
                            ...prev,
                            welcomePopup: {
                              ...prev.welcomePopup,
                              title: e.target.value,
                            },
                          }))
                        }
                        className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm font-bold"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-zinc-600">
                        Rozet Etiketi
                      </label>
                      <input
                        type="text"
                        value={store.welcomePopup.badgeText}
                        onChange={(e) =>
                          setStore((prev) => ({
                            ...prev,
                            welcomePopup: {
                              ...prev.welcomePopup,
                              badgeText: e.target.value,
                            },
                          }))
                        }
                        className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm font-bold"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-zinc-600">
                      Kampanya Mesajı / Açıklama
                    </label>
                    <textarea
                      rows={3}
                      value={store.welcomePopup.message}
                      onChange={(e) =>
                        setStore((prev) => ({
                          ...prev,
                          welcomePopup: {
                            ...prev.welcomePopup,
                            message: e.target.value,
                          },
                        }))
                      }
                      className="mt-1 w-full rounded-xl border border-zinc-200 p-3 text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <label className="text-xs font-bold text-zinc-600">
                        Buton Yazısı
                      </label>
                      <input
                        type="text"
                        value={store.welcomePopup.ctaLabel}
                        onChange={(e) =>
                          setStore((prev) => ({
                            ...prev,
                            welcomePopup: {
                              ...prev.welcomePopup,
                              ctaLabel: e.target.value,
                            },
                          }))
                        }
                        className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs font-bold"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-zinc-600">
                        Buton Linki
                      </label>
                      <input
                        type="text"
                        value={store.welcomePopup.ctaHref}
                        onChange={(e) =>
                          setStore((prev) => ({
                            ...prev,
                            welcomePopup: {
                              ...prev.welcomePopup,
                              ctaHref: e.target.value,
                            },
                          }))
                        }
                        className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs"
                      />
                    </div>
                  </div>

                  <ImageUploadField
                    label="Açılış Kampanyası Görseli (İsteğe Bağlı)"
                    value={store.welcomePopup.imageUrl}
                    preset="banner"
                    onChange={(url) =>
                      setStore((prev) => ({
                        ...prev,
                        welcomePopup: {
                          ...prev.welcomePopup,
                          imageUrl: url,
                        },
                      }))
                    }
                  />

                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-zinc-700">
                    <input
                      type="checkbox"
                      checked={store.welcomePopup.showOncePerSession}
                      onChange={(e) =>
                        setStore((prev) => ({
                          ...prev,
                          welcomePopup: {
                            ...prev.welcomePopup,
                            showOncePerSession: e.target.checked,
                          },
                        }))
                      }
                      className="accent-[#FF5F00]"
                    />
                    <span>
                      Her ziyaretçiye aynı oturumda yalnızca bir kez göster
                    </span>
                  </label>
                </div>
              </div>
            )}

            {/* TAB 1B: ANALYTICS */}
            {activeTab === "analytics" && (
              <AnalyticsPanelTab
                analytics={store.analytics}
                ga4MeasurementId={store.settings.ga4MeasurementId}
                onRefresh={handleRefreshAnalytics}
                onReset={handleResetAnalytics}
                refreshing={refreshingAnalytics}
              />
            )}

            {/* TAB 2: FULL PAGE CMS & FAQs */}
            {activeTab === "pages" && (
              <div className="space-y-6">
                <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 pb-4">
                    <div>
                      <h2 className="text-lg font-extrabold text-[#111317]">
                        Sayfa İçerikleri &amp; SEO Editörü
                      </h2>
                      <p className="text-xs text-zinc-500">
                        Sitedeki her sayfanın başlığını, açıklamasını, gövde
                        yazısını ve Google SEO etiketlerini buradan düzenleyin.
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        saveCollectionToServer(
                          "pages",
                          store.pages,
                          "Sayfa içerikleri güncellendi."
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF5F00] px-5 py-2.5 text-xs font-extrabold text-white"
                    >
                      <Save className="h-4 w-4" />
                      <span>Sayfaları Kaydet</span>
                    </button>
                  </div>

                  {/* Page Selector Pills */}
                  <div className="mt-4 flex flex-wrap gap-2">
                    {(Object.keys(store.pages) as PageKey[]).map((key) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setSelectedPageKey(key)}
                        className={`rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                          selectedPageKey === key
                            ? "bg-[#111317] text-white"
                            : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
                        }`}
                      >
                        {store.pages[key].label}
                      </button>
                    ))}
                  </div>

                  {activePageObj && (
                    <div className="mt-5 space-y-4 border-t border-zinc-100 pt-5">
                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <div>
                          <label className="text-xs font-bold text-zinc-600">
                            Üst Küçük Başlık (Eyebrow)
                          </label>
                          <input
                            type="text"
                            value={activePageObj.eyebrow}
                            onChange={(e) =>
                              setStore((prev) => ({
                                ...prev,
                                pages: {
                                  ...prev.pages,
                                  [selectedPageKey]: {
                                    ...activePageObj,
                                    eyebrow: e.target.value,
                                  },
                                },
                              }))
                            }
                            className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm font-bold"
                          />
                        </div>
                        <div>
                          <label className="text-xs font-bold text-zinc-600">
                            Ana Başlık (H1)
                          </label>
                          <input
                            type="text"
                            value={activePageObj.title}
                            onChange={(e) =>
                              setStore((prev) => ({
                                ...prev,
                                pages: {
                                  ...prev.pages,
                                  [selectedPageKey]: {
                                    ...activePageObj,
                                    title: e.target.value,
                                  },
                                },
                              }))
                            }
                            className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm font-bold"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="text-xs font-bold text-zinc-600">
                          Alt Açıklama
                        </label>
                        <textarea
                          rows={2}
                          value={activePageObj.subtitle}
                          onChange={(e) =>
                            setStore((prev) => ({
                              ...prev,
                              pages: {
                                ...prev.pages,
                                [selectedPageKey]: {
                                  ...activePageObj,
                                  subtitle: e.target.value,
                                },
                              },
                            }))
                          }
                          className="mt-1 w-full rounded-xl border border-zinc-200 p-3 text-xs"
                        />
                      </div>

                      <div>
                        <label className="text-xs font-bold text-zinc-600">
                          Sayfa Detay / Gövde Metni
                        </label>
                        <textarea
                          rows={4}
                          value={activePageObj.body}
                          onChange={(e) =>
                            setStore((prev) => ({
                              ...prev,
                              pages: {
                                ...prev.pages,
                                [selectedPageKey]: {
                                  ...activePageObj,
                                  body: e.target.value,
                                },
                              },
                            }))
                          }
                          className="mt-1 w-full rounded-xl border border-zinc-200 p-3 text-xs leading-relaxed"
                        />
                      </div>

                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <div>
                          <label className="text-xs font-bold text-zinc-600">
                            Google SEO Başlığı (Meta Title)
                          </label>
                          <input
                            type="text"
                            value={activePageObj.seoTitle}
                            onChange={(e) =>
                              setStore((prev) => ({
                                ...prev,
                                pages: {
                                  ...prev.pages,
                                  [selectedPageKey]: {
                                    ...activePageObj,
                                    seoTitle: e.target.value,
                                  },
                                },
                              }))
                            }
                            className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs"
                          />
                        </div>
                        <div>
                          <label className="text-xs font-bold text-zinc-600">
                            Google SEO Açıklaması (Meta Description)
                          </label>
                          <input
                            type="text"
                            value={activePageObj.seoDescription}
                            onChange={(e) =>
                              setStore((prev) => ({
                                ...prev,
                                pages: {
                                  ...prev.pages,
                                  [selectedPageKey]: {
                                    ...activePageObj,
                                    seoDescription: e.target.value,
                                  },
                                },
                              }))
                            }
                            className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* FAQs Editor */}
                <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 pb-4">
                    <div className="flex items-center gap-2">
                      <HelpCircle className="h-5 w-5 text-[#FF5F00]" />
                      <div>
                        <h3 className="text-base font-extrabold text-[#111317]">
                          Sıkça Sorulan Sorular (Ana Sayfa &amp; GEO)
                        </h3>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={addFaq}
                        className="inline-flex items-center gap-1 rounded-xl border border-zinc-300 px-3.5 py-2 text-xs font-extrabold"
                      >
                        <Plus className="h-3.5 w-3.5 text-[#FF5F00]" />
                        <span>Soru Ekle</span>
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() =>
                          saveCollectionToServer(
                            "faqs",
                            store.faqs,
                            "SSS listesi kaydedildi."
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-xl bg-[#FF5F00] px-4 py-2 text-xs font-extrabold text-white"
                      >
                        <Save className="h-3.5 w-3.5" />
                        <span>SSS Kaydet</span>
                      </button>
                    </div>
                  </div>

                  <div className="mt-4 space-y-3">
                    {store.faqs.map((faq) => (
                      <div
                        key={faq.id}
                        className="space-y-2 rounded-xl border border-zinc-200 bg-zinc-50 p-4"
                      >
                        <input
                          type="text"
                          value={faq.question}
                          onChange={(e) =>
                            setStore((prev) => ({
                              ...prev,
                              faqs: prev.faqs.map((f) =>
                                f.id === faq.id
                                  ? { ...f, question: e.target.value }
                                  : f
                              ),
                            }))
                          }
                          className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm font-bold"
                        />
                        <textarea
                          rows={2}
                          value={faq.answer}
                          onChange={(e) =>
                            setStore((prev) => ({
                              ...prev,
                              faqs: prev.faqs.map((f) =>
                                f.id === faq.id
                                  ? { ...f, answer: e.target.value }
                                  : f
                              ),
                            }))
                          }
                          className="w-full rounded-lg border border-zinc-200 bg-white p-2.5 text-xs"
                        />
                        <div className="flex items-center justify-between text-xs font-bold">
                          <label className="inline-flex items-center gap-1.5">
                            <input
                              type="checkbox"
                              checked={faq.isActive}
                              onChange={(e) =>
                                setStore((prev) => ({
                                  ...prev,
                                  faqs: prev.faqs.map((f) =>
                                    f.id === faq.id
                                      ? { ...f, isActive: e.target.checked }
                                      : f
                                  ),
                                }))
                              }
                              className="accent-[#FF5F00]"
                            />
                            <span>Yayında</span>
                          </label>
                          <button
                            type="button"
                            onClick={() =>
                              setStore((prev) => ({
                                ...prev,
                                faqs: prev.faqs.filter((f) => f.id !== faq.id),
                              }))
                            }
                            className="text-red-600"
                          >
                            Sil
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2B: LEGAL PAGES */}
            {activeTab === "legal" && (
              <LegalPagesTab
                legalPages={store.legalPages}
                onChange={(updated) =>
                  setStore((prev) => ({ ...prev, legalPages: updated }))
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

            {/* TAB 3: TRANSFERS & DROP */}
            {activeTab === "transfers" && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white p-5">
                  <div>
                    <h2 className="text-lg font-extrabold text-[#111317]">
                      Transfer &amp; Şehirlerarası Drop Ücretleri
                    </h2>
                    <p className="text-xs text-zinc-500">
                      Gaziantep çıkışlı tek yön drop şehirlerini ve şoförlü VIP
                      transfer ücretlerini yönetin.
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={addTransfer}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-xs font-extrabold"
                    >
                      <Plus className="h-4 w-4 text-[#FF5F00]" />
                      <span>Güzergah Ekle</span>
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        saveCollectionToServer(
                          "transfers",
                          store.transfers,
                          "Transfer ve Drop tarifeleri kaydedildi."
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF5F00] px-5 py-2.5 text-xs font-extrabold text-white"
                    >
                      <Save className="h-4 w-4" />
                      <span>Kaydet</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {store.transfers.map((tr) => (
                    <div
                      key={tr.id}
                      className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs"
                    >
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[11px] font-bold text-zinc-600">
                            Hizmet Türü
                          </label>
                          <select
                            value={tr.serviceType}
                            onChange={(e) =>
                              setStore((prev) => ({
                                ...prev,
                                transfers: prev.transfers.map((x) =>
                                  x.id === tr.id
                                    ? {
                                        ...x,
                                        serviceType: e.target
                                          .value as TransferRoute["serviceType"],
                                      }
                                    : x
                                ),
                              }))
                            }
                            className="mt-1 w-full rounded-xl border border-zinc-200 px-2.5 py-2 text-xs font-bold"
                          >
                            <option value="drop">Tek Yön Drop</option>
                            <option value="vip-transfer">Şoförlü VIP Transfer</option>
                          </select>
                        </div>
                        <div>
                          <label className="text-[11px] font-bold text-zinc-600">
                            Ücret (₺)
                          </label>
                          <input
                            type="number"
                            value={tr.fee}
                            onChange={(e) =>
                              setStore((prev) => ({
                                ...prev,
                                transfers: prev.transfers.map((x) =>
                                  x.id === tr.id
                                    ? { ...x, fee: Number(e.target.value) }
                                    : x
                                ),
                              }))
                            }
                            className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm font-extrabold text-[#FF5F00]"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={tr.fromCity}
                          onChange={(e) =>
                            setStore((prev) => ({
                              ...prev,
                              transfers: prev.transfers.map((x) =>
                                x.id === tr.id
                                  ? { ...x, fromCity: e.target.value }
                                  : x
                              ),
                            }))
                          }
                          placeholder="Başlangıç"
                          className="rounded-xl border border-zinc-200 px-3 py-2 text-xs font-bold"
                        />
                        <input
                          type="text"
                          value={tr.toCity}
                          onChange={(e) =>
                            setStore((prev) => ({
                              ...prev,
                              transfers: prev.transfers.map((x) =>
                                x.id === tr.id
                                  ? { ...x, toCity: e.target.value }
                                  : x
                              ),
                            }))
                          }
                          placeholder="Varış Şehri / Nokta"
                          className="rounded-xl border border-zinc-200 px-3 py-2 text-xs font-bold"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="number"
                          value={tr.distanceKm}
                          onChange={(e) =>
                            setStore((prev) => ({
                              ...prev,
                              transfers: prev.transfers.map((x) =>
                                x.id === tr.id
                                  ? { ...x, distanceKm: Number(e.target.value) }
                                  : x
                              ),
                            }))
                          }
                          placeholder="Mesafe (km)"
                          className="rounded-xl border border-zinc-200 px-3 py-2 text-xs"
                        />
                        <input
                          type="text"
                          value={tr.durationText}
                          onChange={(e) =>
                            setStore((prev) => ({
                              ...prev,
                              transfers: prev.transfers.map((x) =>
                                x.id === tr.id
                                  ? { ...x, durationText: e.target.value }
                                  : x
                              ),
                            }))
                          }
                          placeholder="Süre (Örn: 1 sa 45 dk)"
                          className="rounded-xl border border-zinc-200 px-3 py-2 text-xs"
                        />
                      </div>

                      <textarea
                        rows={2}
                        value={tr.notes}
                        onChange={(e) =>
                          setStore((prev) => ({
                            ...prev,
                            transfers: prev.transfers.map((x) =>
                              x.id === tr.id
                                ? { ...x, notes: e.target.value }
                                : x
                            ),
                          }))
                        }
                        className="w-full rounded-xl border border-zinc-200 p-2.5 text-xs"
                      />

                      <div className="flex items-center justify-between text-xs font-bold">
                        <label className="inline-flex items-center gap-1.5">
                          <input
                            type="checkbox"
                            checked={tr.isActive}
                            onChange={(e) =>
                              setStore((prev) => ({
                                ...prev,
                                transfers: prev.transfers.map((x) =>
                                  x.id === tr.id
                                    ? { ...x, isActive: e.target.checked }
                                    : x
                                ),
                              }))
                            }
                            className="accent-[#FF5F00]"
                          />
                          <span>Yayında</span>
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            setStore((prev) => ({
                              ...prev,
                              transfers: prev.transfers.filter(
                                (x) => x.id !== tr.id
                              ),
                            }))
                          }
                          className="text-red-600"
                        >
                          Sil
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 4: LOCATIONS */}
            {activeTab === "locations" && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white p-5">
                  <div>
                    <h2 className="text-lg font-extrabold text-[#111317]">
                      Takvim Kiralama &amp; Teslimat Noktaları
                    </h2>
                    <p className="text-xs text-zinc-500">
                      Müşterilerin ana sayfadaki takvimde seçebileceği noktalar.
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={addLocation}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-xs font-extrabold"
                    >
                      <Plus className="h-4 w-4 text-[#FF5F00]" />
                      <span>Nokta Ekle</span>
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        saveCollectionToServer(
                          "locations",
                          store.locations,
                          "Teslimat noktaları güncellendi."
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF5F00] px-5 py-2.5 text-xs font-extrabold text-white"
                    >
                      <Save className="h-4 w-4" />
                      <span>Kaydet</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {store.locations.map((loc) => (
                    <div
                      key={loc.id}
                      className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs"
                    >
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-xs font-bold text-zinc-600">
                            Tam Adı
                          </label>
                          <input
                            type="text"
                            value={loc.name}
                            onChange={(e) =>
                              setStore((prev) => ({
                                ...prev,
                                locations: prev.locations.map((l) =>
                                  l.id === loc.id
                                    ? { ...l, name: e.target.value }
                                    : l
                                ),
                              }))
                            }
                            className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm font-bold"
                          />
                        </div>
                        <div>
                          <label className="text-xs font-bold text-zinc-600">
                            Kısa Etiket
                          </label>
                          <input
                            type="text"
                            value={loc.shortName}
                            onChange={(e) =>
                              setStore((prev) => ({
                                ...prev,
                                locations: prev.locations.map((l) =>
                                  l.id === loc.id
                                    ? { ...l, shortName: e.target.value }
                                    : l
                                ),
                              }))
                            }
                            className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <select
                          value={loc.type}
                          onChange={(e) =>
                            setStore((prev) => ({
                              ...prev,
                              locations: prev.locations.map((l) =>
                                l.id === loc.id
                                  ? {
                                      ...l,
                                      type: e.target.value as PickupLocation["type"],
                                    }
                                  : l
                              ),
                            }))
                          }
                          className="rounded-xl border border-zinc-200 px-3 py-2 text-xs font-bold"
                        >
                          <option value="airport">Havalimanı</option>
                          <option value="city">Şehir Merkezi / Ofis</option>
                          <option value="hub">Otogar / Gar</option>
                        </select>
                        <input
                          type="text"
                          value={loc.workingHours}
                          onChange={(e) =>
                            setStore((prev) => ({
                              ...prev,
                              locations: prev.locations.map((l) =>
                                l.id === loc.id
                                  ? { ...l, workingHours: e.target.value }
                                  : l
                              ),
                            }))
                          }
                          className="rounded-xl border border-zinc-200 px-3 py-2 text-xs"
                        />
                      </div>
                      <input
                        type="text"
                        value={loc.address}
                        onChange={(e) =>
                          setStore((prev) => ({
                            ...prev,
                            locations: prev.locations.map((l) =>
                              l.id === loc.id
                                ? { ...l, address: e.target.value }
                                : l
                            ),
                          }))
                        }
                        className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs"
                      />
                      <input
                        type="text"
                        value={loc.deliveryNote}
                        onChange={(e) =>
                          setStore((prev) => ({
                            ...prev,
                            locations: prev.locations.map((l) =>
                              l.id === loc.id
                                ? { ...l, deliveryNote: e.target.value }
                                : l
                            ),
                          }))
                        }
                        className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs"
                      />
                      <div className="flex items-center justify-between pt-2">
                        <label className="inline-flex items-center gap-2 text-xs font-bold">
                          <input
                            type="checkbox"
                            checked={loc.isActive}
                            onChange={(e) =>
                              setStore((prev) => ({
                                ...prev,
                                locations: prev.locations.map((l) =>
                                  l.id === loc.id
                                    ? { ...l, isActive: e.target.checked }
                                    : l
                                ),
                              }))
                            }
                            className="accent-[#FF5F00]"
                          />
                          <span>Aktif</span>
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            setStore((prev) => ({
                              ...prev,
                              locations: prev.locations.filter(
                                (x) => x.id !== loc.id
                              ),
                            }))
                          }
                          className="text-xs font-bold text-red-600"
                        >
                          Sil
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 5: ANNOUNCEMENTS */}
            {activeTab === "announcements" && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white p-5">
                  <div>
                    <h2 className="text-lg font-extrabold text-[#111317]">
                      Açılış Sayfası Duyuruları
                    </h2>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={addAnnouncement}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-xs font-extrabold"
                    >
                      <Plus className="h-4 w-4 text-[#FF5F00]" />
                      <span>Duyuru Ekle</span>
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        saveCollectionToServer(
                          "announcements",
                          store.announcements,
                          "Duyurular güncellendi."
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF5F00] px-5 py-2.5 text-xs font-extrabold text-white"
                    >
                      <Save className="h-4 w-4" />
                      <span>Kaydet</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-4">
                  {store.announcements.map((ann) => (
                    <div
                      key={ann.id}
                      className="grid grid-cols-1 gap-3 rounded-2xl border border-zinc-200 bg-white p-5 md:grid-cols-12"
                    >
                      <div className="md:col-span-5">
                        <label className="text-xs font-bold text-zinc-600">
                          Duyuru Metni
                        </label>
                        <input
                          type="text"
                          value={ann.message}
                          onChange={(e) =>
                            setStore((prev) => ({
                              ...prev,
                              announcements: prev.announcements.map((a) =>
                                a.id === ann.id
                                  ? { ...a, message: e.target.value }
                                  : a
                              ),
                            }))
                          }
                          className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className="text-xs font-bold text-zinc-600">
                          Konum
                        </label>
                        <select
                          value={ann.placement}
                          onChange={(e) =>
                            setStore((prev) => ({
                              ...prev,
                              announcements: prev.announcements.map((a) =>
                                a.id === ann.id
                                  ? {
                                      ...a,
                                      placement: e.target
                                        .value as Announcement["placement"],
                                    }
                                  : a
                              ),
                            }))
                          }
                          className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs font-bold"
                        >
                          <option value="top-bar">En Üst Bant</option>
                          <option value="hero-banner">Hero Üstü Rozet</option>
                        </select>
                      </div>
                      <div className="md:col-span-2">
                        <label className="text-xs font-bold text-zinc-600">
                          Buton
                        </label>
                        <input
                          type="text"
                          value={ann.ctaLabel}
                          onChange={(e) =>
                            setStore((prev) => ({
                              ...prev,
                              announcements: prev.announcements.map((a) =>
                                a.id === ann.id
                                  ? { ...a, ctaLabel: e.target.value }
                                  : a
                              ),
                            }))
                          }
                          className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs"
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className="text-xs font-bold text-zinc-600">
                          Link
                        </label>
                        <input
                          type="text"
                          value={ann.ctaHref}
                          onChange={(e) =>
                            setStore((prev) => ({
                              ...prev,
                              announcements: prev.announcements.map((a) =>
                                a.id === ann.id
                                  ? { ...a, ctaHref: e.target.value }
                                  : a
                              ),
                            }))
                          }
                          className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs"
                        />
                      </div>
                      <div className="flex items-end justify-between gap-2 md:col-span-1">
                        <label className="inline-flex items-center gap-1 text-xs font-bold">
                          <input
                            type="checkbox"
                            checked={ann.isActive}
                            onChange={(e) =>
                              setStore((prev) => ({
                                ...prev,
                                announcements: prev.announcements.map((a) =>
                                  a.id === ann.id
                                    ? { ...a, isActive: e.target.checked }
                                    : a
                                ),
                              }))
                            }
                            className="accent-[#FF5F00]"
                          />
                          <span>Aktif</span>
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            setStore((prev) => ({
                              ...prev,
                              announcements: prev.announcements.filter(
                                (a) => a.id !== ann.id
                              ),
                            }))
                          }
                          className="text-xs font-bold text-red-600"
                        >
                          Sil
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 6: CAMPAIGNS */}
            {activeTab === "campaigns" && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white p-5">
                  <h2 className="text-lg font-extrabold text-[#111317]">
                    Kampanyalar Yönetimi
                  </h2>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={addCampaign}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-xs font-extrabold"
                    >
                      <Plus className="h-4 w-4 text-[#FF5F00]" />
                      <span>Kampanya Ekle</span>
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        saveCollectionToServer(
                          "campaigns",
                          store.campaigns,
                          "Kampanyalar kaydedildi."
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF5F00] px-5 py-2.5 text-xs font-extrabold text-white"
                    >
                      <Save className="h-4 w-4" />
                      <span>Kaydet</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  {store.campaigns.map((camp) => (
                    <div
                      key={camp.id}
                      className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs"
                    >
                      <input
                        type="text"
                        value={camp.title}
                        onChange={(e) =>
                          setStore((prev) => ({
                            ...prev,
                            campaigns: prev.campaigns.map((c) =>
                              c.id === camp.id
                                ? { ...c, title: e.target.value }
                                : c
                            ),
                          }))
                        }
                        placeholder="Kampanya Başlığı"
                        className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm font-bold"
                      />
                      <div className="grid grid-cols-2 gap-3">
                        <input
                          type="text"
                          value={camp.badgeText}
                          onChange={(e) =>
                            setStore((prev) => ({
                              ...prev,
                              campaigns: prev.campaigns.map((c) =>
                                c.id === camp.id
                                  ? { ...c, badgeText: e.target.value }
                                  : c
                              ),
                            }))
                          }
                          placeholder="Rozet"
                          className="rounded-xl border border-zinc-200 px-3 py-2 text-xs font-bold"
                        />
                        <input
                          type="text"
                          value={camp.validUntil}
                          onChange={(e) =>
                            setStore((prev) => ({
                              ...prev,
                              campaigns: prev.campaigns.map((c) =>
                                c.id === camp.id
                                  ? { ...c, validUntil: e.target.value }
                                  : c
                              ),
                            }))
                          }
                          placeholder="YYYY-AA-GG"
                          className="rounded-xl border border-zinc-200 px-3 py-2 text-xs"
                        />
                      </div>
                      <input
                        type="text"
                        value={camp.subtitle}
                        onChange={(e) =>
                          setStore((prev) => ({
                            ...prev,
                            campaigns: prev.campaigns.map((c) =>
                              c.id === camp.id
                                ? { ...c, subtitle: e.target.value }
                                : c
                            ),
                          }))
                        }
                        className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs"
                      />
                      <textarea
                        rows={3}
                        value={camp.description}
                        onChange={(e) =>
                          setStore((prev) => ({
                            ...prev,
                            campaigns: prev.campaigns.map((c) =>
                              c.id === camp.id
                                ? { ...c, description: e.target.value }
                                : c
                            ),
                          }))
                        }
                        className="w-full rounded-xl border border-zinc-200 p-3 text-xs"
                      />
                      <ImageUploadField
                        label="Kampanya Görseli"
                        value={camp.imageUrl}
                        preset="banner"
                        onChange={(url) =>
                          setStore((prev) => ({
                            ...prev,
                            campaigns: prev.campaigns.map((c) =>
                              c.id === camp.id ? { ...c, imageUrl: url } : c
                            ),
                          }))
                        }
                      />
                      <div className="flex items-center justify-between pt-2">
                        <label className="inline-flex items-center gap-2 text-xs font-bold">
                          <input
                            type="checkbox"
                            checked={camp.isActive}
                            onChange={(e) =>
                              setStore((prev) => ({
                                ...prev,
                                campaigns: prev.campaigns.map((c) =>
                                  c.id === camp.id
                                    ? { ...c, isActive: e.target.checked }
                                    : c
                                ),
                              }))
                            }
                            className="accent-[#FF5F00]"
                          />
                          <span>Yayında</span>
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            setStore((prev) => ({
                              ...prev,
                              campaigns: prev.campaigns.filter(
                                (c) => c.id !== camp.id
                              ),
                            }))
                          }
                          className="text-xs font-bold text-red-600"
                        >
                          Sil
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 7: BLOG & NEWS */}
            {activeTab === "posts" && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white p-5">
                  <div>
                    <h2 className="text-lg font-extrabold text-[#111317]">
                      Blog, Haberler &amp; Yayınlar
                    </h2>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={addPost}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-xs font-extrabold"
                    >
                      <Plus className="h-4 w-4 text-[#FF5F00]" />
                      <span>Yeni Haber / Yazı</span>
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        saveCollectionToServer(
                          "posts",
                          store.posts,
                          "Blog ve haberler kaydedildi."
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF5F00] px-5 py-2.5 text-xs font-extrabold text-white"
                    >
                      <Save className="h-4 w-4" />
                      <span>Kaydet</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-4">
                  {store.posts.map((post) => (
                    <div
                      key={post.id}
                      className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs"
                    >
                      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                        <div className="md:col-span-2">
                          <label className="text-xs font-bold text-zinc-600">
                            Yazı Başlığı
                          </label>
                          <input
                            type="text"
                            value={post.title}
                            onChange={(e) =>
                              setStore((prev) => ({
                                ...prev,
                                posts: prev.posts.map((p) =>
                                  p.id === post.id
                                    ? {
                                        ...p,
                                        title: e.target.value,
                                        slug: slugifyTr(e.target.value) || p.slug,
                                      }
                                    : p
                                ),
                              }))
                            }
                            className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm font-bold"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="text-xs font-bold text-zinc-600">
                              Kategori
                            </label>
                            <select
                              value={post.category}
                              onChange={(e) =>
                                setStore((prev) => ({
                                  ...prev,
                                  posts: prev.posts.map((p) =>
                                    p.id === post.id
                                      ? {
                                          ...p,
                                          category: e.target
                                            .value as BlogPost["category"],
                                        }
                                      : p
                                  ),
                                }))
                              }
                              className="mt-1 w-full rounded-xl border border-zinc-200 px-2.5 py-2 text-xs"
                            >
                              <option value="Haberler">Haberler</option>
                              <option value="Gaziantep Rehberi">
                                Gaziantep Rehberi
                              </option>
                              <option value="Araç Kiralama İpuçları">
                                Araç Kiralama İpuçları
                              </option>
                              <option value="Duyuru">Duyuru</option>
                            </select>
                          </div>
                          <div>
                            <label className="text-xs font-bold text-zinc-600">
                              Tarih
                            </label>
                            <input
                              type="date"
                              value={post.publishedAt}
                              onChange={(e) =>
                                setStore((prev) => ({
                                  ...prev,
                                  posts: prev.posts.map((p) =>
                                    p.id === post.id
                                      ? { ...p, publishedAt: e.target.value }
                                      : p
                                  ),
                                }))
                              }
                              className="mt-1 w-full rounded-xl border border-zinc-200 px-2 py-2 text-xs"
                            />
                          </div>
                        </div>
                      </div>

                      <input
                        type="text"
                        value={post.excerpt}
                        onChange={(e) =>
                          setStore((prev) => ({
                            ...prev,
                            posts: prev.posts.map((p) =>
                              p.id === post.id
                                ? { ...p, excerpt: e.target.value }
                                : p
                            ),
                          }))
                        }
                        placeholder="Kısa özet"
                        className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs"
                      />

                      <textarea
                        rows={5}
                        value={post.content}
                        onChange={(e) =>
                          setStore((prev) => ({
                            ...prev,
                            posts: prev.posts.map((p) =>
                              p.id === post.id
                                ? { ...p, content: e.target.value }
                                : p
                            ),
                          }))
                        }
                        className="w-full rounded-xl border border-zinc-200 p-3 text-xs leading-relaxed"
                      />

                      <ImageUploadField
                        label="Kapak Fotoğrafı"
                        value={post.coverImage}
                        preset="banner"
                        onChange={(url) =>
                          setStore((prev) => ({
                            ...prev,
                            posts: prev.posts.map((p) =>
                              p.id === post.id ? { ...p, coverImage: url } : p
                            ),
                          }))
                        }
                      />

                      <div className="flex items-center justify-between border-t border-zinc-100 pt-3">
                        <label className="inline-flex items-center gap-2 text-xs font-bold">
                          <input
                            type="checkbox"
                            checked={post.isPublished}
                            onChange={(e) =>
                              setStore((prev) => ({
                                ...prev,
                                posts: prev.posts.map((p) =>
                                  p.id === post.id
                                    ? { ...p, isPublished: e.target.checked }
                                    : p
                                ),
                              }))
                            }
                            className="accent-[#FF5F00]"
                          />
                          <span>Yayında</span>
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            setStore((prev) => ({
                              ...prev,
                              posts: prev.posts.filter((p) => p.id !== post.id),
                            }))
                          }
                          className="text-xs font-bold text-red-600"
                        >
                          Sil
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 8: REVIEWS */}
            {activeTab === "reviews" && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white p-5">
                  <div>
                    <h2 className="text-lg font-extrabold text-[#111317]">
                      Google Maps Müşteri Yorumları
                    </h2>
                    <p className="text-xs text-zinc-500">
                      Google Places API ile çekebilir veya manuel ekleyebilirsiniz.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={syncingReviews}
                      onClick={handleSyncGoogleReviews}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#111317] px-4 py-2.5 text-xs font-extrabold text-white"
                    >
                      <RefreshCw
                        className={`h-4 w-4 ${syncingReviews ? "animate-spin" : ""}`}
                      />
                      <span>Google Maps&apos;ten Çek</span>
                    </button>
                    <button
                      type="button"
                      onClick={addReview}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-xs font-extrabold"
                    >
                      <Plus className="h-4 w-4 text-[#FF5F00]" />
                      <span>Manuel Yorum Ekle</span>
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        saveCollectionToServer(
                          "reviews",
                          store.reviews,
                          "Yorumlar kaydedildi."
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF5F00] px-5 py-2.5 text-xs font-extrabold text-white"
                    >
                      <Save className="h-4 w-4" />
                      <span>Kaydet</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {store.reviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs"
                    >
                      <div className="grid grid-cols-3 gap-2">
                        <input
                          type="text"
                          value={rev.authorName}
                          onChange={(e) =>
                            setStore((prev) => ({
                              ...prev,
                              reviews: prev.reviews.map((r) =>
                                r.id === rev.id
                                  ? { ...r, authorName: e.target.value }
                                  : r
                              ),
                            }))
                          }
                          className="col-span-2 rounded-xl border border-zinc-200 px-3 py-2 text-sm font-bold"
                        />
                        <select
                          value={rev.rating}
                          onChange={(e) =>
                            setStore((prev) => ({
                              ...prev,
                              reviews: prev.reviews.map((r) =>
                                r.id === rev.id
                                  ? { ...r, rating: Number(e.target.value) }
                                  : r
                              ),
                            }))
                          }
                          className="rounded-xl border border-zinc-200 px-2 py-2 text-xs font-bold"
                        >
                          <option value={5}>5 Yıldız</option>
                          <option value={4}>4 Yıldız</option>
                          <option value={3}>3 Yıldız</option>
                        </select>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={rev.locationTag}
                          onChange={(e) =>
                            setStore((prev) => ({
                              ...prev,
                              reviews: prev.reviews.map((r) =>
                                r.id === rev.id
                                  ? { ...r, locationTag: e.target.value }
                                  : r
                              ),
                            }))
                          }
                          className="rounded-xl border border-zinc-200 px-3 py-2 text-xs"
                        />
                        <input
                          type="text"
                          value={rev.relativeTime}
                          onChange={(e) =>
                            setStore((prev) => ({
                              ...prev,
                              reviews: prev.reviews.map((r) =>
                                r.id === rev.id
                                  ? { ...r, relativeTime: e.target.value }
                                  : r
                              ),
                            }))
                          }
                          className="rounded-xl border border-zinc-200 px-3 py-2 text-xs"
                        />
                      </div>
                      <textarea
                        rows={3}
                        value={rev.comment}
                        onChange={(e) =>
                          setStore((prev) => ({
                            ...prev,
                            reviews: prev.reviews.map((r) =>
                              r.id === rev.id
                                ? { ...r, comment: e.target.value }
                                : r
                            ),
                          }))
                        }
                        className="w-full rounded-xl border border-zinc-200 p-3 text-xs"
                      />
                      <div className="flex items-center justify-between text-xs font-bold">
                        <label className="inline-flex items-center gap-1.5">
                          <input
                            type="checkbox"
                            checked={rev.isFeatured}
                            onChange={(e) =>
                              setStore((prev) => ({
                                ...prev,
                                reviews: prev.reviews.map((r) =>
                                  r.id === rev.id
                                    ? { ...r, isFeatured: e.target.checked }
                                    : r
                                ),
                              }))
                            }
                            className="accent-[#FF5F00]"
                          />
                          <span>Ana Sayfada Göster</span>
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            setStore((prev) => ({
                              ...prev,
                              reviews: prev.reviews.filter(
                                (r) => r.id !== rev.id
                              ),
                            }))
                          }
                          className="text-red-600"
                        >
                          Sil
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 9: SETTINGS */}
            {activeTab === "settings" && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white p-5">
                  <div>
                    <h2 className="text-lg font-extrabold text-[#111317]">
                      Genel Site, İletişim &amp; API Ayarları
                    </h2>
                  </div>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() =>
                      saveCollectionToServer(
                        "settings",
                        {
                          ...store.settings,
                          updatedAt: new Date().toISOString(),
                        },
                        "Site ayarları kaydedildi."
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF5F00] px-5 py-2.5 text-xs font-extrabold text-white"
                  >
                    <Save className="h-4 w-4" />
                    <span>Ayarları Kaydet</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                  <div className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs">
                    <h3 className="text-base font-extrabold text-[#111317]">
                      Kurumsal &amp; İletişim
                    </h3>
                    {(
                      [
                        ["companyName", "Firma Adı"],
                        ["legalEntityName", "Resmi Ticari Unvan (Yasal Metinler)"],
                        ["taxOfficeAndNo", "Vergi Dairesi / No"],
                        ["mersisOrTradeNo", "Ticaret Sicil / MERSİS"],
                        ["phoneDisplay", "Görünen Telefon"],
                        ["phoneRaw", "Telefon (Rakamlar)"],
                        ["whatsappNumber", "WhatsApp Numarası"],
                        ["email", "E-posta"],
                        ["workingHours", "Çalışma Saatleri"],
                        ["address", "Açık Adres"],
                        ["googleMapsUrl", "Google Maps Profil Linki"],
                      ] as Array<[keyof SiteSettings, string]>
                    ).map(([field, label]) => (
                      <div key={field}>
                        <label className="block text-xs font-bold text-zinc-600">
                          {label}
                        </label>
                        <input
                          type="text"
                          value={String(store.settings[field] ?? "")}
                          onChange={(e) =>
                            setStore((prev) => ({
                              ...prev,
                              settings: {
                                ...prev.settings,
                                [field]: e.target.value,
                              },
                            }))
                          }
                          className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs">
                    <h3 className="text-base font-extrabold text-[#111317]">
                      Hero &amp; Yapay Zeka / Google API
                    </h3>
                    <div>
                      <label className="block text-xs font-bold text-zinc-600">
                        Ana Sayfa Başlık (H1)
                      </label>
                      <input
                        type="text"
                        value={store.settings.heroTitle}
                        onChange={(e) =>
                          setStore((prev) => ({
                            ...prev,
                            settings: {
                              ...prev.settings,
                              heroTitle: e.target.value,
                            },
                          }))
                        }
                        className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-zinc-600">
                        Ana Sayfa Alt Açıklama
                      </label>
                      <textarea
                        rows={3}
                        value={store.settings.heroSubtitle}
                        onChange={(e) =>
                          setStore((prev) => ({
                            ...prev,
                            settings: {
                              ...prev.settings,
                              heroSubtitle: e.target.value,
                            },
                          }))
                        }
                        className="mt-1 w-full rounded-xl border border-zinc-200 p-3 text-xs"
                      />
                    </div>
                    <ImageUploadField
                      label="Hero Arka Plan Görseli"
                      value={store.settings.heroImage}
                      preset="banner"
                      onChange={(url) =>
                        setStore((prev) => ({
                          ...prev,
                          settings: { ...prev.settings, heroImage: url },
                        }))
                      }
                    />

                    <div className="border-t border-zinc-100 pt-4">
                      <label className="block text-xs font-bold text-zinc-700">
                        Ön Ödemesiz Rezervasyon Başlığı (Araç Detay Kutusu)
                      </label>
                      <input
                        type="text"
                        value={store.settings.noPrepaymentTitle}
                        onChange={(e) =>
                          setStore((prev) => ({
                            ...prev,
                            settings: {
                              ...prev.settings,
                              noPrepaymentTitle: e.target.value,
                            },
                          }))
                        }
                        className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs font-bold"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-zinc-700">
                        Ön Ödemesiz Rezervasyon Açıklaması (Araç Detay Kutusu)
                      </label>
                      <textarea
                        rows={3}
                        value={store.settings.noPrepaymentText}
                        onChange={(e) =>
                          setStore((prev) => ({
                            ...prev,
                            settings: {
                              ...prev.settings,
                              noPrepaymentText: e.target.value,
                            },
                          }))
                        }
                        className="mt-1 w-full rounded-xl border border-zinc-200 p-2.5 text-xs"
                      />
                    </div>

                    <div className="border-t border-zinc-100 pt-4">
                      <label className="block text-xs font-bold text-zinc-700">
                        Google Analytics 4 Ölçüm Kimliği (GA4)
                      </label>
                      <input
                        type="text"
                        value={store.settings.ga4MeasurementId}
                        onChange={(e) =>
                          setStore((prev) => ({
                            ...prev,
                            settings: {
                              ...prev.settings,
                              ga4MeasurementId: e.target.value,
                            },
                          }))
                        }
                        placeholder="G-XXXXXXXXXX"
                        className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-zinc-700">
                        Google Search Console Doğrulama Kodu
                      </label>
                      <input
                        type="text"
                        value={store.settings.googleSiteVerification}
                        onChange={(e) =>
                          setStore((prev) => ({
                            ...prev,
                            settings: {
                              ...prev.settings,
                              googleSiteVerification: e.target.value,
                            },
                          }))
                        }
                        placeholder="google-site-verification content kodu"
                        className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs"
                      />
                    </div>

                    <div className="border-t border-zinc-100 pt-4">
                      <label className="block text-xs font-bold text-zinc-700">
                        Gemini API Key (Google AI Studio)
                      </label>
                      <input
                        type="password"
                        value={store.settings.geminiApiKey}
                        onChange={(e) =>
                          setStore((prev) => ({
                            ...prev,
                            settings: {
                              ...prev.settings,
                              geminiApiKey: e.target.value,
                            },
                          }))
                        }
                        placeholder="AIza..."
                        className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-zinc-700">
                        Google Places API Key
                      </label>
                      <input
                        type="password"
                        value={store.settings.googlePlacesApiKey}
                        onChange={(e) =>
                          setStore((prev) => ({
                            ...prev,
                            settings: {
                              ...prev.settings,
                              googlePlacesApiKey: e.target.value,
                            },
                          }))
                        }
                        placeholder="AIza..."
                        className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-zinc-700">
                        Google Place ID
                      </label>
                      <input
                        type="text"
                        value={store.settings.googlePlaceId}
                        onChange={(e) =>
                          setStore((prev) => ({
                            ...prev,
                            settings: {
                              ...prev.settings,
                              googlePlaceId: e.target.value,
                            },
                          }))
                        }
                        placeholder="ChIJ..."
                        className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </main>
        </div>
      </div>

      <GeminiAssistantDrawer isOpen={aiOpen} onClose={() => setAiOpen(false)} />
    </div>
  );
}

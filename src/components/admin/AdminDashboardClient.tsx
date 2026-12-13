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
} from "lucide-react";
import type {
  Announcement,
  BlogPost,
  Campaign,
  CollectionKey,
  PickupLocation,
  Review,
  SiteSettings,
  SiteStore,
  Vehicle,
} from "@/lib/types";
import { slugifyTr } from "@/lib/pricing";
import { ImageUploadField } from "@/components/admin/ImageUploadField";
import { GeminiAssistantDrawer } from "@/components/admin/GeminiAssistantDrawer";

interface AdminDashboardClientProps {
  initialStore: SiteStore;
  storageMeta: {
    storageMode: "postgres" | "local-json";
    blobActive: boolean;
  };
}

type TabId =
  | "vehicles"
  | "locations"
  | "announcements"
  | "campaigns"
  | "posts"
  | "reviews"
  | "settings";

const TABS: Array<{ id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: "vehicles", label: "Araçlar & Fiyatlar", icon: Car },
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
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Kaydedilemedi.");
      notify("ok", successMessage);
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
      notify(
        "ok",
        `Google Maps'ten ${data.syncedCount ?? 0} güncel yorum çekildi.`
      );
      router.refresh();
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Yorum çekilemedi.");
    } finally {
      setSyncingReviews(false);
    }
  }

  // --- Vehicles Helpers ---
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
      imageUrl: "/images/fleet-sedan.svg",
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

  function deleteVehicle(id: string) {
    setStore((prev) => ({
      ...prev,
      vehicles: prev.vehicles.filter((v) => v.id !== id),
    }));
  }

  // --- Locations Helpers ---
  function addLocation() {
    const loc: PickupLocation = {
      id: `loc-${Date.now()}`,
      name: "Yeni Teslimat Noktası",
      shortName: "Yeni Nokta",
      type: "city",
      address: "Gaziantep",
      workingHours: "09:00 – 20:00",
      deliveryNote: "Randevulu araç teslimatı.",
      isActive: true,
      sortOrder: store.locations.length + 1,
    };
    setStore((prev) => ({ ...prev, locations: [...prev.locations, loc] }));
  }

  function updateLocation(id: string, patch: Partial<PickupLocation>) {
    setStore((prev) => ({
      ...prev,
      locations: prev.locations.map((l) => (l.id === id ? { ...l, ...patch } : l)),
    }));
  }

  // --- Announcements Helpers ---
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

  // --- Campaigns Helpers ---
  function addCampaign() {
    const camp: Campaign = {
      id: `camp-${Date.now()}`,
      slug: `kampanya-${Date.now()}`,
      title: "Yeni Kiralama Kampanyası",
      subtitle: "Kısa alt başlık",
      badgeText: "Fırsat",
      description: "Kampanya detayları...",
      imageUrl: "/images/campaign-airport.svg",
      validUntil: "2027-12-31",
      isActive: true,
      sortOrder: store.campaigns.length + 1,
    };
    setStore((prev) => ({ ...prev, campaigns: [camp, ...prev.campaigns] }));
  }

  // --- Blog Posts Helpers ---
  function addPost() {
    const post: BlogPost = {
      id: `post-${Date.now()}`,
      slug: `yeni-yazi-${Date.now()}`,
      title: "Yeni Haber / Blog Başlığı",
      excerpt: "Yazının kısa özeti (Google arama sonuçlarında görünür).",
      content: "Yazının ana gövdesi...",
      category: "Haberler",
      coverImage: "/images/hero-car.svg",
      seoTitle: "",
      seoDescription: "",
      publishedAt: new Date().toISOString().slice(0, 10),
      isPublished: true,
      author: "Öztürk Rent A Car",
    };
    setStore((prev) => ({ ...prev, posts: [post, ...prev.posts] }));
  }

  // --- Reviews Helpers ---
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

  return (
    <div className="min-h-screen bg-[#F6F7F9]">
      {/* Admin Top Header */}
      <header className="sticky top-0 z-30 border-b border-zinc-200 bg-[#111317] text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#FF5F00] text-sm font-extrabold">
              ÖZ
            </span>
            <div>
              <h1 className="text-sm font-extrabold sm:text-base">
                Öztürk Rent A Car — Yönetim Paneli
              </h1>
              <p className="text-[11px] text-zinc-400">
                Veri:{" "}
                {storageMeta.storageMode === "postgres"
                  ? "PostgreSQL (Bulut)"
                  : "Yerel JSON"}{" "}
                · Medya:{" "}
                {storageMeta.blobActive ? "Vercel Blob" : "/public/uploads"}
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

        {/* Navigation Tabs */}
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="no-scrollbar flex gap-1 overflow-x-auto pb-2">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                    active
                      ? "bg-white text-[#111317]"
                      : "text-zinc-400 hover:bg-zinc-800 hover:text-white"
                  }`}
                >
                  <Icon className="h-4 w-4 text-[#FF5F00]" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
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

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        {/* TAB 1: VEHICLES */}
        {activeTab === "vehicles" && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-extrabold text-[#111317]">
                  Araç Filosu &amp; Fiyat Yönetimi ({store.vehicles.length})
                </h2>
                <p className="text-xs text-zinc-500">
                  Günlük/haftalık/aylık fiyatları güncelleyin, kendi çektiğiniz
                  araç fotoğraflarını yükleyin.
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={addVehicle}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-xs font-extrabold text-[#111317] hover:border-[#FF5F00]"
                >
                  <Plus className="h-4 w-4 text-[#FF5F00]" />
                  <span>Yeni Araç Ekle</span>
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
                  <span>{saving ? "Kaydediliyor..." : "Değişiklikleri Kaydet"}</span>
                </button>
              </div>
            </div>

            <div className="space-y-4">
              {store.vehicles.map((veh) => (
                <div
                  key={veh.id}
                  className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm"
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
                          className="mt-1 w-full rounded-xl border border-zinc-200 px-2.5 py-2 text-sm font-extrabold text-[#FF5F00]"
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
                          className="mt-1 w-full rounded-xl border border-zinc-200 px-2.5 py-2 text-sm font-bold"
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
                          className="mt-1 w-full rounded-xl border border-zinc-200 px-2.5 py-2 text-sm font-bold"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                    <ImageUploadField
                      label="Araç Fotoğrafı (Manuel Yükle veya URL)"
                      value={veh.imageUrl}
                      onChange={(url) => updateVehicle(veh.id, { imageUrl: url })}
                    />
                    <div>
                      <label className="block text-xs font-bold text-zinc-700">
                        SEO Araç Açıklaması
                      </label>
                      <textarea
                        rows={3}
                        value={veh.description}
                        onChange={(e) =>
                          updateVehicle(veh.id, { description: e.target.value })
                        }
                        className="mt-1 w-full rounded-xl border border-zinc-200 p-2.5 text-xs"
                      />
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-3">
                    <div className="flex flex-wrap items-center gap-4 text-xs font-bold">
                      <label className="inline-flex cursor-pointer items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={veh.isAvailable}
                          onChange={(e) =>
                            updateVehicle(veh.id, { isAvailable: e.target.checked })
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
                            updateVehicle(veh.id, { isFeatured: e.target.checked })
                          }
                          className="accent-[#FF5F00]"
                        />
                        <span>Ana Sayfada Öne Çıkar</span>
                      </label>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteVehicle(veh.id)}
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

        {/* TAB 2: LOCATIONS */}
        {activeTab === "locations" && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-extrabold text-[#111317]">
                  Takvim Kiralama &amp; Teslimat Noktaları
                </h2>
                <p className="text-xs text-zinc-500">
                  Müşterilerin ana sayfadaki takvimde seçebileceği alış/iade
                  noktalarını yönetin.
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
                  className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm"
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
                          updateLocation(loc.id, { name: e.target.value })
                        }
                        className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm font-bold"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-zinc-600">
                        Kısa Etiket (Takvimde görünür)
                      </label>
                      <input
                        type="text"
                        value={loc.shortName}
                        onChange={(e) =>
                          updateLocation(loc.id, { shortName: e.target.value })
                        }
                        className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-bold text-zinc-600">
                        Tür
                      </label>
                      <select
                        value={loc.type}
                        onChange={(e) =>
                          updateLocation(loc.id, {
                            type: e.target.value as PickupLocation["type"],
                          })
                        }
                        className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
                      >
                        <option value="airport">Havalimanı</option>
                        <option value="city">Şehir Merkezi / Ofis</option>
                        <option value="hub">Otogar / Gar</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-bold text-zinc-600">
                        Çalışma Saatleri
                      </label>
                      <input
                        type="text"
                        value={loc.workingHours}
                        onChange={(e) =>
                          updateLocation(loc.id, { workingHours: e.target.value })
                        }
                        className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-zinc-600">
                      Adres &amp; Teslimat Notu
                    </label>
                    <input
                      type="text"
                      value={loc.address}
                      onChange={(e) =>
                        updateLocation(loc.id, { address: e.target.value })
                      }
                      className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs"
                    />
                    <input
                      type="text"
                      value={loc.deliveryNote}
                      onChange={(e) =>
                        updateLocation(loc.id, { deliveryNote: e.target.value })
                      }
                      className="mt-2 w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs"
                    />
                  </div>
                  <div className="flex items-center justify-between pt-2">
                    <label className="inline-flex items-center gap-2 text-xs font-bold">
                      <input
                        type="checkbox"
                        checked={loc.isActive}
                        onChange={(e) =>
                          updateLocation(loc.id, { isActive: e.target.checked })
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
                          locations: prev.locations.filter((x) => x.id !== loc.id),
                        }))
                      }
                      className="text-xs font-bold text-red-600 hover:underline"
                    >
                      Sil
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: ANNOUNCEMENTS */}
        {activeTab === "announcements" && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-extrabold text-[#111317]">
                  Açılış Sayfası Duyuruları
                </h2>
                <p className="text-xs text-zinc-500">
                  Üst duyuru bandı (top-bar) ve hero duyuru rozetini yönetin.
                </p>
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
                            a.id === ann.id ? { ...a, message: e.target.value } : a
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
                                  placement: e.target.value as Announcement["placement"],
                                }
                              : a
                          ),
                        }))
                      }
                      className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
                    >
                      <option value="top-bar">En Üst Bant</option>
                      <option value="hero-banner">Hero Üstü Rozet</option>
                    </select>
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-xs font-bold text-zinc-600">
                      Buton Yazısı
                    </label>
                    <input
                      type="text"
                      value={ann.ctaLabel}
                      onChange={(e) =>
                        setStore((prev) => ({
                          ...prev,
                          announcements: prev.announcements.map((a) =>
                            a.id === ann.id ? { ...a, ctaLabel: e.target.value } : a
                          ),
                        }))
                      }
                      className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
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
                            a.id === ann.id ? { ...a, ctaHref: e.target.value } : a
                          ),
                        }))
                      }
                      className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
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

        {/* TAB 4: CAMPAIGNS */}
        {activeTab === "campaigns" && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-extrabold text-[#111317]">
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
                  className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm"
                >
                  <input
                    type="text"
                    value={camp.title}
                    onChange={(e) =>
                      setStore((prev) => ({
                        ...prev,
                        campaigns: prev.campaigns.map((c) =>
                          c.id === camp.id ? { ...c, title: e.target.value } : c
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
                      placeholder="Rozet (Örn: %20 İndirim)"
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
                          c.id === camp.id ? { ...c, subtitle: e.target.value } : c
                        ),
                      }))
                    }
                    placeholder="Alt başlık"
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
                          campaigns: prev.campaigns.filter((c) => c.id !== camp.id),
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

        {/* TAB 5: BLOG & NEWS */}
        {activeTab === "posts" && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-extrabold text-[#111317]">
                  Blog, Haberler &amp; Yayınlar
                </h2>
                <p className="text-xs text-zinc-500">
                  Gemini AI Asistan ile SEO yazısı oluşturup buraya ekleyebilirsiniz.
                </p>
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
                  className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm"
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
                                      category: e.target.value as BlogPost["category"],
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
                          p.id === post.id ? { ...p, excerpt: e.target.value } : p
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
                          p.id === post.id ? { ...p, content: e.target.value } : p
                        ),
                      }))
                    }
                    placeholder="Yazı içeriği..."
                    className="w-full rounded-xl border border-zinc-200 p-3 text-xs leading-relaxed"
                  />

                  <ImageUploadField
                    label="Kapak Fotoğrafı"
                    value={post.coverImage}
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

        {/* TAB 6: GOOGLE REVIEWS */}
        {activeTab === "reviews" && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-extrabold text-[#111317]">
                  Google Maps Müşteri Yorumları
                </h2>
                <p className="text-xs text-zinc-500">
                  Google Places API anahtarınız giriliyse tek tıkla otomatik
                  çekin veya gerçek müşteri yorumlarını manuel ekleyin/sabitleyin.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={syncingReviews}
                  onClick={handleSyncGoogleReviews}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#111317] px-4 py-2.5 text-xs font-extrabold text-white hover:bg-zinc-800 disabled:opacity-50"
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
                  className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm"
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
                      placeholder="Müşteri Adı"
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
                      placeholder="Şube / Konum Etiketi"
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
                      placeholder="Örn: 2 hafta önce"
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
                          r.id === rev.id ? { ...r, comment: e.target.value } : r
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
                          reviews: prev.reviews.filter((r) => r.id !== rev.id),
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

        {/* TAB 7: SETTINGS & API KEYS */}
        {activeTab === "settings" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-extrabold text-[#111317]">
                  Genel Site, İletişim &amp; API Ayarları
                </h2>
                <p className="text-xs text-zinc-500">
                  WhatsApp numarası, açılış metinleri, Google Places ve Gemini
                  API anahtarları.
                </p>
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
              <div className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
                <h3 className="text-base font-extrabold text-[#111317]">
                  Kurumsal &amp; İletişim Bilgileri
                </h3>
                {(
                  [
                    ["companyName", "Firma Adı"],
                    ["phoneDisplay", "Görünen Telefon"],
                    ["phoneRaw", "Telefon (Rakamlar: 905498262727)"],
                    ["whatsappNumber", "WhatsApp Numarası (90549...)"],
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
                          settings: { ...prev.settings, [field]: e.target.value },
                        }))
                      }
                      className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
                    />
                  </div>
                ))}
              </div>

              <div className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
                <h3 className="text-base font-extrabold text-[#111317]">
                  Ana Sayfa Hero &amp; Yapay Zeka / Google API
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
                        settings: { ...prev.settings, heroTitle: e.target.value },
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
                  onChange={(url) =>
                    setStore((prev) => ({
                      ...prev,
                      settings: { ...prev.settings, heroImage: url },
                    }))
                  }
                />

                <div className="border-t border-zinc-100 pt-4">
                  <label className="block text-xs font-bold text-zinc-700">
                    Gemini API Key (Google AI Studio — Panel AI Asistanı İçin)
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
                  <p className="mt-1 text-[11px] text-zinc-400">
                    Not: Google One/Gemini web üyeliği doğrudan API tokenı vermez;
                    aistudio.google.com üzerinden ücretsiz/ücretli Gemini API
                    anahtarı alıp buraya ekleyebilirsiniz.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-700">
                    Google Places API Key (Otomatik Yorum Çekme İçin)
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
                    Google Place ID (Öztürk Rent A Car Harita Kimliği)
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

      <GeminiAssistantDrawer isOpen={aiOpen} onClose={() => setAiOpen(false)} />
    </div>
  );
}

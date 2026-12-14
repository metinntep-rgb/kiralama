"use client";

import { Plus, Save, Trash2 } from "lucide-react";
import type { Vehicle } from "@/lib/types";
import { slugifyTr } from "@/lib/pricing";
import { ImageUploadField } from "@/components/admin/ImageUploadField";

interface VehiclesTabProps {
  vehicles: Vehicle[];
  saving: boolean;
  onChange: (next: Vehicle[]) => void;
  onSave: () => void;
}

export function VehiclesTab({
  vehicles,
  saving,
  onChange,
  onSave,
}: VehiclesTabProps) {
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
      minAge: 23,
      minLicenseYears: 2,
      deposit: 3000,
      dailyPrice: 1500,
      weeklyDailyPrice: 1380,
      monthlyDailyPrice: 1250,
      imageUrl: "/images/fleet/egea-sedan.jpg",
      features: ["Klima", "7/24 Yol Yardım", "Apple CarPlay"],
      description: "Gaziantep araç kiralama filomuza yeni eklenen bakımlı araç.",
      isFeatured: true,
      isAvailable: true,
      sortOrder: vehicles.length + 1,
      updatedAt: new Date().toISOString(),
    };
    onChange([newVeh, ...vehicles]);
  }

  function updateVehicle(id: string, patch: Partial<Vehicle>) {
    onChange(
      vehicles.map((v) =>
        v.id === id
          ? {
              ...v,
              ...patch,
              slug: patch.name ? slugifyTr(patch.name) : v.slug,
              updatedAt: new Date().toISOString(),
            }
          : v
      )
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white p-5">
        <div>
          <h2 className="text-lg font-extrabold text-[#111317]">
            Araç Filosu &amp; Fotoğraf Stüdyosu
          </h2>
          <p className="text-xs text-zinc-500">
            Yüklediğiniz her araç fotoğrafı otomatik olarak 16:10 stüdyo oranına
            dönüştürülür; dilerseniz stüdyoda kırpıp parlaklık ayarlayabilirsiniz.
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
            onClick={onSave}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF5F00] px-5 py-2.5 text-xs font-extrabold text-white hover:bg-[#E55300] disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? "Kaydediliyor..." : "Kaydet"}</span>
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {vehicles.map((veh) => (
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
                  onChange={(e) => updateVehicle(veh.id, { name: e.target.value })}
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
                      updateVehicle(veh.id, { dailyPrice: Number(e.target.value) })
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
                        updateVehicle(veh.id, { year: Number(e.target.value) })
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
                        updateVehicle(veh.id, { deposit: Number(e.target.value) })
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
                        updateVehicle(veh.id, { minAge: Number(e.target.value) })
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
                        updateVehicle(veh.id, { kmLimitText: e.target.value })
                      }
                      placeholder="Günlük 200 km · Haftalık 1.400 km · Aylık 4.000 km"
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
                        updateVehicle(veh.id, { insuranceInfo: e.target.value })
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
                        updateVehicle(veh.id, { fuelPolicy: e.target.value })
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
                        updateVehicle(veh.id, { seoDescription: e.target.value })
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
                          gallery: [...(veh.gallery ?? []), veh.imageUrl],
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
                onClick={() => onChange(vehicles.filter((v) => v.id !== veh.id))}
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
  );
}

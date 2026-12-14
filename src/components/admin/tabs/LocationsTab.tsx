"use client";

import { Plus, Save } from "lucide-react";
import type { PickupLocation } from "@/lib/types";

interface LocationsTabProps {
  locations: PickupLocation[];
  saving: boolean;
  onChange: (next: PickupLocation[]) => void;
  onSave: () => void;
}

export function LocationsTab({
  locations,
  saving,
  onChange,
  onSave,
}: LocationsTabProps) {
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
      sortOrder: locations.length + 1,
    };
    onChange([...locations, loc]);
  }

  function patchLocation(id: string, partial: Partial<PickupLocation>) {
    onChange(locations.map((l) => (l.id === id ? { ...l, ...partial } : l)));
  }

  return (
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
            onClick={onSave}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF5F00] px-5 py-2.5 text-xs font-extrabold text-white"
          >
            <Save className="h-4 w-4" />
            <span>Kaydet</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {locations.map((loc) => (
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
                  onChange={(e) => patchLocation(loc.id, { name: e.target.value })}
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
                    patchLocation(loc.id, { shortName: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <select
                value={loc.type}
                onChange={(e) =>
                  patchLocation(loc.id, {
                    type: e.target.value as PickupLocation["type"],
                  })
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
                  patchLocation(loc.id, { workingHours: e.target.value })
                }
                className="rounded-xl border border-zinc-200 px-3 py-2 text-xs"
              />
            </div>
            <input
              type="text"
              value={loc.address}
              onChange={(e) => patchLocation(loc.id, { address: e.target.value })}
              className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs"
            />
            <input
              type="text"
              value={loc.deliveryNote}
              onChange={(e) =>
                patchLocation(loc.id, { deliveryNote: e.target.value })
              }
              className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs"
            />
            <div className="flex items-center justify-between pt-2">
              <label className="inline-flex items-center gap-2 text-xs font-bold">
                <input
                  type="checkbox"
                  checked={loc.isActive}
                  onChange={(e) =>
                    patchLocation(loc.id, { isActive: e.target.checked })
                  }
                  className="accent-[#FF5F00]"
                />
                <span>Aktif</span>
              </label>
              <button
                type="button"
                onClick={() =>
                  onChange(locations.filter((x) => x.id !== loc.id))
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
  );
}

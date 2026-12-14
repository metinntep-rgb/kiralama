"use client";

import { Plus, Save } from "lucide-react";
import type { TransferRoute } from "@/lib/types";

interface TransfersTabProps {
  transfers: TransferRoute[];
  saving: boolean;
  onChange: (next: TransferRoute[]) => void;
  onSave: () => void;
}

export function TransfersTab({
  transfers,
  saving,
  onChange,
  onSave,
}: TransfersTabProps) {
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
      sortOrder: transfers.length + 1,
    };
    onChange([item, ...transfers]);
  }

  function patchTransfer(id: string, partial: Partial<TransferRoute>) {
    onChange(transfers.map((x) => (x.id === id ? { ...x, ...partial } : x)));
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white p-5">
        <div>
          <h2 className="text-lg font-extrabold text-[#111317]">
            Transfer &amp; Şehirlerarası Drop Ücretleri
          </h2>
          <p className="text-xs text-zinc-500">
            Gaziantep çıkışlı tek yön drop şehirlerini ve şoförlü VIP transfer
            ücretlerini yönetin.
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
            onClick={onSave}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF5F00] px-5 py-2.5 text-xs font-extrabold text-white"
          >
            <Save className="h-4 w-4" />
            <span>Kaydet</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {transfers.map((tr) => (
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
                    patchTransfer(tr.id, {
                      serviceType: e.target.value as TransferRoute["serviceType"],
                    })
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
                    patchTransfer(tr.id, { fee: Number(e.target.value) })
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
                  patchTransfer(tr.id, { fromCity: e.target.value })
                }
                placeholder="Başlangıç"
                className="rounded-xl border border-zinc-200 px-3 py-2 text-xs font-bold"
              />
              <input
                type="text"
                value={tr.toCity}
                onChange={(e) => patchTransfer(tr.id, { toCity: e.target.value })}
                placeholder="Varış Şehri / Nokta"
                className="rounded-xl border border-zinc-200 px-3 py-2 text-xs font-bold"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                value={tr.distanceKm}
                onChange={(e) =>
                  patchTransfer(tr.id, { distanceKm: Number(e.target.value) })
                }
                placeholder="Mesafe (km)"
                className="rounded-xl border border-zinc-200 px-3 py-2 text-xs"
              />
              <input
                type="text"
                value={tr.durationText}
                onChange={(e) =>
                  patchTransfer(tr.id, { durationText: e.target.value })
                }
                placeholder="Süre (Örn: 1 sa 45 dk)"
                className="rounded-xl border border-zinc-200 px-3 py-2 text-xs"
              />
            </div>

            <textarea
              rows={2}
              value={tr.notes}
              onChange={(e) => patchTransfer(tr.id, { notes: e.target.value })}
              className="w-full rounded-xl border border-zinc-200 p-2.5 text-xs"
            />

            <div className="flex items-center justify-between text-xs font-bold">
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={tr.isActive}
                  onChange={(e) =>
                    patchTransfer(tr.id, { isActive: e.target.checked })
                  }
                  className="accent-[#FF5F00]"
                />
                <span>Yayında</span>
              </label>
              <button
                type="button"
                onClick={() => onChange(transfers.filter((x) => x.id !== tr.id))}
                className="text-red-600"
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

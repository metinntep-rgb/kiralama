"use client";

import { Plus, Save } from "lucide-react";
import type { Campaign } from "@/lib/types";
import { ImageUploadField } from "@/components/admin/ImageUploadField";

interface CampaignsTabProps {
  campaigns: Campaign[];
  saving: boolean;
  onChange: (next: Campaign[]) => void;
  onSave: () => void;
}

export function CampaignsTab({
  campaigns,
  saving,
  onChange,
  onSave,
}: CampaignsTabProps) {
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
      sortOrder: campaigns.length + 1,
    };
    onChange([camp, ...campaigns]);
  }

  function patchCampaign(id: string, partial: Partial<Campaign>) {
    onChange(campaigns.map((c) => (c.id === id ? { ...c, ...partial } : c)));
  }

  return (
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
            onClick={onSave}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF5F00] px-5 py-2.5 text-xs font-extrabold text-white"
          >
            <Save className="h-4 w-4" />
            <span>Kaydet</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {campaigns.map((camp) => (
          <div
            key={camp.id}
            className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs"
          >
            <input
              type="text"
              value={camp.title}
              onChange={(e) => patchCampaign(camp.id, { title: e.target.value })}
              placeholder="Kampanya Başlığı"
              className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm font-bold"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                value={camp.badgeText}
                onChange={(e) =>
                  patchCampaign(camp.id, { badgeText: e.target.value })
                }
                placeholder="Rozet"
                className="rounded-xl border border-zinc-200 px-3 py-2 text-xs font-bold"
              />
              <input
                type="text"
                value={camp.validUntil}
                onChange={(e) =>
                  patchCampaign(camp.id, { validUntil: e.target.value })
                }
                placeholder="YYYY-AA-GG"
                className="rounded-xl border border-zinc-200 px-3 py-2 text-xs"
              />
            </div>
            <input
              type="text"
              value={camp.subtitle}
              onChange={(e) =>
                patchCampaign(camp.id, { subtitle: e.target.value })
              }
              className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs"
            />
            <textarea
              rows={3}
              value={camp.description}
              onChange={(e) =>
                patchCampaign(camp.id, { description: e.target.value })
              }
              className="w-full rounded-xl border border-zinc-200 p-3 text-xs"
            />
            <ImageUploadField
              label="Kampanya Görseli"
              value={camp.imageUrl}
              preset="banner"
              onChange={(url) => patchCampaign(camp.id, { imageUrl: url })}
            />
            <div className="flex items-center justify-between pt-2">
              <label className="inline-flex items-center gap-2 text-xs font-bold">
                <input
                  type="checkbox"
                  checked={camp.isActive}
                  onChange={(e) =>
                    patchCampaign(camp.id, { isActive: e.target.checked })
                  }
                  className="accent-[#FF5F00]"
                />
                <span>Yayında</span>
              </label>
              <button
                type="button"
                onClick={() =>
                  onChange(campaigns.filter((c) => c.id !== camp.id))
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

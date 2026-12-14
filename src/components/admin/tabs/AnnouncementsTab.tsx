"use client";

import { Plus, Save } from "lucide-react";
import type { Announcement } from "@/lib/types";

interface AnnouncementsTabProps {
  announcements: Announcement[];
  saving: boolean;
  onChange: (next: Announcement[]) => void;
  onSave: () => void;
}

export function AnnouncementsTab({
  announcements,
  saving,
  onChange,
  onSave,
}: AnnouncementsTabProps) {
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
    onChange([ann, ...announcements]);
  }

  function patchAnnouncement(id: string, partial: Partial<Announcement>) {
    onChange(announcements.map((a) => (a.id === id ? { ...a, ...partial } : a)));
  }

  return (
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
            onClick={onSave}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF5F00] px-5 py-2.5 text-xs font-extrabold text-white"
          >
            <Save className="h-4 w-4" />
            <span>Kaydet</span>
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {announcements.map((ann) => (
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
                  patchAnnouncement(ann.id, { message: e.target.value })
                }
                className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
              />
            </div>
            <div className="md:col-span-2">
              <label className="text-xs font-bold text-zinc-600">Konum</label>
              <select
                value={ann.placement}
                onChange={(e) =>
                  patchAnnouncement(ann.id, {
                    placement: e.target.value as Announcement["placement"],
                  })
                }
                className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs font-bold"
              >
                <option value="top-bar">En Üst Bant</option>
                <option value="hero-banner">Hero Üstü Rozet</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="text-xs font-bold text-zinc-600">Buton</label>
              <input
                type="text"
                value={ann.ctaLabel}
                onChange={(e) =>
                  patchAnnouncement(ann.id, { ctaLabel: e.target.value })
                }
                className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs"
              />
            </div>
            <div className="md:col-span-2">
              <label className="text-xs font-bold text-zinc-600">Link</label>
              <input
                type="text"
                value={ann.ctaHref}
                onChange={(e) =>
                  patchAnnouncement(ann.id, { ctaHref: e.target.value })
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
                    patchAnnouncement(ann.id, { isActive: e.target.checked })
                  }
                  className="accent-[#FF5F00]"
                />
                <span>Aktif</span>
              </label>
              <button
                type="button"
                onClick={() =>
                  onChange(announcements.filter((a) => a.id !== ann.id))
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

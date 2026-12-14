"use client";

import { Save } from "lucide-react";
import type { WelcomePopup } from "@/lib/types";
import { ImageUploadField } from "@/components/admin/ImageUploadField";

interface WelcomePopupTabProps {
  welcomePopup: WelcomePopup;
  saving: boolean;
  onChange: (next: WelcomePopup) => void;
  onSave: () => void;
}

export function WelcomePopupTab({
  welcomePopup,
  saving,
  onChange,
  onSave,
}: WelcomePopupTabProps) {
  function patch(partial: Partial<WelcomePopup>) {
    onChange({ ...welcomePopup, ...partial });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white p-5">
        <div>
          <h2 className="text-lg font-extrabold text-[#111317]">
            Açılış Kampanya Penceresi (Site İlk Açıldığında)
          </h2>
          <p className="text-xs text-zinc-500">
            Müşteriler siteyi ilk açtığında ekrana gelecek kampanya / duyuru
            penceresini buradan açıp kapatabilirsiniz.
          </p>
        </div>
        <button
          type="button"
          disabled={saving}
          onClick={onSave}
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
              Kapattığınızda ziyaretçilere açılış kampanya penceresi gösterilmez.
            </p>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-extrabold ring-1 ring-zinc-200">
            <input
              type="checkbox"
              checked={welcomePopup.isActive}
              onChange={(e) => patch({ isActive: e.target.checked })}
              className="h-4 w-4 accent-[#FF5F00]"
            />
            <span>
              {welcomePopup.isActive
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
              value={welcomePopup.title}
              onChange={(e) => patch({ title: e.target.value })}
              className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm font-bold"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-zinc-600">
              Rozet Etiketi
            </label>
            <input
              type="text"
              value={welcomePopup.badgeText}
              onChange={(e) => patch({ badgeText: e.target.value })}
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
            value={welcomePopup.message}
            onChange={(e) => patch({ message: e.target.value })}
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
              value={welcomePopup.ctaLabel}
              onChange={(e) => patch({ ctaLabel: e.target.value })}
              className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs font-bold"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-zinc-600">
              Buton Linki
            </label>
            <input
              type="text"
              value={welcomePopup.ctaHref}
              onChange={(e) => patch({ ctaHref: e.target.value })}
              className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs"
            />
          </div>
        </div>

        <ImageUploadField
          label="Açılış Kampanyası Görseli (İsteğe Bağlı)"
          value={welcomePopup.imageUrl}
          preset="banner"
          onChange={(url) => patch({ imageUrl: url })}
        />

        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-zinc-700">
          <input
            type="checkbox"
            checked={welcomePopup.showOncePerSession}
            onChange={(e) => patch({ showOncePerSession: e.target.checked })}
            className="accent-[#FF5F00]"
          />
          <span>Her ziyaretçiye aynı oturumda yalnızca bir kez göster</span>
        </label>
      </div>
    </div>
  );
}

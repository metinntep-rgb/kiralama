"use client";

import { Plus, RefreshCw, Save } from "lucide-react";
import type { Review } from "@/lib/types";

interface ReviewsTabProps {
  reviews: Review[];
  saving: boolean;
  syncing: boolean;
  onChange: (next: Review[]) => void;
  onSync: () => void;
  onSave: () => void;
}

export function ReviewsTab({
  reviews,
  saving,
  syncing,
  onChange,
  onSync,
  onSave,
}: ReviewsTabProps) {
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
    onChange([rev, ...reviews]);
  }

  function patchReview(id: string, partial: Partial<Review>) {
    onChange(reviews.map((r) => (r.id === id ? { ...r, ...partial } : r)));
  }

  return (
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
            disabled={syncing}
            onClick={onSync}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#111317] px-4 py-2.5 text-xs font-extrabold text-white"
          >
            <RefreshCw className={`h-4 w-4 ${syncing ? "animate-spin" : ""}`} />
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
            onClick={onSave}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF5F00] px-5 py-2.5 text-xs font-extrabold text-white"
          >
            <Save className="h-4 w-4" />
            <span>Kaydet</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {reviews.map((rev) => (
          <div
            key={rev.id}
            className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs"
          >
            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                value={rev.authorName}
                onChange={(e) =>
                  patchReview(rev.id, { authorName: e.target.value })
                }
                className="col-span-2 rounded-xl border border-zinc-200 px-3 py-2 text-sm font-bold"
              />
              <select
                value={rev.rating}
                onChange={(e) =>
                  patchReview(rev.id, { rating: Number(e.target.value) })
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
                  patchReview(rev.id, { locationTag: e.target.value })
                }
                className="rounded-xl border border-zinc-200 px-3 py-2 text-xs"
              />
              <input
                type="text"
                value={rev.relativeTime}
                onChange={(e) =>
                  patchReview(rev.id, { relativeTime: e.target.value })
                }
                className="rounded-xl border border-zinc-200 px-3 py-2 text-xs"
              />
            </div>
            <textarea
              rows={3}
              value={rev.comment}
              onChange={(e) => patchReview(rev.id, { comment: e.target.value })}
              className="w-full rounded-xl border border-zinc-200 p-3 text-xs"
            />
            <div className="flex items-center justify-between text-xs font-bold">
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={rev.isFeatured}
                  onChange={(e) =>
                    patchReview(rev.id, { isFeatured: e.target.checked })
                  }
                  className="accent-[#FF5F00]"
                />
                <span>Ana Sayfada Göster</span>
              </label>
              <button
                type="button"
                onClick={() => onChange(reviews.filter((r) => r.id !== rev.id))}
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

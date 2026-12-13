"use client";

import { useState } from "react";
import Link from "next/link";
import { ExternalLink, Save, Scale } from "lucide-react";
import type { LegalPageContent, LegalPageKey } from "@/lib/types";

interface LegalPagesTabProps {
  legalPages: Record<LegalPageKey, LegalPageContent>;
  onChange: (updated: Record<LegalPageKey, LegalPageContent>) => void;
  onSave: () => void;
  saving: boolean;
}

export function LegalPagesTab({
  legalPages,
  onChange,
  onSave,
  saving,
}: LegalPagesTabProps) {
  const keys = Object.keys(legalPages) as LegalPageKey[];
  const [activeKey, setActiveKey] = useState<LegalPageKey>("kvkk");
  const current = legalPages[activeKey];

  function updateField(patch: Partial<LegalPageContent>) {
    onChange({
      ...legalPages,
      [activeKey]: {
        ...current,
        ...patch,
        updatedAt: new Date().toISOString().slice(0, 10),
      },
    });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white p-5">
        <div className="flex items-center gap-2.5">
          <Scale className="h-5 w-5 text-[#FF5F00]" />
          <div>
            <h2 className="text-lg font-extrabold text-[#111317]">
              Yasal Sayfalar &amp; Sözleşme Metinleri
            </h2>
            <p className="text-xs text-zinc-500">
              KVKK, Gizlilik, Çerez, Kiralama, İptal/İade, Sigorta/Kasko ve Ön
              Bilgilendirme metinlerini işletme bilgilerinize göre güncelleyin.
            </p>
          </div>
        </div>
        <button
          type="button"
          disabled={saving}
          onClick={onSave}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF5F00] px-5 py-2.5 text-xs font-extrabold text-white hover:bg-[#E55300] disabled:opacity-50"
        >
          <Save className="h-4 w-4" />
          <span>{saving ? "Kaydediliyor..." : "Yasal Metinleri Kaydet"}</span>
        </button>
      </div>

      <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap gap-2 border-b border-zinc-100 pb-4">
          {keys.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setActiveKey(k)}
              className={`rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                activeKey === k
                  ? "bg-[#111317] text-white"
                  : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
              }`}
            >
              {legalPages[k].title}
            </button>
          ))}
        </div>

        {current && (
          <div className="mt-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-zinc-500">
                Sayfa Adresi:{" "}
                <span className="font-mono text-[#111317]">
                  /{current.slug}
                </span>
              </p>
              <Link
                href={`/${current.slug}`}
                target="_blank"
                className="inline-flex items-center gap-1 text-xs font-extrabold text-[#FF5F00] hover:underline"
              >
                <span>Canlı Sayfayı Gör</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="text-xs font-bold text-zinc-600">
                  Sayfa Başlığı (H1)
                </label>
                <input
                  type="text"
                  value={current.title}
                  onChange={(e) => updateField({ title: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm font-bold"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-zinc-600">
                  Kısa Özet
                </label>
                <input
                  type="text"
                  value={current.summary}
                  onChange={(e) => updateField({ summary: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-zinc-600">
                Yasal Metin İçeriği
              </label>
              <textarea
                rows={12}
                value={current.content}
                onChange={(e) => updateField({ content: e.target.value })}
                className="mt-1 w-full rounded-xl border border-zinc-200 p-3.5 font-sans text-xs leading-relaxed"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="text-xs font-bold text-zinc-600">
                  SEO Title
                </label>
                <input
                  type="text"
                  value={current.seoTitle}
                  onChange={(e) => updateField({ seoTitle: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-zinc-600">
                  SEO Meta Açıklaması
                </label>
                <input
                  type="text"
                  value={current.seoDescription}
                  onChange={(e) =>
                    updateField({ seoDescription: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs"
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

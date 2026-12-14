"use client";

import { useState } from "react";
import { HelpCircle, Plus, Save } from "lucide-react";
import type { FaqItem, PageContent, PageKey } from "@/lib/types";

interface PagesAndFaqsTabProps {
  pages: Record<PageKey, PageContent>;
  faqs: FaqItem[];
  saving: boolean;
  onChangePages: (next: Record<PageKey, PageContent>) => void;
  onSavePages: () => void;
  onChangeFaqs: (next: FaqItem[]) => void;
  onSaveFaqs: () => void;
}

export function PagesAndFaqsTab({
  pages,
  faqs,
  saving,
  onChangePages,
  onSavePages,
  onChangeFaqs,
  onSaveFaqs,
}: PagesAndFaqsTabProps) {
  const [selectedPageKey, setSelectedPageKey] = useState<PageKey>("home");
  const activePageObj = pages[selectedPageKey];

  function patchActivePage(partial: Partial<PageContent>) {
    onChangePages({
      ...pages,
      [selectedPageKey]: { ...activePageObj, ...partial },
    });
  }

  function addFaq() {
    const item: FaqItem = {
      id: `faq-${Date.now()}`,
      question: "Yeni Soru?",
      answer: "Müşterilere görünecek net ve açıklayıcı cevap...",
      isActive: true,
    };
    onChangeFaqs([...faqs, item]);
  }

  function patchFaq(id: string, partial: Partial<FaqItem>) {
    onChangeFaqs(faqs.map((f) => (f.id === id ? { ...f, ...partial } : f)));
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 pb-4">
          <div>
            <h2 className="text-lg font-extrabold text-[#111317]">
              Sayfa İçerikleri &amp; SEO Editörü
            </h2>
            <p className="text-xs text-zinc-500">
              Sitedeki her sayfanın başlığını, açıklamasını, gövde yazısını ve
              Google SEO etiketlerini buradan düzenleyin.
            </p>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={onSavePages}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF5F00] px-5 py-2.5 text-xs font-extrabold text-white"
          >
            <Save className="h-4 w-4" />
            <span>Sayfaları Kaydet</span>
          </button>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {(Object.keys(pages) as PageKey[]).map((key) => (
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
              {pages[key].label}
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
                  onChange={(e) => patchActivePage({ eyebrow: e.target.value })}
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
                  onChange={(e) => patchActivePage({ title: e.target.value })}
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
                onChange={(e) => patchActivePage({ subtitle: e.target.value })}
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
                onChange={(e) => patchActivePage({ body: e.target.value })}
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
                  onChange={(e) => patchActivePage({ seoTitle: e.target.value })}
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
                    patchActivePage({ seoDescription: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs"
                />
              </div>
            </div>
          </div>
        )}
      </div>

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
              onClick={onSaveFaqs}
              className="inline-flex items-center gap-1 rounded-xl bg-[#FF5F00] px-4 py-2 text-xs font-extrabold text-white"
            >
              <Save className="h-3.5 w-3.5" />
              <span>SSS Kaydet</span>
            </button>
          </div>
        </div>

        <div className="mt-4 space-y-3">
          {faqs.map((faq) => (
            <div
              key={faq.id}
              className="space-y-2 rounded-xl border border-zinc-200 bg-zinc-50 p-4"
            >
              <input
                type="text"
                value={faq.question}
                onChange={(e) => patchFaq(faq.id, { question: e.target.value })}
                className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm font-bold"
              />
              <textarea
                rows={2}
                value={faq.answer}
                onChange={(e) => patchFaq(faq.id, { answer: e.target.value })}
                className="w-full rounded-lg border border-zinc-200 bg-white p-2.5 text-xs"
              />
              <div className="flex items-center justify-between text-xs font-bold">
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={faq.isActive}
                    onChange={(e) =>
                      patchFaq(faq.id, { isActive: e.target.checked })
                    }
                    className="accent-[#FF5F00]"
                  />
                  <span>Yayında</span>
                </label>
                <button
                  type="button"
                  onClick={() => onChangeFaqs(faqs.filter((f) => f.id !== faq.id))}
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
  );
}

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles, Send, Copy, Check, Loader2, X } from "lucide-react";

interface GeminiAssistantDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

const TASKS = [
  { id: "blog", label: "Blog / Haber Yazısı" },
  { id: "vehicle", label: "Araç Açıklaması" },
  { id: "announcement", label: "Açılış Duyurusu" },
  { id: "campaign", label: "Kampanya Metni" },
  { id: "general", label: "Genel SEO Yardımı" },
] as const;

export function GeminiAssistantDrawer({
  isOpen,
  onClose,
}: GeminiAssistantDrawerProps) {
  const router = useRouter();
  const [task, setTask] = useState<(typeof TASKS)[number]["id"]>("blog");
  const [prompt, setPrompt] = useState("");
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    if (!prompt.trim()) return;
    setLoading(true);
    setError("");
    setResult("");
    try {
      const res = await fetch("/api/admin/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ task, prompt }),
      });
      const data = (await res.json()) as { text?: string; error?: string };
      if (res.status === 401) {
        onClose();
        router.refresh();
        throw new Error(
          "Oturum süreniz doldu veya güvenlik anahtarı yenilendi. Lütfen tekrar giriş yapın."
        );
      }
      if (!res.ok) {
        throw new Error(data.error || "Yanıt alınamadı.");
      }
      setResult(data.text || "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Hata oluştu.");
    } finally {
      setLoading(false);
    }
  }

  async function copyResult() {
    if (!result) return;
    await navigator.clipboard.writeText(result);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-lg flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FF5F00]/10 text-[#FF5F00]">
              <Sparkles className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-extrabold text-[#111317]">
                Gemini AI İçerik &amp; SEO Asistanı
              </h2>
              <p className="text-[11px] text-zinc-500">
                Gaziantep SEO &amp; GEO uyumlu metinleri saniyede hazırlayın
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100"
            aria-label="Kapat"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          <div>
            <label className="block text-xs font-bold text-zinc-600">
              İçerik Türü
            </label>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {TASKS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTask(item.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                    task === item.id
                      ? "bg-[#111317] text-white"
                      : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleGenerate} className="space-y-3">
            <label className="block text-xs font-bold text-zinc-600">
              Ne yazmamı istersiniz?
            </label>
            <textarea
              rows={4}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Örnek: Gaziantep Havalimanı'na gece inen yolcular için 7/24 Fiat Egea teslimat kolaylığını anlatan SEO uyumlu kısa bir haber yaz."
              className="w-full rounded-xl border border-zinc-200 p-3 text-sm focus:border-[#FF5F00] focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !prompt.trim()}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF5F00] py-2.5 text-sm font-extrabold text-white transition hover:bg-[#E55300] disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              <span>{loading ? "Hazırlanıyor..." : "Gemini ile Oluştur"}</span>
            </button>
          </form>

          {error && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-900">
              {error}
            </div>
          )}

          {result && (
            <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-extrabold text-[#111317]">
                  Oluşturulan Metin
                </span>
                <button
                  type="button"
                  onClick={copyResult}
                  className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-zinc-700 ring-1 ring-zinc-200 hover:text-[#FF5F00]"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-[#16A34A]" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>{copied ? "Kopyalandı" : "Kopyala"}</span>
                </button>
              </div>
              <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-zinc-800">
                {result}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

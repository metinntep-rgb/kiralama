"use client";

import { useState } from "react";
import {
  ArrowRightLeft,
  CheckCircle2,
  Plus,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import type { SiteStore } from "@/lib/types";

interface SeoRedirectsViewProps {
  store: SiteStore;
  busy: boolean;
  onRedirectAction: (payload: {
    action: "add" | "toggle" | "delete" | "dismiss_404" | "clear_404";
    fromPath?: string;
    toPath?: string;
    statusCode?: 301 | 308;
    id?: string;
    path?: string;
  }) => Promise<boolean>;
}

export function SeoRedirectsView({
  store,
  busy,
  onRedirectAction,
}: SeoRedirectsViewProps) {
  const logs = store.seoAutopilot.notFoundLogs || [];
  const redirects = store.seoAutopilot.redirects || [];

  const [fromInput, setFromInput] = useState("");
  const [toInput, setToInput] = useState("/arac-filosu");
  const [targetDrafts, setTargetDrafts] = useState<Record<string, string>>({});

  const unresolvedLogs = logs.filter((l) => !l.resolved);

  async function handleManualAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!fromInput.trim() || !toInput.trim()) return;
    const ok = await onRedirectAction({
      action: "add",
      fromPath: fromInput.trim(),
      toPath: toInput.trim(),
      statusCode: 308,
    });
    if (ok) {
      setFromInput("");
      setToInput("/arac-filosu");
    }
  }

  return (
    <div className="space-y-5">
      {/* 404 Hunter Log Table */}
      <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 bg-zinc-50 px-5 py-3.5">
          <div>
            <h4 className="inline-flex items-center gap-1.5 text-sm font-extrabold text-[#111317]">
              <ShieldAlert className="h-4 w-4 text-[#FF5F00]" />
              <span>404 Avcısı — Yakalanan Kırık URL&apos;ler ({unresolvedLogs.length})</span>
            </h4>
            <p className="mt-0.5 text-[11px] text-zinc-500">
              Gerçek ziyaretçilerin veya arama motoru botlarının düştüğü kırık
              sayfalar otomatik yakalanır ve tek tıkla 308 kalıcı yönlendirmeye
              dönüştürülür. (Bot taramaları ve .php/.env dosyaları otomatik
              filtrelenir.)
            </p>
          </div>
          {logs.length > 0 && (
            <button
              type="button"
              disabled={busy}
              onClick={() => onRedirectAction({ action: "clear_404" })}
              className="rounded-xl border border-zinc-300 bg-white px-3 py-1.5 text-xs font-bold text-zinc-600 hover:border-red-300 hover:text-red-600"
            >
              Tümünü Temizle
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          {logs.length === 0 ? (
            <div className="p-8 text-center">
              <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-500" />
              <p className="mt-2 text-xs font-bold text-[#111317]">
                Henüz yakalanan 404 kırık URL yok.
              </p>
              <p className="mt-0.5 text-[11px] text-zinc-500">
                Bir ziyaretçi geçersiz bir sayfaya düştüğünde otomatik olarak
                burada listelenecektir.
              </p>
            </div>
          ) : (
            <table className="w-full min-w-[720px] text-left text-xs">
              <thead className="border-b border-zinc-200 bg-white text-[11px] font-extrabold text-zinc-500 uppercase">
                <tr>
                  <th className="px-4 py-3">Kırık URL</th>
                  <th className="px-3 py-3 text-center">Hit</th>
                  <th className="px-3 py-3">Son Görülme</th>
                  <th className="px-3 py-3">Önerilen Hedef</th>
                  <th className="px-4 py-3 text-right">İşlem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {logs.map((entry) => {
                  const targetValue =
                    targetDrafts[entry.path] ?? entry.suggestedTarget ?? "/arac-filosu";
                  return (
                    <tr
                      key={entry.path}
                      className={entry.resolved ? "bg-emerald-50/40" : ""}
                    >
                      <td className="px-4 py-3 font-mono font-bold text-[#111317]">
                        {entry.path}
                        {entry.resolved && (
                          <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 font-sans text-[10px] font-extrabold text-emerald-700">
                            Yönlendirildi
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3 text-center font-black">
                        {entry.hits}
                      </td>
                      <td className="px-3 py-3 text-zinc-500">
                        {new Date(entry.lastSeenAt).toLocaleDateString("tr-TR")}
                      </td>
                      <td className="px-3 py-3">
                        <input
                          type="text"
                          value={targetValue}
                          onChange={(e) =>
                            setTargetDrafts((prev) => ({
                              ...prev,
                              [entry.path]: e.target.value,
                            }))
                          }
                          className="w-full min-w-[200px] rounded-lg border border-zinc-200 px-2.5 py-1.5 font-mono text-[11px]"
                        />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              onRedirectAction({
                                action: "add",
                                fromPath: entry.path,
                                toPath: targetValue,
                                statusCode: 308,
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-lg bg-[#FF5F00] px-3 py-1.5 text-[11px] font-extrabold text-white hover:bg-[#e55500] disabled:opacity-50"
                          >
                            <ArrowRightLeft className="h-3 w-3" />
                            <span>1-Tık Yönlendir</span>
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              onRedirectAction({
                                action: "dismiss_404",
                                path: entry.path,
                              })
                            }
                            title="Kaydı Sil"
                            className="rounded-lg border border-zinc-200 p-1.5 text-zinc-400 hover:border-red-300 hover:text-red-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Add Manual Redirect Form */}
      <form
        onSubmit={handleManualAdd}
        className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs"
      >
        <h4 className="text-sm font-extrabold text-[#111317]">
          Manuel Kalıcı Yönlendirme Ekle (308)
        </h4>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="sm:col-span-5">
            <label className="text-[11px] font-bold text-zinc-600">
              Eski / Kaynak Yol
            </label>
            <input
              type="text"
              required
              value={fromInput}
              onChange={(e) => setFromInput(e.target.value)}
              placeholder="/eski-kampanya"
              className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 font-mono text-xs"
            />
          </div>
          <div className="sm:col-span-5">
            <label className="text-[11px] font-bold text-zinc-600">
              Yeni / Hedef Yol (Site İçi)
            </label>
            <input
              type="text"
              required
              value={toInput}
              onChange={(e) => setToInput(e.target.value)}
              placeholder="/kampanyalar"
              className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 font-mono text-xs"
            />
          </div>
          <div className="flex items-end sm:col-span-2">
            <button
              type="submit"
              disabled={busy}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#111317] px-4 py-2.5 text-xs font-extrabold text-white hover:bg-[#FF5F00] disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Ekle</span>
            </button>
          </div>
        </div>
      </form>

      {/* Active Redirect Rules Table */}
      <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xs">
        <div className="border-b border-zinc-200 bg-zinc-50 px-5 py-3">
          <h4 className="text-xs font-extrabold tracking-wider text-[#111317] uppercase">
            Aktif Dinamik Yönlendirmeler ({redirects.length})
          </h4>
        </div>
        <div className="overflow-x-auto">
          {redirects.length === 0 ? (
            <p className="p-6 text-center text-xs text-zinc-500">
              Henüz panelden eklenen dinamik yönlendirme kuralı yok.
            </p>
          ) : (
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead className="border-b border-zinc-200 bg-white text-[11px] font-extrabold text-zinc-500 uppercase">
                <tr>
                  <th className="px-4 py-3">Kaynak</th>
                  <th className="px-3 py-3">Hedef</th>
                  <th className="px-3 py-3 text-center">Hit</th>
                  <th className="px-3 py-3">Durum</th>
                  <th className="px-4 py-3 text-right">İşlem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {redirects.map((rule) => (
                  <tr key={rule.id}>
                    <td className="px-4 py-3 font-mono font-bold text-[#111317]">
                      {rule.fromPath}
                    </td>
                    <td className="px-3 py-3 font-mono text-[#C44200]">
                      → {rule.toPath}
                    </td>
                    <td className="px-3 py-3 text-center font-black">
                      {rule.hits || 0}
                    </td>
                    <td className="px-3 py-3">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          onRedirectAction({ action: "toggle", id: rule.id })
                        }
                        className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold ${
                          rule.isActive
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-zinc-100 text-zinc-500"
                        }`}
                      >
                        {rule.isActive ? "Aktif" : "Pasif"}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          onRedirectAction({ action: "delete", id: rule.id })
                        }
                        className="rounded-lg border border-zinc-200 p-1.5 text-zinc-400 hover:border-red-300 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

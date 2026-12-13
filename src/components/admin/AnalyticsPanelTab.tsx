"use client";

import { useMemo } from "react";
import {
  Activity,
  ArrowRight,
  Clock,
  LogIn,
  LogOut,
  MousePointerClick,
  RefreshCw,
  Smartphone,
  Trash2,
  Users,
} from "lucide-react";
import type { AnalyticsStore } from "@/lib/types";

interface AnalyticsPanelTabProps {
  analytics: AnalyticsStore;
  ga4MeasurementId?: string;
  onRefresh: () => void;
  onReset: () => void;
  refreshing: boolean;
}

function formatDuration(sec: number): string {
  if (sec < 60) return `${sec} sn`;
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m} dk ${s} sn`;
}

function topCounts(items: string[]): Array<{ label: string; count: number }> {
  const map = new Map<string, number>();
  for (const item of items) {
    if (!item) continue;
    map.set(item, (map.get(item) ?? 0) + 1);
  }
  return [...map.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([label, count]) => ({ label, count }));
}

export function AnalyticsPanelTab({
  analytics,
  ga4MeasurementId,
  onRefresh,
  onReset,
  refreshing,
}: AnalyticsPanelTabProps) {
  const stats = useMemo(() => {
    const sessions = analytics.sessions;
    const totalSessions = sessions.length;
    const avgSec =
      totalSessions > 0
        ? Math.round(
            sessions.reduce((acc, s) => acc + (s.durationSec || 0), 0) /
              totalSessions
          )
        : 0;
    const mobileCount = sessions.filter((s) => s.device === "Mobil").length;
    const mobilePct =
      totalSessions > 0 ? Math.round((mobileCount / totalSessions) * 100) : 0;

    return {
      totalSessions,
      avgSec,
      mobilePct,
      topEntries: topCounts(sessions.map((s) => s.entryPage)),
      topExits: topCounts(sessions.map((s) => s.exitPage)),
      topPages: topCounts(sessions.flatMap((s) => s.pagesVisited)),
      topSources: topCounts(sessions.map((s) => s.referrer)),
    };
  }, [analytics]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white p-5">
        <div>
          <h2 className="text-lg font-extrabold text-[#111317]">
            Canlı Giriş-Çıkış &amp; Ziyaretçi Analitiği
          </h2>
          <p className="text-xs text-zinc-500">
            Ziyaretçilerin hangi sayfadan giriş yapıp hangi sayfalarda gezdiğini,
            çıkış sayfalarını, cihaz oranını ve WhatsApp/Arama dönüşümlerini
            izleyin.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={refreshing}
            onClick={onRefresh}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#111317] px-4 py-2.5 text-xs font-extrabold text-white hover:bg-zinc-800 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
            />
            <span>Verileri Yenile</span>
          </button>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-xs font-bold text-red-600 hover:bg-red-50"
          >
            <Trash2 className="h-4 w-4" />
            <span>Sıfırla</span>
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-bold text-zinc-500">
            <Activity className="h-4 w-4 text-[#FF5F00]" />
            <span>Sayfa Görüntüleme</span>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#111317]">
            {analytics.totalPageViews}
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-bold text-zinc-500">
            <Users className="h-4 w-4 text-[#FF5F00]" />
            <span>Tekil Oturum</span>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#111317]">
            {stats.totalSessions}
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-bold text-zinc-500">
            <Clock className="h-4 w-4 text-[#FF5F00]" />
            <span>Ort. Kalış Süresi</span>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#111317]">
            {formatDuration(stats.avgSec)}
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-bold text-zinc-500">
            <MousePointerClick className="h-4 w-4 text-[#16A34A]" />
            <span>Rezervasyon / Arama</span>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#16A34A]">
            {analytics.totalCtaClicks}
          </p>
        </div>

        <div className="col-span-2 rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs lg:col-span-1">
          <div className="flex items-center gap-2 text-xs font-bold text-zinc-500">
            <Smartphone className="h-4 w-4 text-[#2563EB]" />
            <span>Mobil Oranı</span>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#2563EB]">
            %{stats.mobilePct}
          </p>
        </div>
      </div>

      {/* Entry / Exit / Top Pages / Sources */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs">
          <h3 className="flex items-center gap-1.5 text-xs font-extrabold text-[#111317] uppercase">
            <LogIn className="h-4 w-4 text-[#16A34A]" />
            <span>Giriş Sayfaları</span>
          </h3>
          <div className="mt-3 space-y-2 text-xs">
            {stats.topEntries.length === 0 ? (
              <p className="text-zinc-400">Henüz kayıt yok</p>
            ) : (
              stats.topEntries.map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between gap-2"
                >
                  <span className="truncate font-semibold text-zinc-700">
                    {item.label}
                  </span>
                  <span className="rounded-md bg-zinc-100 px-2 py-0.5 font-extrabold text-[#111317]">
                    {item.count}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs">
          <h3 className="flex items-center gap-1.5 text-xs font-extrabold text-[#111317] uppercase">
            <LogOut className="h-4 w-4 text-[#FF5F00]" />
            <span>Çıkış Sayfaları</span>
          </h3>
          <div className="mt-3 space-y-2 text-xs">
            {stats.topExits.length === 0 ? (
              <p className="text-zinc-400">Henüz kayıt yok</p>
            ) : (
              stats.topExits.map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between gap-2"
                >
                  <span className="truncate font-semibold text-zinc-700">
                    {item.label}
                  </span>
                  <span className="rounded-md bg-zinc-100 px-2 py-0.5 font-extrabold text-[#111317]">
                    {item.count}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs">
          <h3 className="text-xs font-extrabold text-[#111317] uppercase">
            Popüler Sayfalar &amp; Araçlar
          </h3>
          <div className="mt-3 space-y-2 text-xs">
            {stats.topPages.length === 0 ? (
              <p className="text-zinc-400">Henüz kayıt yok</p>
            ) : (
              stats.topPages.map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between gap-2"
                >
                  <span className="truncate font-semibold text-zinc-700">
                    {item.label}
                  </span>
                  <span className="rounded-md bg-zinc-100 px-2 py-0.5 font-extrabold text-[#111317]">
                    {item.count}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs">
          <h3 className="text-xs font-extrabold text-[#111317] uppercase">
            Trafik Kaynakları
          </h3>
          <div className="mt-3 space-y-2 text-xs">
            {stats.topSources.length === 0 ? (
              <p className="text-zinc-400">Henüz kayıt yok</p>
            ) : (
              stats.topSources.map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between gap-2"
                >
                  <span className="truncate font-semibold text-zinc-700">
                    {item.label}
                  </span>
                  <span className="rounded-md bg-zinc-100 px-2 py-0.5 font-extrabold text-[#111317]">
                    {item.count}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* GA4 Status Hint */}
      <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-4 text-xs text-blue-950">
        <strong>Google Analytics 4 (GA4):</strong>{" "}
        {ga4MeasurementId
          ? `Aktif (${ga4MeasurementId}) — Sitedeki tüm ziyaretler Google Analytics hesabınıza da gerçek zamanlı gönderiliyor.`
          : "Henüz bağlı değil. Site & API Ayarları sekmesinden G-XXXXXXXXXX ölçüm kimliğinizi ekleyerek GA4 ve Search Console doğrulamasını aktif edebilirsiniz."}
      </div>

      {/* Live Sessions Table */}
      <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xs">
        <div className="border-b border-zinc-100 px-5 py-4">
          <h3 className="text-sm font-extrabold text-[#111317]">
            Son Ziyaretçi Giriş-Çıkış Hareketleri (Son {analytics.sessions.length})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-50 text-[11px] font-extrabold text-zinc-500 uppercase">
              <tr>
                <th className="px-4 py-3">Giriş Zamanı</th>
                <th className="px-4 py-3">Giriş → Gezi → Çıkış</th>
                <th className="px-4 py-3">Süre</th>
                <th className="px-4 py-3">Cihaz / Kaynak</th>
                <th className="px-4 py-3">Dönüşüm</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {analytics.sessions.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-zinc-400">
                    Ziyaretçiler sitenizi gezdikçe giriş ve çıkış hareketleri
                    burada listelenecektir.
                  </td>
                </tr>
              ) : (
                analytics.sessions.slice(0, 40).map((s) => (
                  <tr key={s.sessionId} className="hover:bg-zinc-50/80">
                    <td className="whitespace-nowrap px-4 py-3 font-semibold text-zinc-700">
                      {new Date(s.startedAt).toLocaleString("tr-TR")}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1 font-semibold">
                        <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-emerald-700">
                          {s.entryPage}
                        </span>
                        {s.pagesVisited.length > 1 && (
                          <>
                            <ArrowRight className="h-3 w-3 text-zinc-400" />
                            <span className="text-zinc-500">
                              {s.pagesVisited.length} sayfa
                            </span>
                          </>
                        )}
                        <ArrowRight className="h-3 w-3 text-zinc-400" />
                        <span className="rounded bg-orange-50 px-1.5 py-0.5 text-[#FF5F00]">
                          {s.exitPage}
                        </span>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-bold text-[#111317]">
                      {formatDuration(s.durationSec)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-zinc-600">
                      <span className="font-bold text-[#111317]">{s.device}</span>{" "}
                      · {s.referrer}
                    </td>
                    <td className="px-4 py-3">
                      {s.ctaClicks > 0 ? (
                        <span className="rounded-md bg-emerald-50 px-2 py-0.5 font-extrabold text-[#16A34A]">
                          {s.ctaClicks} tık ({s.lastCtaLabel || "CTA"})
                        </span>
                      ) : (
                        <span className="text-zinc-400">—</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

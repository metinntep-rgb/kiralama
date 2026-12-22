"use client";

import { useMemo, useState } from "react";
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
import { isTrackableAnalyticsPath } from "@/lib/analytics-tags";
import type { AnalyticsStore } from "@/lib/types";

type DateFilter = "all" | "today" | "7d" | "30d";

const DATE_FILTER_OPTIONS: Array<{ key: DateFilter; label: string }> = [
  { key: "all", label: "Tümü" },
  { key: "today", label: "Bugün" },
  { key: "7d", label: "7 Gün" },
  { key: "30d", label: "30 Gün" },
];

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
  const [dateFilter, setDateFilter] = useState<DateFilter>("all");
  const [onlyConversions, setOnlyConversions] = useState(false);
  const [visibleCount, setVisibleCount] = useState(50);

  const stats = useMemo(() => {
    const cleanSessions = analytics.sessions.filter((s) =>
      isTrackableAnalyticsPath(s.entryPage)
    );
    const filteredOutCount = analytics.sessions.length - cleanSessions.length;

    const now = new Date();
    const todayStart = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate()
    ).getTime();
    const nowMs = now.getTime();

    const dateFilteredSessions = cleanSessions.filter((s) => {
      if (dateFilter === "all") return true;
      const ts = new Date(s.startedAt).getTime();
      if (!Number.isFinite(ts)) return false;
      if (dateFilter === "today") return ts >= todayStart;
      if (dateFilter === "7d") return ts >= nowMs - 7 * 24 * 60 * 60 * 1000;
      return ts >= nowMs - 30 * 24 * 60 * 60 * 1000;
    });

    const totalSessions = dateFilteredSessions.length;
    const avgSec =
      totalSessions > 0
        ? Math.round(
            dateFilteredSessions.reduce(
              (acc, s) => acc + (s.durationSec || 0),
              0
            ) / totalSessions
          )
        : 0;
    const mobileCount = dateFilteredSessions.filter(
      (s) => s.device === "Mobil"
    ).length;
    const mobilePct =
      totalSessions > 0 ? Math.round((mobileCount / totalSessions) * 100) : 0;

    let whatsappClicks = 0;
    let phoneClicks = 0;
    let filteredCtaClicks = 0;
    let filteredPageViews = 0;

    for (const s of dateFilteredSessions) {
      filteredPageViews += s.pagesVisited.filter((p) =>
        isTrackableAnalyticsPath(p)
      ).length;
      if (s.ctaClicks > 0) {
        filteredCtaClicks += s.ctaClicks;
        const label = (s.lastCtaLabel || "").toLowerCase();
        if (label.includes("whatsapp")) {
          whatsappClicks += s.ctaClicks;
        } else if (
          label.includes("telefon") ||
          label.includes("ara") ||
          label.includes("tel")
        ) {
          phoneClicks += s.ctaClicks;
        }
      }
    }

    const filteredSessions = onlyConversions
      ? dateFilteredSessions.filter((s) => s.ctaClicks > 0)
      : dateFilteredSessions;

    return {
      filteredOutCount,
      totalSessions,
      totalPageViews:
        dateFilter === "all" ? analytics.totalPageViews : filteredPageViews,
      totalCtaClicks:
        dateFilter === "all" ? analytics.totalCtaClicks : filteredCtaClicks,
      whatsappClicks,
      phoneClicks,
      avgSec,
      mobilePct,
      filteredSessions,
      topEntries: topCounts(dateFilteredSessions.map((s) => s.entryPage)),
      topExits: topCounts(
        dateFilteredSessions
          .map((s) => s.exitPage)
          .filter((p) => isTrackableAnalyticsPath(p))
      ),
      topPages: topCounts(
        dateFilteredSessions
          .flatMap((s) => s.pagesVisited)
          .filter((p) => isTrackableAnalyticsPath(p))
      ),
      topSources: topCounts(dateFilteredSessions.map((s) => s.referrer)),
    };
  }, [analytics, dateFilter, onlyConversions]);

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
          {stats.filteredOutCount > 0 && (
            <span className="mt-2 inline-flex items-center rounded-md bg-zinc-100 px-2.5 py-1 text-[11px] font-bold text-zinc-600">
              404 / eski görsel kayıtları gizlendi: {stats.filteredOutCount}
            </span>
          )}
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

      {/* Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {DATE_FILTER_OPTIONS.map((opt) => {
          const active = dateFilter === opt.key;
          return (
            <button
              key={opt.key}
              type="button"
              onClick={() => {
                setDateFilter(opt.key);
                setVisibleCount(50);
              }}
              className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${
                active
                  ? "bg-[#111317] text-white"
                  : "border border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400"
              }`}
            >
              {opt.label}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => {
            setOnlyConversions((prev) => !prev);
            setVisibleCount(50);
          }}
          className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${
            onlyConversions
              ? "bg-[#16A34A] text-white"
              : "border border-emerald-200 bg-emerald-50 text-[#15803D] hover:bg-emerald-100"
          }`}
        >
          Sadece Dönüşümler
        </button>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-bold text-zinc-500">
            <Activity className="h-4 w-4 text-[#FF5F00]" />
            <span>Sayfa Görüntüleme</span>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#111317]">
            {stats.totalPageViews}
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
            {stats.totalCtaClicks}
          </p>
          {(stats.whatsappClicks > 0 || stats.phoneClicks > 0) && (
            <p className="mt-1 text-[11px] font-bold text-zinc-500">
              WhatsApp: {stats.whatsappClicks} · Telefon: {stats.phoneClicks}
            </p>
          )}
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
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 px-5 py-4">
          <h3 className="text-sm font-extrabold text-[#111317]">
            Son Ziyaretçi Giriş-Çıkış Hareketleri (
            {stats.filteredSessions.length} oturum)
          </h3>
          <span className="text-[11px] font-semibold text-zinc-500">
            Gösterilen: {Math.min(visibleCount, stats.filteredSessions.length)}{" "}
            / {stats.filteredSessions.length}
          </span>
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
              {stats.filteredSessions.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-zinc-400">
                    Seçili filtreye uygun ziyaretçi kaydı bulunamadı.
                  </td>
                </tr>
              ) : (
                stats.filteredSessions.slice(0, visibleCount).map((s) => (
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
        {stats.filteredSessions.length > visibleCount && (
          <div className="flex flex-wrap items-center justify-center gap-2 border-t border-zinc-100 bg-zinc-50/50 px-5 py-3">
            <button
              type="button"
              onClick={() => setVisibleCount((prev) => prev + 50)}
              className="rounded-xl border border-zinc-300 bg-white px-4 py-2 text-xs font-extrabold text-[#111317] hover:border-[#FF5F00]"
            >
              Daha Fazla Göster (+
              {Math.min(50, stats.filteredSessions.length - visibleCount)})
            </button>
            <button
              type="button"
              onClick={() => setVisibleCount(stats.filteredSessions.length)}
              className="rounded-xl bg-[#111317] px-4 py-2 text-xs font-extrabold text-white hover:bg-zinc-800"
            >
              Tümünü Göster ({stats.filteredSessions.length})
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

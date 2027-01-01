"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Loader2, Sparkles } from "lucide-react";
import type { SiteStore } from "@/lib/types";

interface SeoCalendarViewProps {
  store: SiteStore;
  busyTopicId: string | null;
  onGenerateTopic: (topicId: string) => Promise<void>;
  onScheduleTopic: (topicId: string, date: string) => void;
}

const WEEKDAYS = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];

export function SeoCalendarView({
  store,
  busyTopicId,
  onGenerateTopic,
  onScheduleTopic,
}: SeoCalendarViewProps) {
  const [viewMode, setViewMode] = useState<"month" | "list">("month");
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const monthLabel = cursor.toLocaleDateString("tr-TR", {
    month: "long",
    year: "numeric",
  });

  const firstDay = new Date(year, month, 1);
  const startOffset = (firstDay.getDay() + 6) % 7; // Monday = 0
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells: Array<{ dateStr: string | null; day: number | null }> = [];
  for (let i = 0; i < startOffset; i++) {
    cells.push({ dateStr: null, day: null });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    cells.push({ dateStr, day: d });
  }

  const todayStr = new Date().toISOString().slice(0, 10);
  const topicsByDate = new Map<string, typeof store.seoAutopilot.topics>();
  for (const t of store.seoAutopilot.topics) {
    if (t.scheduledDate && (t.status === "queued" || t.status === "pool")) {
      const list = topicsByDate.get(t.scheduledDate) || [];
      list.push(t);
      topicsByDate.set(t.scheduledDate, list);
    }
  }
  const postsByDate = new Map<string, typeof store.posts>();
  for (const p of store.posts) {
    if (p.publishedAt) {
      const list = postsByDate.get(p.publishedAt) || [];
      list.push(p);
      postsByDate.set(p.publishedAt, list);
    }
  }

  const allScheduled = store.seoAutopilot.topics
    .filter((t) => t.status === "queued" || t.status === "pool")
    .sort((a, b) => (a.scheduledDate || "9999").localeCompare(b.scheduledDate || "9999"));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCursor(new Date(year, month - 1, 1))}
            className="rounded-xl border border-zinc-200 p-2 hover:border-[#FF5F00]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="min-w-[140px] text-center text-sm font-extrabold capitalize text-[#111317]">
            {monthLabel}
          </span>
          <button
            type="button"
            onClick={() => setCursor(new Date(year, month + 1, 1))}
            className="rounded-xl border border-zinc-200 p-2 hover:border-[#FF5F00]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              const now = new Date();
              setCursor(new Date(now.getFullYear(), now.getMonth(), 1));
            }}
            className="rounded-xl border border-zinc-200 px-3 py-1.5 text-xs font-bold hover:border-[#FF5F00]"
          >
            Bugün
          </button>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-3 text-[11px] font-bold sm:flex">
            <span className="inline-flex items-center gap-1 text-emerald-700">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
              Yayında
            </span>
            <span className="inline-flex items-center gap-1 text-sky-700">
              <span className="h-2.5 w-2.5 rounded-full bg-sky-500" />
              Planlı
            </span>
            <span className="inline-flex items-center gap-1 text-amber-700">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
              Onay Bekliyor
            </span>
          </div>
          <div className="inline-flex rounded-xl border border-zinc-200 bg-zinc-50 p-1">
            <button
              type="button"
              onClick={() => setViewMode("month")}
              className={`rounded-lg px-3 py-1 text-xs font-bold ${
                viewMode === "month"
                  ? "bg-white text-[#111317] shadow-xs"
                  : "text-zinc-500"
              }`}
            >
              Ay
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`rounded-lg px-3 py-1 text-xs font-bold ${
                viewMode === "list"
                  ? "bg-white text-[#111317] shadow-xs"
                  : "text-zinc-500"
              }`}
            >
              Liste
            </button>
          </div>
        </div>
      </div>

      {viewMode === "month" ? (
        <div className="overflow-x-auto rounded-2xl border border-zinc-200 bg-white shadow-xs">
          <div className="min-w-[700px]">
            <div className="grid grid-cols-7 border-b border-zinc-200 bg-zinc-50">
              {WEEKDAYS.map((wd) => (
                <div
                  key={wd}
                  className="px-3 py-2.5 text-center text-[11px] font-extrabold text-zinc-500 uppercase"
                >
                  {wd}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 divide-x divide-y divide-zinc-100">
              {cells.map((cell, idx) => {
                if (!cell.dateStr || !cell.day) {
                  return (
                    <div
                      key={`empty-${idx}`}
                      className="min-h-[110px] bg-zinc-50/50 p-2"
                    />
                  );
                }
                const dayTopics = topicsByDate.get(cell.dateStr) || [];
                const dayPosts = postsByDate.get(cell.dateStr) || [];
                const isToday = cell.dateStr === todayStr;

                return (
                  <div
                    key={cell.dateStr}
                    className={`min-h-[110px] p-2 ${
                      isToday ? "bg-orange-50/50" : "bg-white"
                    }`}
                  >
                    <span
                      className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-extrabold ${
                        isToday
                          ? "bg-[#FF5F00] text-white"
                          : "text-zinc-700"
                      }`}
                    >
                      {cell.day}
                    </span>

                    <div className="mt-1.5 space-y-1">
                      {dayPosts.map((p) => (
                        <div
                          key={p.id}
                          className={`rounded-lg px-2 py-1 text-[10px] font-bold leading-tight ${
                            p.isPublished
                              ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                              : "bg-amber-50 text-amber-800 border border-amber-200"
                          }`}
                        >
                          {p.title.slice(0, 38)}
                          {p.title.length > 38 ? "..." : ""}
                        </div>
                      ))}

                      {dayTopics.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          disabled={Boolean(busyTopicId)}
                          onClick={() => onGenerateTopic(t.id)}
                          title="Üretmek için tıklayın"
                          className="w-full rounded-lg border border-sky-200 bg-sky-50 px-2 py-1 text-left text-[10px] font-bold leading-tight text-sky-800 hover:border-[#FF5F00]"
                        >
                          {busyTopicId === t.id ? (
                            <span className="inline-flex items-center gap-1">
                              <Loader2 className="h-2.5 w-2.5 animate-spin" />
                              Üretiliyor...
                            </span>
                          ) : (
                            <>
                              {t.title.slice(0, 34)}
                              {t.title.length > 34 ? "..." : ""}
                            </>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-2.5">
          {allScheduled.length === 0 ? (
            <div className="rounded-2xl border border-zinc-200 bg-white p-8 text-center text-xs text-zinc-500">
              Takvimde bekleyen konu bulunmuyor.
            </div>
          ) : (
            allScheduled.map((topic) => (
              <div
                key={topic.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs"
              >
                <div>
                  <p className="text-sm font-extrabold text-[#111317]">
                    {topic.title}
                  </p>
                  <p className="mt-0.5 text-xs text-zinc-500">
                    Kelime: <strong>{topic.focusKeyword}</strong> · {topic.format} ·{" "}
                    {topic.language.toUpperCase()}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="date"
                    value={topic.scheduledDate || ""}
                    onChange={(e) => onScheduleTopic(topic.id, e.target.value)}
                    className="rounded-xl border border-zinc-200 px-2.5 py-1.5 text-xs font-semibold"
                  />
                  <button
                    type="button"
                    disabled={Boolean(busyTopicId)}
                    onClick={() => onGenerateTopic(topic.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#111317] px-3.5 py-2 text-xs font-extrabold text-white hover:bg-[#FF5F00] disabled:opacity-50"
                  >
                    {busyTopicId === topic.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5" />
                    )}
                    <span>Şimdi Üret</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

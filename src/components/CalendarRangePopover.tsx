"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { getMonthGrid, WEEKDAYS } from "@/lib/calendar";
import { formatTurkishDate } from "@/lib/pricing";

interface CalendarRangePopoverProps {
  pickupDate: string;
  returnDate: string;
  todayIso: string;
  calendarStep: "start" | "end";
  visibleMonths: Date[];
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onSelectDay: (iso: string) => void;
  onApplyPreset: (days: number) => void;
  onClose: () => void;
}

export function CalendarRangePopover({
  pickupDate,
  returnDate,
  todayIso,
  calendarStep,
  visibleMonths,
  onPrevMonth,
  onNextMonth,
  onSelectDay,
  onApplyPreset,
  onClose,
}: CalendarRangePopoverProps) {
  return (
    <div className="fixed inset-x-3 top-20 z-50 max-h-[82vh] overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-4 shadow-2xl sm:absolute sm:inset-x-0 sm:top-full sm:mt-2 sm:max-h-none sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 pb-3">
        <div className="flex items-center gap-2 text-xs font-extrabold sm:text-sm">
          <span
            className={`rounded-lg px-2.5 py-1 ${
              calendarStep === "start"
                ? "bg-[#C44200] text-white"
                : "bg-zinc-100 text-zinc-700"
            }`}
          >
            1. Alış: {formatTurkishDate(pickupDate)}
          </span>
          <span className="text-zinc-400">→</span>
          <span
            className={`rounded-lg px-2.5 py-1 ${
              calendarStep === "end"
                ? "bg-[#C44200] text-white"
                : "bg-zinc-100 text-zinc-700"
            }`}
          >
            2. İade: {formatTurkishDate(returnDate)}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => onApplyPreset(2)}
            className="rounded-lg border border-zinc-200 px-2.5 py-1 text-xs font-bold text-zinc-700 hover:border-[#FF5F00] hover:text-[#FF5F00]"
          >
            2 Gün
          </button>
          <button
            type="button"
            onClick={() => onApplyPreset(4)}
            className="rounded-lg border border-zinc-200 px-2.5 py-1 text-xs font-bold text-zinc-700 hover:border-[#FF5F00] hover:text-[#FF5F00]"
          >
            4 Gün (İndirimli)
          </button>
          <button
            type="button"
            onClick={() => onApplyPreset(7)}
            className="rounded-lg border border-zinc-200 px-2.5 py-1 text-xs font-bold text-zinc-700 hover:border-[#FF5F00] hover:text-[#FF5F00]"
          >
            7 Gün
          </button>
          <button
            type="button"
            onClick={onClose}
            className="ml-1 rounded-lg bg-zinc-100 px-2.5 py-1 text-xs font-bold text-zinc-600 hover:bg-zinc-200"
          >
            Kapat
          </button>
        </div>
      </div>

      <div className="mb-3 flex items-center justify-between">
        <button
          type="button"
          onClick={onPrevMonth}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 hover:bg-zinc-100"
          aria-label="Önceki Ay"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="text-xs font-bold text-zinc-500">
          {calendarStep === "start"
            ? "Alış tarihini seçin"
            : "Şimdi iade tarihini seçin"}
        </span>
        <button
          type="button"
          onClick={onNextMonth}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 hover:bg-zinc-100"
          aria-label="Sonraki Ay"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {visibleMonths.map((monthDate, idx) => {
          const title = new Intl.DateTimeFormat("tr-TR", {
            month: "long",
            year: "numeric",
          }).format(monthDate);
          const grid = getMonthGrid(
            monthDate.getFullYear(),
            monthDate.getMonth()
          );

          return (
            <div key={title} className={idx > 0 ? "hidden md:block" : "block"}>
              <p className="mb-2 text-center text-sm font-extrabold capitalize text-[#111317]">
                {title}
              </p>
              <div className="mb-1 grid grid-cols-7 text-center text-[11px] font-bold text-zinc-400">
                {WEEKDAYS.map((wd) => (
                  <div key={wd} className="py-1">
                    {wd}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-0.5">
                {grid.map((cell, cIdx) => {
                  if (!cell) return <div key={`empty-${cIdx}`} />;
                  const isPast = cell.iso < todayIso;
                  const isStart = cell.iso === pickupDate;
                  const isEnd = cell.iso === returnDate;
                  const inRange = cell.iso > pickupDate && cell.iso < returnDate;
                  const isToday = cell.iso === todayIso;

                  return (
                    <button
                      key={cell.iso}
                      type="button"
                      disabled={isPast}
                      onClick={() => onSelectDay(cell.iso)}
                      className={`flex h-10 items-center justify-center rounded-lg text-sm font-semibold transition ${
                        isPast
                          ? "cursor-not-allowed text-zinc-300"
                          : isStart || isEnd
                          ? "bg-[#C44200] font-extrabold text-white shadow-sm"
                          : inRange
                          ? "bg-orange-50 text-[#C44200]"
                          : isToday
                          ? "ring-1 ring-[#FF5F00] text-[#C44200] hover:bg-orange-50"
                          : "text-zinc-800 hover:bg-zinc-100"
                      }`}
                    >
                      {cell.day}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

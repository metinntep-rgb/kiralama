"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Plane,
  Building2,
} from "lucide-react";
import type { PickupLocation } from "@/lib/types";
import { calculateRentalDays, formatTurkishDate } from "@/lib/pricing";

interface SmartCalendarWidgetProps {
  locations: PickupLocation[];
  initialPickup?: string;
  initialReturn?: string;
  initialPickupDate?: string;
  initialPickupTime?: string;
  initialReturnDate?: string;
  initialReturnTime?: string;
  compact?: boolean;
  onSubmitted?: () => void;
}

const WEEKDAYS = ["Pt", "Sa", "Ça", "Pe", "Cu", "Ct", "Pa"];
const TIME_SLOTS = [
  "00:00", "01:00", "02:00", "03:00", "04:00", "05:00", "06:00", "07:00",
  "08:00", "08:30", "09:00", "09:30", "10:00", "10:30", "11:00", "11:30",
  "12:00", "12:30", "13:00", "13:30", "14:00", "14:30", "15:00", "15:30",
  "16:00", "16:30", "17:00", "17:30", "18:00", "18:30", "19:00", "19:30",
  "20:00", "21:00", "22:00", "23:00",
];

function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + days);
  return toIsoDate(d);
}

function getDefaultDates() {
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  const returnDay = new Date(today);
  returnDay.setDate(today.getDate() + 4);
  return {
    todayIso: toIsoDate(today),
    startIso: toIsoDate(tomorrow),
    endIso: toIsoDate(returnDay),
  };
}

function getMonthGrid(year: number, monthIndex: number) {
  const firstDay = new Date(year, monthIndex, 1);
  const startOffset = (firstDay.getDay() + 6) % 7; // Monday = 0
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const cells: Array<{ iso: string; day: number } | null> = [];
  for (let i = 0; i < startOffset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    const dt = new Date(year, monthIndex, d);
    cells.push({ iso: toIsoDate(dt), day: d });
  }
  return cells;
}

export function SmartCalendarWidget({
  locations,
  initialPickup,
  initialReturn,
  initialPickupDate,
  initialPickupTime = "10:00",
  initialReturnDate,
  initialReturnTime = "10:00",
  compact = false,
  onSubmitted,
}: SmartCalendarWidgetProps) {
  const router = useRouter();
  const activeLocations = useMemo(
    () => locations.filter((l) => l.isActive),
    [locations]
  );

  const defaults = useMemo(() => getDefaultDates(), []);

  const [pickupLoc, setPickupLoc] = useState(
    initialPickup || activeLocations[0]?.shortName || "Gaziantep Havalimanı"
  );
  const [sameReturn, setSameReturn] = useState(
    !initialReturn || initialReturn === initialPickup
  );
  const [returnLoc, setReturnLoc] = useState(
    initialReturn || activeLocations[0]?.shortName || "Gaziantep Havalimanı"
  );

  const [pickupDate, setPickupDate] = useState(initialPickupDate || defaults.startIso);
  const [returnDate, setReturnDate] = useState(initialReturnDate || defaults.endIso);
  const [pickupTime, setPickupTime] = useState(initialPickupTime);
  const [returnTime, setReturnTime] = useState(initialReturnTime);

  const [openPopover, setOpenPopover] = useState<
    null | "pickup-loc" | "return-loc" | "calendar"
  >(null);
  const [pickingEnd, setPickingEnd] = useState(false);

  const [monthCursor, setMonthCursor] = useState(() => {
    const base = new Date(`${initialPickupDate || defaults.startIso}T12:00:00`);
    return new Date(base.getFullYear(), base.getMonth(), 1);
  });

  const selectedLocObj =
    activeLocations.find(
      (l) => l.shortName === pickupLoc || l.name === pickupLoc
    ) ?? activeLocations[0];

  const daysCount = calculateRentalDays(
    pickupDate,
    pickupTime,
    returnDate,
    returnTime
  );

  const secondMonth = new Date(
    monthCursor.getFullYear(),
    monthCursor.getMonth() + 1,
    1
  );

  function handleDayClick(iso: string) {
    if (iso < defaults.todayIso) return;
    if (!pickingEnd) {
      setPickupDate(iso);
      if (iso >= returnDate) {
        setReturnDate(addDays(iso, 2));
      }
      setPickingEnd(true);
    } else {
      if (iso < pickupDate) {
        setPickupDate(iso);
        setReturnDate(addDays(iso, 2));
      } else {
        setReturnDate(iso);
        setPickingEnd(false);
        setOpenPopover(null);
      }
    }
  }

  function applyQuickPreset(days: number) {
    const start = pickupDate >= defaults.todayIso ? pickupDate : defaults.startIso;
    setPickupDate(start);
    setReturnDate(addDays(start, days));
    setPickingEnd(false);
    setOpenPopover(null);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setOpenPopover(null);
    const params = new URLSearchParams({
      alis: pickupLoc,
      iade: sameReturn ? pickupLoc : returnLoc,
      alisTarih: pickupDate,
      alisSaat: pickupTime,
      iadeTarih: returnDate,
      iadeSaat: returnTime,
    });
    onSubmitted?.();
    router.push(`/arac-filosu?${params.toString()}`);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={`relative rounded-2xl bg-white text-[#111317] shadow-[0_20px_60px_rgba(0,0,0,0.22)] ring-1 ring-black/5 ${
        compact ? "p-4 sm:p-5" : "p-4 sm:p-6"
      }`}
    >
      {/* Top Location Mode Toggle */}
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-zinc-500">
          <span className="inline-flex h-2 w-2 rounded-full bg-[#FF5F00]" />
          <span>Online ödeme yok · Anında fiyat hesapla &amp; WhatsApp ile ayırt</span>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-zinc-700 select-none">
          <input
            type="checkbox"
            checked={sameReturn}
            onChange={(e) => {
              setSameReturn(e.target.checked);
              if (e.target.checked) setReturnLoc(pickupLoc);
            }}
            className="h-4 w-4 rounded border-zinc-300 accent-[#FF5F00]"
          />
          <span>Aynı noktaya iade</span>
        </label>
      </div>

      {/* Main Responsive Search Grid */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
        {/* Pickup Location */}
        <div
          className={`relative ${
            sameReturn ? "lg:col-span-4" : "lg:col-span-2"
          }`}
        >
          <button
            type="button"
            onClick={() =>
              setOpenPopover(openPopover === "pickup-loc" ? null : "pickup-loc")
            }
            className="flex h-full w-full flex-col justify-center rounded-xl border border-zinc-200 bg-zinc-50/70 px-3.5 py-2.5 text-left transition hover:border-zinc-400 focus:border-[#FF5F00] focus:outline-none"
          >
            <span className="text-[11px] font-bold tracking-wider text-zinc-500 uppercase">
              Alış Noktası
            </span>
            <span className="mt-0.5 flex items-center gap-2 text-sm font-bold text-[#111317]">
              <MapPin className="h-4 w-4 shrink-0 text-[#FF5F00]" />
              <span className="truncate">{pickupLoc}</span>
            </span>
          </button>

          {openPopover === "pickup-loc" && (
            <div className="absolute left-0 top-full z-50 mt-2 w-full min-w-[300px] rounded-2xl border border-zinc-200 bg-white p-2 shadow-2xl sm:w-[420px]">
              <div className="px-2.5 py-1.5 text-[11px] font-bold tracking-wider text-zinc-400 uppercase">
                Gaziantep Teslimat Noktaları
              </div>
              <div className="max-h-72 space-y-1 overflow-y-auto">
                {activeLocations.map((loc) => {
                  const isSelected = loc.shortName === pickupLoc;
                  return (
                    <button
                      key={loc.id}
                      type="button"
                      onClick={() => {
                        setPickupLoc(loc.shortName);
                        if (sameReturn) setReturnLoc(loc.shortName);
                        setOpenPopover(null);
                      }}
                      className={`flex w-full items-start gap-3 rounded-xl p-2.5 text-left transition ${
                        isSelected
                          ? "bg-orange-50 ring-1 ring-[#FF5F00]/40"
                          : "hover:bg-zinc-50"
                      }`}
                    >
                      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-zinc-100 text-[#FF5F00]">
                        {loc.type === "airport" ? (
                          <Plane className="h-4 w-4" />
                        ) : (
                          <Building2 className="h-4 w-4" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-[#111317]">
                            {loc.name}
                          </span>
                          {isSelected && (
                            <Check className="h-4 w-4 shrink-0 text-[#FF5F00]" />
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-zinc-500">
                          {loc.workingHours}
                        </p>
                        <p className="mt-0.5 line-clamp-1 text-[11px] text-zinc-400">
                          {loc.address}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Optional Separate Return Location */}
        {!sameReturn && (
          <div className="relative lg:col-span-2">
            <button
              type="button"
              onClick={() =>
                setOpenPopover(openPopover === "return-loc" ? null : "return-loc")
              }
              className="flex h-full w-full flex-col justify-center rounded-xl border border-zinc-200 bg-zinc-50/70 px-3.5 py-2.5 text-left transition hover:border-zinc-400"
            >
              <span className="text-[11px] font-bold tracking-wider text-zinc-500 uppercase">
                İade Noktası
              </span>
              <span className="mt-0.5 flex items-center gap-2 text-sm font-bold text-[#111317]">
                <MapPin className="h-4 w-4 shrink-0 text-zinc-500" />
                <span className="truncate">{returnLoc}</span>
              </span>
            </button>

            {openPopover === "return-loc" && (
              <div className="absolute left-0 top-full z-50 mt-2 w-full min-w-[280px] rounded-2xl border border-zinc-200 bg-white p-2 shadow-2xl sm:w-[360px]">
                {activeLocations.map((loc) => (
                  <button
                    key={loc.id}
                    type="button"
                    onClick={() => {
                      setReturnLoc(loc.shortName);
                      setOpenPopover(null);
                    }}
                    className="flex w-full items-center justify-between rounded-xl p-2.5 text-left text-sm font-semibold hover:bg-zinc-50"
                  >
                    <span>{loc.name}</span>
                    {returnLoc === loc.shortName && (
                      <Check className="h-4 w-4 text-[#FF5F00]" />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Pickup Date & Time */}
        <div className="grid grid-cols-5 gap-2 lg:col-span-3">
          <button
            type="button"
            onClick={() => {
              setPickingEnd(false);
              setOpenPopover(openPopover === "calendar" ? null : "calendar");
            }}
            className="col-span-3 flex flex-col justify-center rounded-xl border border-zinc-200 bg-zinc-50/70 px-3 py-2.5 text-left transition hover:border-zinc-400"
          >
            <span className="text-[11px] font-bold tracking-wider text-zinc-500 uppercase">
              Alış Tarihi
            </span>
            <span className="mt-0.5 flex items-center gap-1.5 text-sm font-bold text-[#111317]">
              <Calendar className="h-4 w-4 shrink-0 text-[#FF5F00]" />
              <span className="truncate">{formatTurkishDate(pickupDate)}</span>
            </span>
          </button>

          <label className="col-span-2 flex flex-col justify-center rounded-xl border border-zinc-200 bg-zinc-50/70 px-2.5 py-2.5">
            <span className="text-[11px] font-bold tracking-wider text-zinc-500 uppercase">
              Saat
            </span>
            <div className="mt-0.5 flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
              <select
                value={pickupTime}
                onChange={(e) => setPickupTime(e.target.value)}
                aria-label="Alış Saati"
                className="w-full bg-transparent text-sm font-bold text-[#111317] focus:outline-none"
              >
                {TIME_SLOTS.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </div>
          </label>
        </div>

        {/* Return Date & Time */}
        <div className="grid grid-cols-5 gap-2 lg:col-span-3">
          <button
            type="button"
            onClick={() => {
              setPickingEnd(true);
              setOpenPopover(openPopover === "calendar" ? null : "calendar");
            }}
            className="col-span-3 flex flex-col justify-center rounded-xl border border-zinc-200 bg-zinc-50/70 px-3 py-2.5 text-left transition hover:border-zinc-400"
          >
            <span className="text-[11px] font-bold tracking-wider text-zinc-500 uppercase">
              İade Tarihi
            </span>
            <span className="mt-0.5 flex items-center gap-1.5 text-sm font-bold text-[#111317]">
              <Calendar className="h-4 w-4 shrink-0 text-[#FF5F00]" />
              <span className="truncate">{formatTurkishDate(returnDate)}</span>
            </span>
          </button>

          <label className="col-span-2 flex flex-col justify-center rounded-xl border border-zinc-200 bg-zinc-50/70 px-2.5 py-2.5">
            <span className="text-[11px] font-bold tracking-wider text-zinc-500 uppercase">
              Saat
            </span>
            <div className="mt-0.5 flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
              <select
                value={returnTime}
                onChange={(e) => setReturnTime(e.target.value)}
                aria-label="İade Saati"
                className="w-full bg-transparent text-sm font-bold text-[#111317] focus:outline-none"
              >
                {TIME_SLOTS.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </div>
          </label>
        </div>

        {/* Submit CTA */}
        <div className="lg:col-span-2">
          <button
            type="submit"
            className="flex h-full min-h-[54px] w-full items-center justify-center gap-2 rounded-xl bg-[#FF5F00] px-4 py-3 text-sm font-extrabold tracking-wide text-white shadow-lg shadow-[#FF5F00]/25 transition hover:bg-[#E55300] active:scale-[0.99]"
          >
            <span>ARAÇLARI GÖSTER</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Live Station Info & Rental Days Summary */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-2.5 text-xs text-zinc-500">
        <span>
          <strong className="text-[#111317]">{selectedLocObj?.name}:</strong>{" "}
          {selectedLocObj?.workingHours}
        </span>
        <span className="rounded-full bg-orange-50 px-2.5 py-1 font-bold text-[#FF5F00]">
          Seçili Süre: {daysCount} Gün
        </span>
      </div>

      {/* Interactive Dual-Month Calendar Popover */}
      {openPopover === "calendar" && (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 rounded-2xl border border-zinc-200 bg-white p-4 shadow-2xl sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 pb-3">
            <div className="flex items-center gap-2 text-xs font-bold text-[#111317] sm:text-sm">
              <span className="rounded-md bg-[#FF5F00]/10 px-2 py-1 text-[#FF5F00]">
                {pickingEnd ? "2. Adım: İade Tarihini Seçin" : "1. Adım: Alış Tarihini Seçin"}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => applyQuickPreset(2)}
                className="rounded-lg border border-zinc-200 px-2.5 py-1 text-xs font-semibold text-zinc-700 hover:border-[#FF5F00] hover:text-[#FF5F00]"
              >
                2 Gün
              </button>
              <button
                type="button"
                onClick={() => applyQuickPreset(4)}
                className="rounded-lg border border-zinc-200 px-2.5 py-1 text-xs font-semibold text-zinc-700 hover:border-[#FF5F00] hover:text-[#FF5F00]"
              >
                4 Gün (İndirimli)
              </button>
              <button
                type="button"
                onClick={() => applyQuickPreset(7)}
                className="rounded-lg border border-zinc-200 px-2.5 py-1 text-xs font-semibold text-zinc-700 hover:border-[#FF5F00] hover:text-[#FF5F00]"
              >
                1 Hafta
              </button>
              <button
                type="button"
                onClick={() => setOpenPopover(null)}
                className="ml-1 rounded-lg bg-zinc-100 px-2.5 py-1 text-xs font-bold text-zinc-600 hover:bg-zinc-200"
              >
                Kapat
              </button>
            </div>
          </div>

          <div className="mb-3 flex items-center justify-between">
            <button
              type="button"
              onClick={() =>
                setMonthCursor(
                  new Date(monthCursor.getFullYear(), monthCursor.getMonth() - 1, 1)
                )
              }
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 hover:bg-zinc-50"
              aria-label="Önceki Ay"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-xs font-semibold text-zinc-500">
              Alış: <strong>{formatTurkishDate(pickupDate)}</strong> — İade:{" "}
              <strong>{formatTurkishDate(returnDate)}</strong>
            </span>
            <button
              type="button"
              onClick={() =>
                setMonthCursor(
                  new Date(monthCursor.getFullYear(), monthCursor.getMonth() + 1, 1)
                )
              }
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 hover:bg-zinc-50"
              aria-label="Sonraki Ay"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {[monthCursor, secondMonth].map((monthDate, idx) => {
              const title = new Intl.DateTimeFormat("tr-TR", {
                month: "long",
                year: "numeric",
              }).format(monthDate);
              const grid = getMonthGrid(
                monthDate.getFullYear(),
                monthDate.getMonth()
              );

              return (
                <div
                  key={title}
                  className={idx === 1 ? "hidden md:block" : "block"}
                >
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
                  <div className="grid grid-cols-7 gap-1">
                    {grid.map((cell, cIdx) => {
                      if (!cell) return <div key={`empty-${cIdx}`} />;
                      const isPast = cell.iso < defaults.todayIso;
                      const isStart = cell.iso === pickupDate;
                      const isEnd = cell.iso === returnDate;
                      const inRange =
                        cell.iso > pickupDate && cell.iso < returnDate;

                      return (
                        <button
                          key={cell.iso}
                          type="button"
                          disabled={isPast}
                          onClick={() => handleDayClick(cell.iso)}
                          className={`flex h-10 items-center justify-center rounded-lg text-sm font-semibold transition ${
                            isPast
                              ? "cursor-not-allowed text-zinc-300"
                              : isStart || isEnd
                              ? "bg-[#FF5F00] font-extrabold text-white shadow-sm"
                              : inRange
                              ? "bg-orange-50 text-[#FF5F00]"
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
      )}
    </form>
  );
}

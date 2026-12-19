"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  Calendar,
  Check,
  Clock,
  MapPin,
  Navigation,
  Plane,
  Search,
  X,
} from "lucide-react";
import type { PickupLocation } from "@/lib/types";
import {
  addDays,
  DROP_DESTINATIONS,
  getDefaultRentalDates,
  TIME_SLOTS,
} from "@/lib/calendar";
import { calculateRentalDays, formatTurkishDate } from "@/lib/pricing";
import { CalendarRangePopover } from "@/components/CalendarRangePopover";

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
  const rootRef = useRef<HTMLFormElement>(null);

  const activeLocations = useMemo(
    () => locations.filter((l) => l.isActive),
    [locations]
  );

  const defaults = useMemo(() => getDefaultRentalDates(), []);

  const [rentalMode, setRentalMode] = useState<"daily" | "monthly">("daily");
  const [pickupLoc, setPickupLoc] = useState(
    initialPickup || activeLocations[0]?.shortName || "Gaziantep Havalimanı"
  );
  const [sameReturn, setSameReturn] = useState(
    !initialReturn || initialReturn === initialPickup
  );
  const [returnLoc, setReturnLoc] = useState(
    initialReturn || activeLocations[0]?.shortName || "Gaziantep Havalimanı"
  );
  const [locQuery, setLocQuery] = useState("");
  const [returnQuery, setReturnQuery] = useState("");
  const [hoveredLocId, setHoveredLocId] = useState<string>(
    activeLocations[0]?.id || ""
  );

  const [pickupDate, setPickupDate] = useState(
    initialPickupDate || defaults.startIso
  );
  const [returnDate, setReturnDate] = useState(
    initialReturnDate || defaults.endIso
  );
  const [pickupTime, setPickupTime] = useState(initialPickupTime);
  const [returnTime, setReturnTime] = useState(initialReturnTime);

  const [openPopover, setOpenPopover] = useState<
    | null
    | "pickup-loc"
    | "return-loc"
    | "calendar"
    | "pickup-time"
    | "return-time"
  >(null);
  const [calendarStep, setCalendarStep] = useState<"start" | "end">("start");

  const [monthCursor, setMonthCursor] = useState(() => {
    const base = new Date(
      `${initialPickupDate || defaults.startIso}T12:00:00`
    );
    return new Date(base.getFullYear(), base.getMonth(), 1);
  });

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpenPopover(null);
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === "Escape") setOpenPopover(null);
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, []);

  const filteredLocations = useMemo(() => {
    const q = locQuery.trim().toLowerCase();
    if (!q) return activeLocations;
    return activeLocations.filter(
      (l) =>
        l.name.toLowerCase().includes(q) ||
        l.shortName.toLowerCase().includes(q) ||
        l.address.toLowerCase().includes(q)
    );
  }, [activeLocations, locQuery]);

  const filteredDropDestinations = useMemo(() => {
    const q = returnQuery.trim().toLowerCase();
    if (!q) return DROP_DESTINATIONS;
    return DROP_DESTINATIONS.filter((d) => d.label.toLowerCase().includes(q));
  }, [returnQuery]);

  const airportLocations = filteredLocations.filter(
    (l) => l.type === "airport"
  );
  const cityLocations = filteredLocations.filter((l) => l.type !== "airport");

  const selectedLocObj =
    activeLocations.find(
      (l) => l.shortName === pickupLoc || l.name === pickupLoc
    ) ?? activeLocations[0];

  const previewLoc =
    activeLocations.find((l) => l.id === hoveredLocId) ?? selectedLocObj;

  const daysCount = calculateRentalDays(
    pickupDate,
    pickupTime,
    returnDate,
    returnTime
  );

  const visibleMonths = useMemo(() => {
    return [0, 1, 2].map(
      (offset) =>
        new Date(monthCursor.getFullYear(), monthCursor.getMonth() + offset, 1)
    );
  }, [monthCursor]);

  function handleModeChange(mode: "daily" | "monthly") {
    setRentalMode(mode);
    const start = pickupDate >= defaults.todayIso ? pickupDate : defaults.startIso;
    setPickupDate(start);
    setReturnDate(addDays(start, mode === "monthly" ? 30 : 3));
  }

  function handleToggleDifferentReturn() {
    setSameReturn((prev) => {
      const nextSame = !prev;
      if (nextSame) {
        setReturnLoc(pickupLoc);
      } else if (returnLoc === pickupLoc) {
        setReturnLoc("Şanlıurfa Merkez");
      }
      return nextSame;
    });
  }

  function handleDayClick(iso: string) {
    if (iso < defaults.todayIso) return;
    if (calendarStep === "start") {
      setPickupDate(iso);
      if (iso >= returnDate) {
        setReturnDate(addDays(iso, rentalMode === "monthly" ? 30 : 2));
      }
      setCalendarStep("end");
    } else {
      if (iso < pickupDate) {
        setPickupDate(iso);
        setReturnDate(addDays(iso, rentalMode === "monthly" ? 30 : 2));
        setCalendarStep("end");
      } else {
        setReturnDate(iso);
        setCalendarStep("start");
        setOpenPopover(null);
      }
    }
  }

  function applyQuickPreset(days: number) {
    const start =
      pickupDate >= defaults.todayIso ? pickupDate : defaults.startIso;
    setPickupDate(start);
    setReturnDate(addDays(start, days));
    setRentalMode(days >= 28 ? "monthly" : "daily");
    setCalendarStep("start");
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
      ref={rootRef}
      onSubmit={handleSubmit}
      className="relative z-30 rounded-2xl bg-white text-[#111317] shadow-[0_18px_50px_rgba(15,18,24,0.16)] ring-1 ring-black/6"
    >
      {/* Clean Flush Segmented Tabs (Günlük / Aylık) */}
      <div className="grid grid-cols-2 overflow-hidden rounded-t-2xl bg-[#ECEEF2] lg:flex lg:w-fit lg:rounded-br-xl lg:rounded-tr-none">
        <button
          type="button"
          onClick={() => handleModeChange("daily")}
          className={`px-6 py-3.5 text-sm font-extrabold transition ${
            rentalMode === "daily"
              ? "bg-white text-[#111317]"
              : "text-zinc-600 hover:text-[#111317]"
          }`}
        >
          Günlük
        </button>
        <button
          type="button"
          onClick={() => handleModeChange("monthly")}
          className={`px-6 py-3.5 text-sm font-extrabold transition ${
            rentalMode === "monthly"
              ? "bg-white text-[#111317]"
              : "text-zinc-600 hover:text-[#111317]"
          }`}
        >
          Aylık
        </button>
      </div>

      {/* Soft Filled Input Fields */}
      <div className={compact ? "p-4" : "p-4 sm:p-5"}>
        <div className="grid grid-cols-1 gap-2.5 lg:grid-cols-12">
          {/* Pickup Location */}
          <div
            className={`relative ${
              sameReturn ? "lg:col-span-4" : "lg:col-span-2"
            }`}
          >
            <button
              type="button"
              onClick={() =>
                setOpenPopover(
                  openPopover === "pickup-loc" ? null : "pickup-loc"
                )
              }
              className={`flex h-full min-h-[60px] w-full flex-col justify-center rounded-xl px-4 py-2.5 text-left transition ${
                openPopover === "pickup-loc"
                  ? "bg-white ring-2 ring-[#C44200]"
                  : "bg-[#F3F4F6] hover:bg-[#EBEDF0]"
              }`}
            >
              <span className="flex items-center gap-1.5 text-[11px] font-semibold text-zinc-500">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
                <span>Alış Noktası</span>
              </span>
              <span className="mt-0.5 truncate text-[15px] font-bold text-[#111317]">
                {pickupLoc}
              </span>
            </button>

            {openPopover === "pickup-loc" && (
              <div className="fixed inset-x-3 top-24 z-50 rounded-2xl border border-zinc-200 bg-white p-3 shadow-2xl sm:absolute sm:inset-x-auto sm:left-0 sm:top-full sm:mt-2 sm:w-[600px] sm:p-4">
                <div className="mb-3 flex items-center gap-2 rounded-xl bg-[#F3F4F6] px-3 py-2">
                  <Search className="h-4 w-4 text-zinc-500" />
                  <input
                    type="text"
                    value={locQuery}
                    onChange={(e) => setLocQuery(e.target.value)}
                    placeholder="Gaziantep Havalimanı, Şahinbey Ofis, Otogar..."
                    className="w-full bg-transparent text-sm text-[#111317] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setOpenPopover(null)}
                    className="rounded-lg p-1 text-zinc-500 hover:bg-zinc-200 hover:text-zinc-800"
                    aria-label="Kapat"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
                  <div className="max-h-72 space-y-3 overflow-y-auto sm:col-span-7">
                    {airportLocations.length > 0 && (
                      <div>
                        <p className="px-2 pb-1 text-[11px] font-extrabold tracking-wider text-zinc-500 uppercase">
                          Havalimanı
                        </p>
                        <div className="space-y-1">
                          {airportLocations.map((loc) => {
                            const selected = loc.shortName === pickupLoc;
                            return (
                              <button
                                key={loc.id}
                                type="button"
                                onMouseEnter={() => setHoveredLocId(loc.id)}
                                onClick={() => {
                                  setPickupLoc(loc.shortName);
                                  if (sameReturn) setReturnLoc(loc.shortName);
                                  setOpenPopover(null);
                                }}
                                className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition ${
                                  selected
                                    ? "bg-orange-50 text-[#C44200]"
                                    : "hover:bg-zinc-100"
                                }`}
                              >
                                <span className="flex items-center gap-2.5 text-sm font-bold">
                                  <Plane className="h-4 w-4 shrink-0 text-[#FF5F00]" />
                                  <span>{loc.name}</span>
                                </span>
                                {selected && <Check className="h-4 w-4" />}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {cityLocations.length > 0 && (
                      <div>
                        <p className="px-2 pb-1 text-[11px] font-extrabold tracking-wider text-zinc-500 uppercase">
                          Şehir Merkezi &amp; Terminal
                        </p>
                        <div className="space-y-1">
                          {cityLocations.map((loc) => {
                            const selected = loc.shortName === pickupLoc;
                            return (
                              <button
                                key={loc.id}
                                type="button"
                                onMouseEnter={() => setHoveredLocId(loc.id)}
                                onClick={() => {
                                  setPickupLoc(loc.shortName);
                                  if (sameReturn) setReturnLoc(loc.shortName);
                                  setOpenPopover(null);
                                }}
                                className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition ${
                                  selected
                                    ? "bg-orange-50 text-[#C44200]"
                                    : "hover:bg-zinc-100"
                                }`}
                              >
                                <span className="flex items-center gap-2.5 text-sm font-bold">
                                  <Building2 className="h-4 w-4 shrink-0 text-zinc-500" />
                                  <span>{loc.name}</span>
                                </span>
                                {selected && <Check className="h-4 w-4" />}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  {previewLoc && (
                    <div className="hidden rounded-xl border border-zinc-200 bg-zinc-50 p-4 sm:col-span-5 sm:flex sm:flex-col sm:justify-between">
                      <div>
                        <span className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-1 text-[11px] font-extrabold text-[#C44200] ring-1 ring-zinc-200">
                          7/24 Teslimat Noktası
                        </span>
                        <p className="mt-2.5 text-sm font-extrabold text-[#111317]">
                          {previewLoc.name}
                        </p>
                        <p className="mt-1.5 text-xs leading-relaxed text-zinc-600">
                          {previewLoc.address}
                        </p>
                      </div>
                      <div className="mt-4 border-t border-zinc-200 pt-3 text-xs">
                        <p className="font-bold text-[#111317]">
                          Hizmet Saatleri
                        </p>
                        <p className="mt-0.5 font-semibold text-[#C44200]">
                          7/24 Kesintisiz Hizmet
                        </p>
                        <p className="mt-1.5 text-[11px] text-zinc-600">
                          {previewLoc.deliveryNote}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Return / Drop Location (only when toggled ON) */}
          {!sameReturn && (
            <div className="relative lg:col-span-2">
              <button
                type="button"
                onClick={() =>
                  setOpenPopover(
                    openPopover === "return-loc" ? null : "return-loc"
                  )
                }
                className={`flex h-full min-h-[60px] w-full flex-col justify-center rounded-xl px-4 py-2.5 text-left transition ${
                  openPopover === "return-loc"
                    ? "bg-white ring-2 ring-[#C44200]"
                    : "bg-[#F3F4F6] hover:bg-[#EBEDF0]"
                }`}
              >
                <span className="flex items-center gap-1.5 text-[11px] font-semibold text-zinc-500">
                  <Navigation className="h-3.5 w-3.5 shrink-0 text-[#FF5F00]" />
                  <span>İade / Drop Noktası</span>
                </span>
                <span className="mt-0.5 truncate text-[15px] font-bold text-[#111317]">
                  {returnLoc}
                </span>
              </button>

              {openPopover === "return-loc" && (
                <div className="fixed inset-x-3 top-24 z-50 rounded-2xl border border-zinc-200 bg-white p-3 shadow-2xl sm:absolute sm:inset-x-auto sm:left-0 sm:top-full sm:mt-2 sm:w-[400px]">
                  <div className="mb-2 flex items-center gap-2 rounded-xl bg-[#F3F4F6] px-3 py-2">
                    <Search className="h-4 w-4 text-zinc-500" />
                    <input
                      type="text"
                      value={returnQuery}
                      onChange={(e) => setReturnQuery(e.target.value)}
                      placeholder="Şanlıurfa, Adana, Diyarbakır, Mardin..."
                      className="w-full bg-transparent text-xs font-semibold text-[#111317] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setOpenPopover(null)}
                      aria-label="Kapat"
                      className="text-zinc-500 hover:text-zinc-800"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                    <div>
                      <p className="px-2 pb-1 text-[10px] font-extrabold tracking-wider text-zinc-500 uppercase">
                        Gaziantep İçi Noktalar
                      </p>
                      {activeLocations.map((loc) => (
                        <button
                          key={loc.id}
                          type="button"
                          onClick={() => {
                            setReturnLoc(loc.shortName);
                            setOpenPopover(null);
                          }}
                          className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs font-bold hover:bg-zinc-100"
                        >
                          <span>{loc.name}</span>
                          {returnLoc === loc.shortName && (
                            <Check className="h-3.5 w-3.5 text-[#C44200]" />
                          )}
                        </button>
                      ))}
                    </div>

                    <div className="border-t border-zinc-100 pt-2">
                      <p className="px-2 pb-1 text-[10px] font-extrabold tracking-wider text-[#C44200] uppercase">
                        Çevre İller &amp; Havalimanları (Tek Yön Drop)
                      </p>
                      {filteredDropDestinations.map((dest) => (
                        <button
                          key={dest.label}
                          type="button"
                          onClick={() => {
                            setReturnLoc(dest.label);
                            setOpenPopover(null);
                          }}
                          className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs font-bold transition ${
                            returnLoc === dest.label
                              ? "bg-orange-50 text-[#C44200]"
                              : "hover:bg-zinc-100"
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            {dest.type === "airport" ? (
                              <Plane className="h-3.5 w-3.5 text-[#FF5F00]" />
                            ) : (
                              <MapPin className="h-3.5 w-3.5 text-zinc-500" />
                            )}
                            <span>{dest.label}</span>
                          </span>
                          {returnLoc === dest.label && (
                            <Check className="h-3.5 w-3.5 text-[#C44200]" />
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Paired Pickup Date + Pickup Time inside ONE clean soft card */}
          <div className="relative grid grid-cols-2 rounded-xl bg-[#F3F4F6] lg:col-span-3">
            <button
              type="button"
              onClick={() => {
                setCalendarStep("start");
                setOpenPopover(openPopover === "calendar" ? null : "calendar");
              }}
              className={`flex min-h-[60px] flex-col justify-center rounded-l-xl px-4 py-2.5 text-left transition ${
                openPopover === "calendar" && calendarStep === "start"
                  ? "bg-white ring-2 ring-[#C44200]"
                  : "hover:bg-[#EBEDF0]"
              }`}
            >
              <span className="flex items-center gap-1.5 text-[11px] font-semibold text-zinc-500">
                <Calendar className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
                <span>Alış Tarihi</span>
              </span>
              <span className="mt-0.5 truncate text-[15px] font-bold text-[#111317]">
                {formatTurkishDate(pickupDate)}
              </span>
            </button>

            <div className="relative border-l border-zinc-200/80">
              <button
                type="button"
                onClick={() =>
                  setOpenPopover(
                    openPopover === "pickup-time" ? null : "pickup-time"
                  )
                }
                className={`flex h-full min-h-[60px] w-full flex-col justify-center rounded-r-xl px-4 py-2.5 text-left transition ${
                  openPopover === "pickup-time"
                    ? "bg-white ring-2 ring-[#C44200]"
                    : "hover:bg-[#EBEDF0]"
                }`}
              >
                <span className="flex items-center gap-1.5 text-[11px] font-semibold text-zinc-500">
                  <Clock className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
                  <span>Alış Saati</span>
                </span>
                <span className="mt-0.5 text-[15px] font-bold text-[#111317]">
                  {pickupTime}
                </span>
              </button>

              {openPopover === "pickup-time" && (
                <div className="fixed inset-x-4 top-28 z-50 rounded-2xl border border-zinc-200 bg-white p-3 shadow-2xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-64">
                  <p className="mb-2 text-xs font-extrabold text-[#111317]">
                    Alış Saati (7/24 Teslimat)
                  </p>
                  <div className="grid max-h-60 grid-cols-3 gap-1.5 overflow-y-auto">
                    {TIME_SLOTS.map((slot) => (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => {
                          setPickupTime(slot);
                          setOpenPopover(null);
                        }}
                        className={`rounded-lg py-2 text-xs font-bold transition ${
                          pickupTime === slot
                            ? "bg-[#C44200] text-white"
                            : "bg-zinc-50 text-zinc-800 hover:bg-zinc-200"
                        }`}
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Paired Return Date + Return Time inside ONE clean soft card */}
          <div className="relative grid grid-cols-2 rounded-xl bg-[#F3F4F6] lg:col-span-3">
            <button
              type="button"
              onClick={() => {
                setCalendarStep("end");
                setOpenPopover(openPopover === "calendar" ? null : "calendar");
              }}
              className={`flex min-h-[60px] flex-col justify-center rounded-l-xl px-4 py-2.5 text-left transition ${
                openPopover === "calendar" && calendarStep === "end"
                  ? "bg-white ring-2 ring-[#C44200]"
                  : "hover:bg-[#EBEDF0]"
              }`}
            >
              <span className="flex items-center gap-1.5 text-[11px] font-semibold text-zinc-500">
                <Calendar className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
                <span>İade Tarihi</span>
              </span>
              <span className="mt-0.5 truncate text-[15px] font-bold text-[#111317]">
                {formatTurkishDate(returnDate)}
              </span>
            </button>

            <div className="relative border-l border-zinc-200/80">
              <button
                type="button"
                onClick={() =>
                  setOpenPopover(
                    openPopover === "return-time" ? null : "return-time"
                  )
                }
                className={`flex h-full min-h-[60px] w-full flex-col justify-center rounded-r-xl px-4 py-2.5 text-left transition ${
                  openPopover === "return-time"
                    ? "bg-white ring-2 ring-[#C44200]"
                    : "hover:bg-[#EBEDF0]"
                }`}
              >
                <span className="flex items-center gap-1.5 text-[11px] font-semibold text-zinc-500">
                  <Clock className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
                  <span>İade Saati</span>
                </span>
                <span className="mt-0.5 text-[15px] font-bold text-[#111317]">
                  {returnTime}
                </span>
              </button>

              {openPopover === "return-time" && (
                <div className="fixed inset-x-4 top-28 z-50 rounded-2xl border border-zinc-200 bg-white p-3 shadow-2xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-64">
                  <p className="mb-2 text-xs font-extrabold text-[#111317]">
                    İade Saati (7/24)
                  </p>
                  <div className="grid max-h-60 grid-cols-3 gap-1.5 overflow-y-auto">
                    {TIME_SLOTS.map((slot) => (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => {
                          setReturnTime(slot);
                          setOpenPopover(null);
                        }}
                        className={`rounded-lg py-2 text-xs font-bold transition ${
                          returnTime === slot
                            ? "bg-[#C44200] text-white"
                            : "bg-zinc-50 text-zinc-800 hover:bg-zinc-200"
                        }`}
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Primary CTA */}
          <div className="lg:col-span-2">
            <button
              type="submit"
              className="flex h-12 w-full items-center justify-center rounded-xl bg-[#C44200] px-4 text-sm font-extrabold text-white shadow-md shadow-[#C44200]/20 transition hover:bg-[#A63600] active:scale-[0.99] lg:h-full lg:min-h-[60px]"
            >
              <span>Araçları Göster</span>
            </button>
          </div>
        </div>

        {/* Clean iOS-Style Different Return Toggle */}
        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            role="switch"
            aria-checked={!sameReturn}
            onClick={handleToggleDifferentReturn}
            className="inline-flex items-center gap-3 text-left text-xs font-semibold text-zinc-700 sm:text-sm"
          >
            <span
              aria-hidden="true"
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                !sameReturn ? "bg-[#C44200]" : "bg-zinc-200"
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
                  !sameReturn ? "translate-x-5" : "translate-x-0.5"
                }`}
              />
            </span>
            <span>Aracı farklı lokasyona bırakmak istiyorum.</span>
          </button>

          <span className="hidden rounded-full bg-orange-50 px-3 py-1 text-xs font-extrabold text-[#C44200] sm:inline-flex">
            {daysCount} Gün · {selectedLocObj?.shortName || pickupLoc}
          </span>
        </div>
      </div>

      {/* 3-Month Desktop / 1-Month Mobile Calendar */}
      {openPopover === "calendar" && (
        <CalendarRangePopover
          pickupDate={pickupDate}
          returnDate={returnDate}
          todayIso={defaults.todayIso}
          calendarStep={calendarStep}
          visibleMonths={visibleMonths}
          onPrevMonth={() =>
            setMonthCursor(
              new Date(monthCursor.getFullYear(), monthCursor.getMonth() - 1, 1)
            )
          }
          onNextMonth={() =>
            setMonthCursor(
              new Date(monthCursor.getFullYear(), monthCursor.getMonth() + 1, 1)
            )
          }
          onSelectDay={handleDayClick}
          onApplyPreset={applyQuickPreset}
          onClose={() => setOpenPopover(null)}
        />
      )}
    </form>
  );
}

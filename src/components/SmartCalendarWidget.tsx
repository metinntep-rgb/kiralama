"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Navigation,
  Plane,
  Search,
  X,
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
  "00:00", "00:30", "01:00", "01:30", "02:00", "02:30", "03:00", "03:30",
  "04:00", "04:30", "05:00", "05:30", "06:00", "06:30", "07:00", "07:30",
  "08:00", "08:30", "09:00", "09:30", "10:00", "10:30", "11:00", "11:30",
  "12:00", "12:30", "13:00", "13:30", "14:00", "14:30", "15:00", "15:30",
  "16:00", "16:30", "17:00", "17:30", "18:00", "18:30", "19:00", "19:30",
  "20:00", "20:30", "21:00", "21:30", "22:00", "22:30", "23:00", "23:30",
];

const DROP_DESTINATIONS = [
  { label: "Diyarbakır Merkez", type: "city" as const },
  { label: "Diyarbakır Havalimanı", type: "airport" as const },
  { label: "Mardin Merkez", type: "city" as const },
  { label: "Mardin Havalimanı", type: "airport" as const },
  { label: "Şanlıurfa Merkez", type: "city" as const },
  { label: "Şanlıurfa GAP Havalimanı", type: "airport" as const },
  { label: "Kahramanmaraş Merkez", type: "city" as const },
  { label: "Kahramanmaraş Havalimanı", type: "airport" as const },
  { label: "Adana Merkez", type: "city" as const },
  { label: "Çukurova Uluslararası Havalimanı", type: "airport" as const },
  { label: "Kilis Merkez", type: "city" as const },
  { label: "Adıyaman Merkez", type: "city" as const },
  { label: "Adıyaman Havalimanı", type: "airport" as const },
  { label: "Hatay (Antakya / İskenderun)", type: "city" as const },
  { label: "Malatya Merkez", type: "city" as const },
  { label: "Malatya Havalimanı", type: "airport" as const },
  { label: "Osmaniye Merkez", type: "city" as const },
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
  const startOffset = (firstDay.getDay() + 6) % 7;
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
  const rootRef = useRef<HTMLFormElement>(null);

  const activeLocations = useMemo(
    () => locations.filter((l) => l.isActive),
    [locations]
  );

  const defaults = useMemo(() => getDefaultDates(), []);

  const [modeTab, setModeTab] = useState<"rental" | "airport" | "drop">("rental");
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

  const [pickupDate, setPickupDate] = useState(initialPickupDate || defaults.startIso);
  const [returnDate, setReturnDate] = useState(initialReturnDate || defaults.endIso);
  const [pickupTime, setPickupTime] = useState(initialPickupTime);
  const [returnTime, setReturnTime] = useState(initialReturnTime);

  const [openPopover, setOpenPopover] = useState<
    null | "pickup-loc" | "return-loc" | "calendar" | "pickup-time" | "return-time"
  >(null);
  const [calendarStep, setCalendarStep] = useState<"start" | "end">("start");

  const [monthCursor, setMonthCursor] = useState(() => {
    const base = new Date(`${initialPickupDate || defaults.startIso}T12:00:00`);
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

  const airportLocations = filteredLocations.filter((l) => l.type === "airport");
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

  function handleTabChange(tab: "rental" | "airport" | "drop") {
    setModeTab(tab);
    if (tab === "airport") {
      const gzt = activeLocations.find((l) => l.type === "airport");
      if (gzt) {
        setPickupLoc(gzt.shortName);
        if (sameReturn) setReturnLoc(gzt.shortName);
      }
    } else if (tab === "drop") {
      setSameReturn(false);
      if (returnLoc === pickupLoc) {
        setReturnLoc("Diyarbakır Merkez");
      }
    }
  }

  function handleDayClick(iso: string) {
    if (iso < defaults.todayIso) return;
    if (calendarStep === "start") {
      setPickupDate(iso);
      if (iso >= returnDate) {
        setReturnDate(addDays(iso, 2));
      }
      setCalendarStep("end");
    } else {
      if (iso < pickupDate) {
        setPickupDate(iso);
        setReturnDate(addDays(iso, 2));
        setCalendarStep("end");
      } else {
        setReturnDate(iso);
        setCalendarStep("start");
        setOpenPopover(null);
      }
    }
  }

  function applyQuickPreset(days: number) {
    const start = pickupDate >= defaults.todayIso ? pickupDate : defaults.startIso;
    setPickupDate(start);
    setReturnDate(addDays(start, days));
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
      className={`relative z-30 rounded-2xl bg-white text-[#111317] shadow-[0_24px_70px_rgba(0,0,0,0.28)] ring-1 ring-black/5 ${
        compact ? "p-4 sm:p-5" : "p-4 sm:p-6"
      }`}
    >
      {/* Top Mode Tabs */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-2.5">
        <div className="flex items-center gap-5">
          {[
            { id: "rental", label: "Araç Kiralama" },
            { id: "airport", label: "Havalimanı Teslim" },
            { id: "drop", label: "Farklı Şehir / Drop" },
          ].map((tab) => {
            const active = modeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleTabChange(tab.id as "rental" | "airport" | "drop")}
                className={`relative pb-2 text-xs font-extrabold tracking-wide transition sm:text-sm ${
                  active ? "text-[#111317]" : "text-zinc-500 hover:text-[#111317]"
                }`}
              >
                {tab.label}
                {active && (
                  <span className="absolute inset-x-0 -bottom-[11px] h-[3px] rounded-full bg-[#FF5F00]" />
                )}
              </button>
            );
          })}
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
          <span>Alış yerine teslim edilecek</span>
        </label>
      </div>

      {/* Unified Horizontal Search Bar */}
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
              setOpenPopover(openPopover === "pickup-loc" ? null : "pickup-loc")
            }
            className={`flex h-full min-h-[58px] w-full flex-col justify-center rounded-xl border px-3.5 py-2 text-left transition ${
              openPopover === "pickup-loc"
                ? "border-[#FF5F00] bg-white ring-2 ring-[#FF5F00]/20"
                : "border-zinc-300 bg-white hover:border-zinc-400"
            }`}
          >
            <span className="text-[11px] font-bold tracking-wider text-zinc-500 uppercase">
              {sameReturn ? "Alış & İade Noktası" : "Alış Noktası"}
            </span>
            <span className="mt-0.5 flex items-center gap-2 text-sm font-extrabold text-[#111317]">
              <MapPin className="h-4 w-4 shrink-0 text-[#FF5F00]" />
              <span className="truncate">{pickupLoc}</span>
            </span>
          </button>

          {openPopover === "pickup-loc" && (
            <div className="fixed inset-x-3 top-24 z-50 rounded-2xl border border-zinc-200 bg-white p-3 shadow-2xl sm:absolute sm:inset-x-auto sm:left-0 sm:top-full sm:mt-2 sm:w-[640px] sm:p-4">
              <div className="mb-3 flex items-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2">
                <Search className="h-4 w-4 text-zinc-400" />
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
                  className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-200 hover:text-zinc-700"
                  aria-label="Kapat"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
                <div className="max-h-72 space-y-3 overflow-y-auto sm:col-span-7">
                  {airportLocations.length > 0 && (
                    <div>
                      <p className="px-2 pb-1 text-[11px] font-extrabold tracking-wider text-zinc-400 uppercase">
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
                                  ? "bg-orange-50 text-[#FF5F00]"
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
                      <p className="px-2 pb-1 text-[11px] font-extrabold tracking-wider text-zinc-400 uppercase">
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
                                  ? "bg-orange-50 text-[#FF5F00]"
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
                      <span className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-1 text-[11px] font-extrabold text-[#FF5F00] ring-1 ring-zinc-200">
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
                      <p className="font-bold text-[#111317]">Hizmet Saatleri</p>
                      <p className="mt-0.5 font-semibold text-[#FF5F00]">
                        7/24 Kesintisiz Hizmet
                      </p>
                      <p className="mt-1.5 text-[11px] text-zinc-500">
                        {previewLoc.deliveryNote}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Return / Intercity Drop Location */}
        {!sameReturn && (
          <div className="relative lg:col-span-2">
            <button
              type="button"
              onClick={() =>
                setOpenPopover(openPopover === "return-loc" ? null : "return-loc")
              }
              className="flex h-full min-h-[58px] w-full flex-col justify-center rounded-xl border border-zinc-300 bg-white px-3.5 py-2 text-left transition hover:border-zinc-400"
            >
              <span className="text-[11px] font-bold tracking-wider text-zinc-500 uppercase">
                Dönüş / Drop Noktası
              </span>
              <span className="mt-0.5 flex items-center gap-1.5 text-sm font-extrabold text-[#111317]">
                <Navigation className="h-4 w-4 shrink-0 text-[#FF5F00]" />
                <span className="truncate">{returnLoc}</span>
              </span>
            </button>

            {openPopover === "return-loc" && (
              <div className="fixed inset-x-3 top-24 z-50 rounded-2xl border border-zinc-200 bg-white p-3 shadow-2xl sm:absolute sm:inset-x-auto sm:left-0 sm:top-full sm:mt-2 sm:w-[400px]">
                <div className="mb-2 flex items-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2">
                  <Search className="h-4 w-4 text-zinc-400" />
                  <input
                    type="text"
                    value={returnQuery}
                    onChange={(e) => setReturnQuery(e.target.value)}
                    placeholder="Diyarbakır, Mardin, Şanlıurfa, Adana..."
                    className="w-full bg-transparent text-xs font-semibold text-[#111317] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setOpenPopover(null)}
                    className="text-zinc-400 hover:text-zinc-700"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                  <div>
                    <p className="px-2 pb-1 text-[10px] font-extrabold tracking-wider text-zinc-400 uppercase">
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
                          <Check className="h-3.5 w-3.5 text-[#FF5F00]" />
                        )}
                      </button>
                    ))}
                  </div>

                  <div className="border-t border-zinc-100 pt-2">
                    <p className="px-2 pb-1 text-[10px] font-extrabold tracking-wider text-[#FF5F00] uppercase">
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
                            ? "bg-orange-50 text-[#FF5F00]"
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
                          <Check className="h-3.5 w-3.5 text-[#FF5F00]" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Pickup Date & Time */}
        <div className="relative grid grid-cols-5 gap-1.5 lg:col-span-3">
          <button
            type="button"
            onClick={() => {
              setCalendarStep("start");
              setOpenPopover(openPopover === "calendar" ? null : "calendar");
            }}
            className={`col-span-3 flex min-h-[58px] flex-col justify-center rounded-xl border px-3 py-2 text-left transition ${
              openPopover === "calendar" && calendarStep === "start"
                ? "border-[#FF5F00] ring-2 ring-[#FF5F00]/20"
                : "border-zinc-300 bg-white hover:border-zinc-400"
            }`}
          >
            <span className="text-[11px] font-bold tracking-wider text-zinc-500 uppercase">
              Alış Tarihi
            </span>
            <span className="mt-0.5 flex items-center gap-1.5 text-sm font-extrabold text-[#111317]">
              <Calendar className="h-4 w-4 shrink-0 text-[#FF5F00]" />
              <span className="truncate">{formatTurkishDate(pickupDate)}</span>
            </span>
          </button>

          <div className="relative col-span-2">
            <button
              type="button"
              onClick={() =>
                setOpenPopover(openPopover === "pickup-time" ? null : "pickup-time")
              }
              className={`flex h-full min-h-[58px] w-full flex-col justify-center rounded-xl border px-3 py-2 text-left transition ${
                openPopover === "pickup-time"
                  ? "border-[#FF5F00] ring-2 ring-[#FF5F00]/20"
                  : "border-zinc-300 bg-white hover:border-zinc-400"
              }`}
            >
              <span className="text-[11px] font-bold tracking-wider text-zinc-500 uppercase">
                Saat
              </span>
              <span className="mt-0.5 flex items-center gap-1 text-sm font-extrabold text-[#111317]">
                <Clock className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
                <span>{pickupTime}</span>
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
                          ? "bg-[#FF5F00] text-white"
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

        {/* Return Date & Time */}
        <div className="relative grid grid-cols-5 gap-1.5 lg:col-span-3">
          <button
            type="button"
            onClick={() => {
              setCalendarStep("end");
              setOpenPopover(openPopover === "calendar" ? null : "calendar");
            }}
            className={`col-span-3 flex min-h-[58px] flex-col justify-center rounded-xl border px-3 py-2 text-left transition ${
              openPopover === "calendar" && calendarStep === "end"
                ? "border-[#FF5F00] ring-2 ring-[#FF5F00]/20"
                : "border-zinc-300 bg-white hover:border-zinc-400"
            }`}
          >
            <span className="text-[11px] font-bold tracking-wider text-zinc-500 uppercase">
              İade Tarihi
            </span>
            <span className="mt-0.5 flex items-center gap-1.5 text-sm font-extrabold text-[#111317]">
              <Calendar className="h-4 w-4 shrink-0 text-[#FF5F00]" />
              <span className="truncate">{formatTurkishDate(returnDate)}</span>
            </span>
          </button>

          <div className="relative col-span-2">
            <button
              type="button"
              onClick={() =>
                setOpenPopover(openPopover === "return-time" ? null : "return-time")
              }
              className={`flex h-full min-h-[58px] w-full flex-col justify-center rounded-xl border px-3 py-2 text-left transition ${
                openPopover === "return-time"
                  ? "border-[#FF5F00] ring-2 ring-[#FF5F00]/20"
                  : "border-zinc-300 bg-white hover:border-zinc-400"
              }`}
            >
              <span className="text-[11px] font-bold tracking-wider text-zinc-500 uppercase">
                Saat
              </span>
              <span className="mt-0.5 flex items-center gap-1 text-sm font-extrabold text-[#111317]">
                <Clock className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
                <span>{returnTime}</span>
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
                          ? "bg-[#FF5F00] text-white"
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

        {/* Submit CTA */}
        <div className="lg:col-span-2">
          <button
            type="submit"
            className="flex h-full min-h-[58px] w-full items-center justify-center gap-2 rounded-xl bg-[#FF5F00] px-4 py-3 text-sm font-extrabold tracking-wide text-white shadow-lg shadow-[#FF5F00]/25 transition hover:bg-[#E55300] active:scale-[0.99]"
          >
            <span>ARAÇLARI GÖSTER</span>
          </button>
        </div>
      </div>

      {/* Live Station & Duration Summary */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-zinc-500">
        <span>
          <strong className="text-[#111317]">{selectedLocObj?.name}:</strong> 7/24
          Kesintisiz Hizmet
          {!sameReturn && returnLoc !== pickupLoc && (
            <span className="ml-2 font-bold text-[#FF5F00]">
              · Drop: {returnLoc} (Net Drop fiyatı için WhatsApp / Telefon)
            </span>
          )}
        </span>
        <span className="rounded-full bg-orange-50 px-3 py-1 font-extrabold text-[#FF5F00]">
          Kiralama Süresi: {daysCount} Gün
        </span>
      </div>

      {/* 3-Month Desktop / 1-Month Mobile Calendar */}
      {openPopover === "calendar" && (
        <div className="fixed inset-x-3 top-20 z-50 max-h-[82vh] overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-4 shadow-2xl sm:absolute sm:inset-x-0 sm:top-full sm:mt-2 sm:max-h-none sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 pb-3">
            <div className="flex items-center gap-2 text-xs font-extrabold sm:text-sm">
              <span
                className={`rounded-lg px-2.5 py-1 ${
                  calendarStep === "start"
                    ? "bg-[#FF5F00] text-white"
                    : "bg-zinc-100 text-zinc-700"
                }`}
              >
                1. Alış: {formatTurkishDate(pickupDate)}
              </span>
              <span className="text-zinc-400">→</span>
              <span
                className={`rounded-lg px-2.5 py-1 ${
                  calendarStep === "end"
                    ? "bg-[#FF5F00] text-white"
                    : "bg-zinc-100 text-zinc-700"
                }`}
              >
                2. İade: {formatTurkishDate(returnDate)}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => applyQuickPreset(2)}
                className="rounded-lg border border-zinc-200 px-2.5 py-1 text-xs font-bold text-zinc-700 hover:border-[#FF5F00] hover:text-[#FF5F00]"
              >
                2 Gün
              </button>
              <button
                type="button"
                onClick={() => applyQuickPreset(4)}
                className="rounded-lg border border-zinc-200 px-2.5 py-1 text-xs font-bold text-zinc-700 hover:border-[#FF5F00] hover:text-[#FF5F00]"
              >
                4 Gün (İndirimli)
              </button>
              <button
                type="button"
                onClick={() => applyQuickPreset(7)}
                className="rounded-lg border border-zinc-200 px-2.5 py-1 text-xs font-bold text-zinc-700 hover:border-[#FF5F00] hover:text-[#FF5F00]"
              >
                7 Gün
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
              onClick={() =>
                setMonthCursor(
                  new Date(monthCursor.getFullYear(), monthCursor.getMonth() + 1, 1)
                )
              }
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
                <div
                  key={title}
                  className={idx > 0 ? "hidden md:block" : "block"}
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
                  <div className="grid grid-cols-7 gap-0.5">
                    {grid.map((cell, cIdx) => {
                      if (!cell) return <div key={`empty-${cIdx}`} />;
                      const isPast = cell.iso < defaults.todayIso;
                      const isStart = cell.iso === pickupDate;
                      const isEnd = cell.iso === returnDate;
                      const inRange =
                        cell.iso > pickupDate && cell.iso < returnDate;
                      const isToday = cell.iso === defaults.todayIso;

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
                              : isToday
                              ? "ring-1 ring-[#FF5F00] text-[#FF5F00] hover:bg-orange-50"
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

"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Car,
  CheckCircle2,
  Fuel,
  MapPin,
  Navigation,
  Route,
  Sparkles,
} from "lucide-react";
import type { PublicSiteSettings, TransferRoute, Vehicle } from "@/lib/types";
import {
  DEFAULT_FUEL_PRICES,
  PRESET_TRIP_ROUTES,
  calculateTripCost,
} from "@/lib/route-calculator";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";

interface RouteCostCalculatorClientProps {
  vehicles: Vehicle[];
  transfers: TransferRoute[];
  settings: PublicSiteSettings;
}

export function RouteCostCalculatorClient({
  vehicles,
  transfers,
  settings,
}: RouteCostCalculatorClientProps) {
  const availableVehicles = useMemo(
    () =>
      vehicles
        .filter((v) => v.isAvailable)
        .sort((a, b) => a.dailyPrice - b.dailyPrice),
    [vehicles]
  );

  const [selectedRouteId, setSelectedRouteId] = useState<string>("sanliurfa");
  const [customKm, setCustomKm] = useState<number>(150);
  const [roundTrip, setRoundTrip] = useState<boolean>(true);
  const [days, setDays] = useState<number>(3);
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>(
    availableVehicles[0]?.id || ""
  );
  const [customFuelPrice, setCustomFuelPrice] = useState<string>("");

  const activeRoute =
    PRESET_TRIP_ROUTES.find((r) => r.id === selectedRouteId) || null;
  const activeVehicle =
    availableVehicles.find((v) => v.id === selectedVehicleId) ||
    availableVehicles[0];

  const oneWayKm =
    selectedRouteId === "custom" ? Math.max(5, customKm || 5) : activeRoute?.oneWayKm || 150;

  // Match drop & VIP transfer routes from real store data
  const matchingDrop = useMemo(() => {
    if (!activeRoute || activeRoute.id === "gaziantep-ici") return null;
    const key = activeRoute.cityMatch.toLowerCase();
    return (
      transfers.find(
        (t) =>
          t.isActive &&
          t.serviceType === "drop" &&
          t.toCity.toLowerCase().includes(key)
      ) || null
    );
  }, [activeRoute, transfers]);

  const matchingVip = useMemo(() => {
    if (!activeRoute) return null;
    const key = activeRoute.cityMatch.toLowerCase();
    return (
      transfers.find(
        (t) =>
          t.isActive &&
          t.serviceType === "vip-transfer" &&
          t.toCity.toLowerCase().includes(key)
      ) || null
    );
  }, [activeRoute, transfers]);

  const defaultFuelPrice = activeVehicle
    ? DEFAULT_FUEL_PRICES[activeVehicle.fuel]
    : 46;
  const fuelPriceNum =
    customFuelPrice.trim() && Number(customFuelPrice) > 0
      ? Number(customFuelPrice)
      : defaultFuelPrice;

  const result = useMemo(() => {
    if (!activeVehicle) return null;
    return calculateTripCost({
      oneWayKm,
      roundTrip,
      days,
      dailyPrice: activeVehicle.dailyPrice,
      weeklyDailyPrice: activeVehicle.weeklyDailyPrice,
      monthlyDailyPrice: activeVehicle.monthlyDailyPrice,
      category: activeVehicle.category,
      fuel: activeVehicle.fuel,
      fuelPricePerUnit: fuelPriceNum,
      dropFee: matchingDrop?.fee || 0,
    });
  }, [activeVehicle, oneWayKm, roundTrip, days, fuelPriceNum, matchingDrop]);

  const routeLabel =
    selectedRouteId === "custom"
      ? `Özel Rota (${oneWayKm} km)`
      : activeRoute?.label || "Gaziantep Çıkışlı Rota";

  const whatsappUrl = useMemo(() => {
    if (!activeVehicle || !result) return `https://wa.me/${settings.whatsappNumber}`;
    const msg = [
      `Merhaba ${settings.companyName}, rota maliyet hesaplayıcı üzerinden yazıyorum:`,
      `• Rota: ${routeLabel} (${roundTrip ? "Gidiş-Dönüş" : "Tek Yön / Drop"} · ~${result.totalDistanceKm} km)`,
      `• Süre: ${days} gün (${result.tierLabel})`,
      `• Araç: ${activeVehicle.name} (${activeVehicle.transmission} · ${activeVehicle.fuel})`,
      `• Tahmini Kiralama: ${result.rentalTotal.toLocaleString("tr-TR")} ₺`,
      `Müsaitlik ve net fiyat bilgisi alabilir miyim?`,
    ].join("\n");
    return `https://wa.me/${settings.whatsappNumber}?text=${encodeURIComponent(msg)}`;
  }, [activeVehicle, result, settings, routeLabel, roundTrip, days]);

  if (!activeVehicle || !result) {
    return (
      <div className="rounded-3xl border border-zinc-200 bg-white p-8 text-center">
        <p className="text-sm font-bold text-zinc-600">
          Şu an hesaplama için aktif araç bulunmuyor.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left: Inputs */}
      <div className="space-y-6 lg:col-span-7">
        {/* Step 1: Route Picker */}
        <section className="rounded-3xl border border-zinc-200 bg-white p-5 shadow-xs sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-[#111317]">
              <Route className="h-5 w-5 text-[#FF5F00]" />
              <span>1. Rotanızı Seçin</span>
            </h2>
            <button
              type="button"
              onClick={() => setSelectedRouteId("custom")}
              className={`rounded-full px-3 py-1 text-xs font-extrabold transition ${
                selectedRouteId === "custom"
                  ? "bg-[#111317] text-white"
                  : "bg-zinc-100 text-zinc-700 hover:bg-orange-50 hover:text-[#C44200]"
              }`}
            >
              Özel Mesafe (KM)
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {PRESET_TRIP_ROUTES.map((route) => {
              const active = selectedRouteId === route.id;
              return (
                <button
                  key={route.id}
                  type="button"
                  onClick={() => {
                    setSelectedRouteId(route.id);
                    setCustomKm(route.oneWayKm);
                  }}
                  className={`rounded-2xl border p-3.5 text-left transition ${
                    active
                      ? "border-[#FF5F00] bg-orange-50/70 shadow-xs"
                      : "border-zinc-200 bg-zinc-50/50 hover:border-zinc-400"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-extrabold text-[#111317]">
                      {route.label}
                    </span>
                    <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[11px] font-black text-[#C44200]">
                      {route.oneWayKm} km
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-zinc-500">
                    {route.durationText} · {route.highlight}
                  </p>
                </button>
              );
            })}
          </div>

          {selectedRouteId === "custom" && (
            <div className="mt-4 rounded-2xl border border-orange-200 bg-orange-50/50 p-4">
              <label
                htmlFor="custom-km-input"
                className="block text-xs font-extrabold text-[#111317]"
              >
                Tek Yön Mesafe (KM)
              </label>
              <input
                id="custom-km-input"
                type="number"
                min={5}
                max={2500}
                value={customKm}
                onChange={(e) => setCustomKm(Number(e.target.value) || 0)}
                className="mt-1.5 w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm font-bold text-[#111317]"
              />
            </div>
          )}
        </section>

        {/* Step 2: Trip Type, Days & Fuel */}
        <section className="rounded-3xl border border-zinc-200 bg-white p-5 shadow-xs sm:p-6">
          <h2 className="flex items-center gap-2 text-base font-extrabold text-[#111317]">
            <Navigation className="h-5 w-5 text-[#FF5F00]" />
            <span>2. Yolculuk Tipi ve Süre</span>
          </h2>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <span className="block text-xs font-bold text-zinc-600">
                Yolculuk Yönü
              </span>
              <div className="mt-1.5 grid grid-cols-2 gap-1.5 rounded-2xl bg-zinc-100 p-1">
                <button
                  type="button"
                  onClick={() => setRoundTrip(true)}
                  className={`rounded-xl py-2.5 text-xs font-extrabold transition ${
                    roundTrip
                      ? "bg-white text-[#111317] shadow-xs"
                      : "text-zinc-600"
                  }`}
                >
                  Gidiş - Dönüş
                </button>
                <button
                  type="button"
                  onClick={() => setRoundTrip(false)}
                  className={`rounded-xl py-2.5 text-xs font-extrabold transition ${
                    !roundTrip
                      ? "bg-white text-[#C44200] shadow-xs"
                      : "text-zinc-600"
                  }`}
                >
                  Tek Yön (Drop)
                </button>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="trip-days-input"
                  className="text-xs font-bold text-zinc-600"
                >
                  Kiralama Süresi
                </label>
                <span className="rounded-full bg-orange-50 px-2 py-0.5 text-[11px] font-extrabold text-[#C44200]">
                  {result.tierLabel}
                </span>
              </div>
              <div className="mt-1.5 flex items-center gap-3">
                <input
                  id="trip-days-input"
                  type="range"
                  min={1}
                  max={30}
                  value={Math.min(30, days)}
                  onChange={(e) => setDays(Number(e.target.value))}
                  className="h-2 flex-1 accent-[#FF5F00]"
                />
                <input
                  type="number"
                  aria-label="Kiralama gün sayısı"
                  min={1}
                  max={90}
                  value={days}
                  onChange={(e) =>
                    setDays(Math.max(1, Math.min(90, Number(e.target.value) || 1)))
                  }
                  className="w-16 rounded-xl border border-zinc-200 px-2 py-2 text-center text-sm font-black text-[#111317]"
                />
              </div>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 border-t border-zinc-100 pt-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="vehicle-select"
                className="flex items-center gap-1.5 text-xs font-bold text-zinc-600"
              >
                <Car className="h-3.5 w-3.5 text-[#FF5F00]" />
                <span>Araç Seçimi (Güncel Filo)</span>
              </label>
              <select
                id="vehicle-select"
                value={activeVehicle.id}
                onChange={(e) => {
                  setSelectedVehicleId(e.target.value);
                  setCustomFuelPrice("");
                }}
                className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-xs font-extrabold text-[#111317]"
              >
                {availableVehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} · {v.transmission} / {v.fuel} —{" "}
                    {v.dailyPrice.toLocaleString("tr-TR")} ₺/gün
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="fuel-price-input"
                className="flex items-center gap-1.5 text-xs font-bold text-zinc-600"
              >
                <Fuel className="h-3.5 w-3.5 text-[#FF5F00]" />
                <span>
                  Tahmini {activeVehicle.fuel} Fiyatı (₺/{result.fuelUnitLabel})
                </span>
              </label>
              <input
                id="fuel-price-input"
                type="number"
                step="0.5"
                min={1}
                placeholder={`${defaultFuelPrice}`}
                value={customFuelPrice}
                onChange={(e) => setCustomFuelPrice(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-zinc-200 px-3 py-2.5 text-sm font-bold text-[#111317]"
              />
            </div>
          </div>
        </section>
      </div>

      {/* Right: Live Result Card */}
      <aside className="lg:col-span-5">
        <div className="sticky top-24 overflow-hidden rounded-3xl bg-[#111317] text-white shadow-xl">
          <div className="border-b border-zinc-800 p-6">
            <p className="inline-flex items-center gap-1.5 rounded-full bg-[#FF5F00]/20 px-3 py-1 text-[11px] font-extrabold text-[#FFA24D]">
              <Sparkles className="h-3 w-3" />
              Canlı Bütçe Özeti
            </p>
            <h3 className="mt-3 text-lg font-extrabold leading-snug">
              {routeLabel}
            </h3>
            <p className="mt-1 text-xs text-zinc-400">
              {roundTrip ? "Gidiş-Dönüş" : "Tek Yön (Drop)"} · Toplam ~
              <strong className="text-white">
                {result.totalDistanceKm} km
              </strong>{" "}
              · {activeVehicle.name}
            </p>

            <div className="mt-5 rounded-2xl bg-zinc-900/90 p-4 ring-1 ring-white/10">
              <p className="text-xs font-bold text-zinc-400">
                Tahmini Toplam Seyahat Bütçesi
              </p>
              <p className="mt-1 text-4xl font-black tracking-tight text-white">
                {result.grandTotal.toLocaleString("tr-TR")} ₺
              </p>
              <p className="mt-1 text-[11px] text-zinc-400">
                Kiralama + tahmini yakıt dahil · Online ön ödeme yok
              </p>
            </div>
          </div>

          <div className="space-y-3 p-6 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-zinc-300">
                Kiralama ({days} gün ×{" "}
                {result.dailyRate.toLocaleString("tr-TR")} ₺)
              </span>
              <span className="font-extrabold">
                {result.rentalTotal.toLocaleString("tr-TR")} ₺
              </span>
            </div>

            {result.savingsVsDaily > 0 && (
              <div className="flex items-center justify-between rounded-xl bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-300">
                <span>{result.tierLabel} Tasarrufunuz</span>
                <span>
                  -{result.savingsVsDaily.toLocaleString("tr-TR")} ₺
                </span>
              </div>
            )}

            <div className="flex items-center justify-between">
              <span className="text-zinc-300">
                Tahmini Yakıt (~{result.estimatedFuelUnits}{" "}
                {result.fuelUnitLabel} · {result.consumptionPer100Km}/100km)
              </span>
              <span className="font-extrabold">
                ~{result.estimatedFuelCost.toLocaleString("tr-TR")} ₺
              </span>
            </div>

            {!roundTrip && (
              <div className="flex items-center justify-between text-xs">
                <span className="text-zinc-300">
                  Tek Yön Drop Ücreti
                </span>
                <span className="font-bold text-[#FFA24D]">
                  {result.dropFee > 0
                    ? `${result.dropFee.toLocaleString("tr-TR")} ₺`
                    : "WhatsApp'ta net teklif"}
                </span>
              </div>
            )}

            {/* KM Limit Check */}
            <div
              className={`mt-2 flex items-start gap-2 rounded-2xl p-3.5 text-xs ${
                result.extraKm === 0
                  ? "bg-emerald-500/15 text-emerald-200"
                  : "bg-amber-500/20 text-amber-200"
              }`}
            >
              {result.extraKm === 0 ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              ) : (
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              )}
              <div>
                <p className="font-extrabold">
                  {result.extraKm === 0
                    ? `Standart ${result.includedKmLimit.toLocaleString("tr-TR")} KM limitinize uygun!`
                    : `Standart ${result.includedKmLimit.toLocaleString("tr-TR")} KM limitini ~${result.extraKm} km aşıyor.`}
                </p>
                <p className="mt-0.5 opacity-90">
                  {result.extraKm === 0
                    ? "Ek kilometre ücreti çıkmadan rahatça yolculuk yapabilirsiniz."
                    : "WhatsApp'ta ek km paketi veya Tek Yön Drop avantajı talep ederek maliyeti düşürebilirsiniz."}
                </p>
              </div>
            </div>

            {matchingVip && matchingVip.fee > 0 && (
              <div className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900/60 px-3.5 py-2.5 text-xs">
                <span className="inline-flex items-center gap-1.5 text-zinc-300">
                  <MapPin className="h-3.5 w-3.5 text-[#FF5F00]" />
                  <span>Şoförlü VIP Transfer Alternatifi:</span>
                </span>
                <span className="font-black text-white">
                  {matchingVip.fee.toLocaleString("tr-TR")} ₺
                </span>
              </div>
            )}

            <div className="space-y-2.5 pt-2">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#16A34A] px-5 py-3.5 text-sm font-extrabold text-white transition hover:bg-[#15803D]"
              >
                <WhatsAppIcon className="h-5 w-5" />
                <span>WhatsApp ile Net Fiyat Al</span>
              </a>
              <Link
                href={`/arac/${activeVehicle.slug}`}
                className="flex w-full items-center justify-center gap-1.5 rounded-2xl border border-zinc-700 px-5 py-3 text-xs font-extrabold text-zinc-200 transition hover:border-[#FF5F00] hover:text-white"
              >
                <span>{activeVehicle.name} Detaylarını Gör</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}

"use client";

import { useMemo, useState } from "react";
import { Calendar, ChevronDown, ChevronUp, SlidersHorizontal } from "lucide-react";
import type { PickupLocation, PublicSiteSettings, Vehicle } from "@/lib/types";
import {
  calculateRentalDays,
  formatTurkishDate,
  getEffectiveDailyRate,
  type RentalQuery,
} from "@/lib/pricing";
import { SmartCalendarWidget } from "@/components/SmartCalendarWidget";
import { VehicleCard } from "@/components/VehicleCard";

interface FleetCatalogClientProps {
  vehicles: Vehicle[];
  locations: PickupLocation[];
  settings: PublicSiteSettings;
  initialQuery: RentalQuery;
}

const CATEGORIES = [
  "Tümü",
  "Ekonomik",
  "Orta Sınıf",
  "Üst Sınıf",
  "SUV",
  "Ticari / MPV",
  "Lüks",
] as const;

export function FleetCatalogClient({
  vehicles,
  locations,
  settings,
  initialQuery,
}: FleetCatalogClientProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("Tümü");
  const [automaticOnly, setAutomaticOnly] = useState(false);
  const [fuelFilter, setFuelFilter] = useState<string>("Tümü");
  const [sortBy, setSortBy] = useState<"order" | "price_asc" | "price_desc">("order");
  const [showCalendarEdit, setShowCalendarEdit] = useState(false);

  const hasDateRange = Boolean(initialQuery.pickupDate && initialQuery.returnDate);
  const rentalDays = calculateRentalDays(
    initialQuery.pickupDate,
    initialQuery.pickupTime,
    initialQuery.returnDate,
    initialQuery.returnTime
  );

  const availableVehicles = useMemo(
    () => vehicles.filter((v) => v.isAvailable),
    [vehicles]
  );

  const visibleCategories = useMemo(() => {
    const present = new Set(availableVehicles.map((v) => v.category));
    return CATEGORIES.filter((cat) => cat === "Tümü" || present.has(cat));
  }, [availableVehicles]);

  const filtered = useMemo(() => {
    const list = availableVehicles.filter((v) => {
      if (selectedCategory !== "Tümü" && v.category !== selectedCategory) return false;
      if (automaticOnly && v.transmission !== "Otomatik") return false;
      if (fuelFilter !== "Tümü" && v.fuel !== fuelFilter) return false;
      return true;
    });

    if (sortBy === "price_asc") {
      return [...list].sort(
        (a, b) =>
          getEffectiveDailyRate(a, rentalDays) - getEffectiveDailyRate(b, rentalDays)
      );
    }
    if (sortBy === "price_desc") {
      return [...list].sort(
        (a, b) =>
          getEffectiveDailyRate(b, rentalDays) - getEffectiveDailyRate(a, rentalDays)
      );
    }
    return [...list].sort((a, b) => {
      if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
      return a.sortOrder - b.sortOrder;
    });
  }, [availableVehicles, selectedCategory, automaticOnly, fuelFilter, sortBy, rentalDays]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 sm:py-8 lg:px-8">
      {/* Pinned Search Summary Bar */}
      <div className="rounded-2xl border border-zinc-800 bg-[#111317] p-3.5 text-white shadow-sm sm:p-5">
        <div className="flex flex-col justify-between gap-2.5 sm:gap-4 md:flex-row md:items-center">
          <div>
            <p className="text-xs font-bold tracking-wider text-[#FF5F00] uppercase">
              Seçili Kiralama Planı
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-semibold sm:text-base">
              <span>{initialQuery.pickupLocation || "Gaziantep Havalimanı"}</span>
              {initialQuery.returnLocation &&
                initialQuery.returnLocation !== initialQuery.pickupLocation && (
                  <span className="text-[#FF5F00]">
                    → İade: {initialQuery.returnLocation}
                  </span>
                )}
              {hasDateRange ? (
                <span className="inline-flex items-center gap-1.5 text-zinc-300">
                  <Calendar className="h-4 w-4 text-[#FF5F00]" />
                  {formatTurkishDate(initialQuery.pickupDate)}{" "}
                  {initialQuery.pickupTime || "10:00"} →{" "}
                  {formatTurkishDate(initialQuery.returnDate)}{" "}
                  {initialQuery.returnTime || "10:00"}
                  <span className="rounded-full bg-[#C44200] px-2.5 py-0.5 text-xs font-extrabold text-white">
                    {rentalDays} Gün
                  </span>
                </span>
              ) : (
                <span className="text-zinc-400">
                  Günlük standart fiyatlar · Tarih seçip toplam tutarı görün
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowCalendarEdit((prev) => !prev)}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-white/20"
          >
            <span>Tarih / Nokta Değiştir</span>
            {showCalendarEdit ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </button>
        </div>

        {showCalendarEdit && (
          <div className="mt-4">
            <SmartCalendarWidget
              locations={locations}
              initialPickup={initialQuery.pickupLocation}
              initialReturn={initialQuery.returnLocation}
              initialPickupDate={initialQuery.pickupDate}
              initialPickupTime={initialQuery.pickupTime}
              initialReturnDate={initialQuery.returnDate}
              initialReturnTime={initialQuery.returnTime}
              compact
              onSubmitted={() => setShowCalendarEdit(false)}
            />
          </div>
        )}
      </div>

      {/* Category & Filter Strip */}
      <div className="mt-4 flex flex-col gap-2.5 sm:mt-6 sm:gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
          {visibleCategories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition sm:text-sm ${
                  active
                    ? "bg-[#111317] text-white"
                    : "border border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-bold text-zinc-800 select-none">
            <input
              type="checkbox"
              checked={automaticOnly}
              onChange={(e) => setAutomaticOnly(e.target.checked)}
              className="h-4 w-4 accent-[#FF5F00]"
            />
            <span>Sadece Otomatik</span>
          </label>

          <select
            value={fuelFilter}
            onChange={(e) => setFuelFilter(e.target.value)}
            aria-label="Yakıt Türü"
            className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-bold text-zinc-800 focus:border-[#FF5F00] focus:outline-none"
          >
            <option value="Tümü">Tüm Yakıtlar</option>
            <option value="Dizel">Dizel</option>
            <option value="Benzin">Benzin</option>
            <option value="Hibrit">Hibrit</option>
          </select>

          <div className="flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-bold text-zinc-800">
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#FF5F00]" />
            <select
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as "order" | "price_asc" | "price_desc")
              }
              aria-label="Sıralama"
              className="bg-transparent focus:outline-none"
            >
              <option value="order">Önerilen Sıra</option>
              <option value="price_asc">Fiyat: Artan</option>
              <option value="price_desc">Fiyat: Azalan</option>
            </select>
          </div>
        </div>
      </div>

      {/* Results Count */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs font-semibold text-zinc-600 sm:mt-4">
        <span>{filtered.length} araç listeleniyor</span>
        <span>Ön Ödeme Yok · Ücretsiz Bebek Koltuğu &amp; Ek Sürücü</span>
      </div>

      {/* Responsive Fleet Cards with Rezervasyon Yap */}
      <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((vehicle) => (
          <VehicleCard
            key={vehicle.id}
            vehicle={vehicle}
            locations={locations}
            settings={settings}
            query={initialQuery}
          />
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="mt-8 rounded-2xl border border-dashed border-zinc-300 bg-white p-10 text-center">
          <p className="text-base font-bold text-[#111317]">
            Seçtiğiniz filtrelere uygun araç bulunamadı.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory("Tümü");
              setAutomaticOnly(false);
              setFuelFilter("Tümü");
            }}
            className="mt-3 rounded-xl bg-[#C44200] px-5 py-2.5 text-sm font-bold text-white"
          >
            Filtreleri Temizle
          </button>
        </div>
      )}
    </div>
  );
}

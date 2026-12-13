"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Calendar,
  Fuel,
  Gauge,
  MessageCircle,
  Phone,
  SlidersHorizontal,
  Users,
  Briefcase,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import type { PickupLocation, SiteSettings, Vehicle } from "@/lib/types";
import {
  buildWhatsAppVehicleUrl,
  calculateRentalDays,
  formatTRY,
  formatTurkishDate,
  getEffectiveDailyRate,
  type RentalQuery,
} from "@/lib/pricing";
import { SmartCalendarWidget } from "@/components/SmartCalendarWidget";

interface FleetCatalogClientProps {
  vehicles: Vehicle[];
  locations: PickupLocation[];
  settings: SiteSettings;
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

  const filtered = useMemo(() => {
    const list = vehicles.filter((v) => {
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
    return [...list].sort((a, b) => a.sortOrder - b.sortOrder);
  }, [vehicles, selectedCategory, automaticOnly, fuelFilter, sortBy, rentalDays]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      {/* Pinned Search Summary Bar */}
      <div className="rounded-2xl border border-zinc-200 bg-[#111317] p-4 text-white shadow-sm sm:p-5">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="text-xs font-bold tracking-wider text-[#FF5F00] uppercase">
              Seçili Kiralama Planı
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-semibold sm:text-base">
              <span>{initialQuery.pickupLocation || "Gaziantep Havalimanı"}</span>
              {hasDateRange ? (
                <span className="inline-flex items-center gap-1.5 text-zinc-300">
                  <Calendar className="h-4 w-4 text-[#FF5F00]" />
                  {formatTurkishDate(initialQuery.pickupDate)}{" "}
                  {initialQuery.pickupTime || "10:00"} →{" "}
                  {formatTurkishDate(initialQuery.returnDate)}{" "}
                  {initialQuery.returnTime || "10:00"}
                  <span className="rounded-full bg-[#FF5F00] px-2.5 py-0.5 text-xs font-extrabold text-white">
                    {rentalDays} Gün
                  </span>
                </span>
              ) : (
                <span className="text-zinc-400">
                  Günlük standart fiyatlar gösteriliyor · Tarih seçip toplam fiyatı görün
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
      <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
          {CATEGORIES.map((cat) => {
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
      <div className="mt-4 flex items-center justify-between text-xs font-semibold text-zinc-500">
        <span>{filtered.length} araç listeleniyor</span>
        <span>Fiyatlarımıza KDV ve temel yol yardım dahildir</span>
      </div>

      {/* Responsive Fleet Cards */}
      <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((vehicle) => {
          const daily = getEffectiveDailyRate(vehicle, rentalDays);
          const total = daily * rentalDays;
          const waHref = buildWhatsAppVehicleUrl(
            settings.whatsappNumber,
            vehicle,
            initialQuery
          );

          return (
            <article
              key={vehicle.id}
              className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-lg"
            >
              <div>
                <div className="flex items-start justify-between gap-2 px-5 pt-5">
                  <div>
                    <span className="inline-block rounded-md bg-orange-50 px-2.5 py-0.5 text-[11px] font-extrabold text-[#FF5F00]">
                      {vehicle.category}
                    </span>
                    <h2 className="mt-1.5 text-lg font-extrabold text-[#111317]">
                      <Link
                        href={`/arac/${vehicle.slug}`}
                        className="hover:text-[#FF5F00]"
                      >
                        {vehicle.name}
                      </Link>
                    </h2>
                    <p className="text-xs text-zinc-500">veya benzeri sınıf araç</p>
                  </div>

                  {!vehicle.isAvailable && (
                    <span className="rounded-md bg-zinc-100 px-2 py-1 text-[11px] font-bold text-zinc-600">
                      Sorunuz
                    </span>
                  )}
                </div>

                <Link
                  href={`/arac/${vehicle.slug}`}
                  className="relative mt-2 block aspect-[16/10] w-full bg-[#F8FAFC]"
                >
                  <Image
                    src={vehicle.imageUrl}
                    alt={`${vehicle.name} Gaziantep Kiralık Araç`}
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    className="object-contain p-3 transition duration-300 group-hover:scale-[1.03]"
                  />
                </Link>

                {/* Specs Pills */}
                <div className="grid grid-cols-4 gap-1.5 border-y border-zinc-100 bg-zinc-50/70 px-4 py-2.5 text-[11px] font-semibold text-zinc-700">
                  <div className="flex items-center gap-1">
                    <Gauge className="h-3.5 w-3.5 text-[#FF5F00]" />
                    <span className="truncate">{vehicle.transmission}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Fuel className="h-3.5 w-3.5 text-[#FF5F00]" />
                    <span className="truncate">{vehicle.fuel}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Users className="h-3.5 w-3.5 text-[#FF5F00]" />
                    <span>{vehicle.seats} Kişi</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Briefcase className="h-3.5 w-3.5 text-[#FF5F00]" />
                    <span>{vehicle.luggage} Valiz</span>
                  </div>
                </div>
              </div>

              {/* Price & Zero-Friction Contact CTAs */}
              <div className="p-5">
                <div className="flex items-end justify-between">
                  <div>
                    <p className="text-xs font-medium text-zinc-500">
                      {rentalDays >= 4
                        ? `${rentalDays} Günlük İndirimli Tarife`
                        : "Günlük Kiralama"}
                    </p>
                    <p className="text-2xl font-extrabold text-[#111317]">
                      {formatTRY(daily)}
                      <span className="text-xs font-semibold text-zinc-500">
                        {" "}
                        / gün
                      </span>
                    </p>
                  </div>

                  {hasDateRange && (
                    <div className="text-right">
                      <p className="text-[11px] font-semibold text-zinc-500">
                        {rentalDays} Gün Toplam
                      </p>
                      <p className="text-base font-extrabold text-[#FF5F00]">
                        {formatTRY(total)}
                      </p>
                    </div>
                  )}
                </div>

                <div className="mt-4 grid grid-cols-5 gap-2">
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="col-span-3 flex h-11 items-center justify-center gap-1.5 rounded-xl bg-[#16A34A] px-3 text-xs font-extrabold text-white transition hover:bg-[#15803D]"
                  >
                    <MessageCircle className="h-4 w-4 shrink-0" />
                    <span>WhatsApp Müsaitlik</span>
                  </a>
                  <a
                    href={`tel:+${settings.phoneRaw}`}
                    className="col-span-2 flex h-11 items-center justify-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-2 text-xs font-extrabold text-[#111317] transition hover:border-[#FF5F00] hover:text-[#FF5F00]"
                  >
                    <Phone className="h-3.5 w-3.5 shrink-0 text-[#FF5F00]" />
                    <span>Hemen Ara</span>
                  </a>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="mt-8 rounded-2xl border border-dashed border-zinc-300 bg-zinc-50 p-10 text-center">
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
            className="mt-3 rounded-xl bg-[#FF5F00] px-5 py-2.5 text-sm font-bold text-white"
          >
            Filtreleri Temizle
          </button>
        </div>
      )}
    </div>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import { SafeImage } from "@/components/SafeImage";
import { Briefcase, CalendarCheck, CheckCircle2, Fuel, Gauge, Phone, Users } from "lucide-react";
import type { PickupLocation, PublicSiteSettings, Vehicle } from "@/lib/types";
import {
  calculateRentalDays,
  formatTRY,
  getEffectiveDailyRate,
  type RentalQuery,
} from "@/lib/pricing";
import { VehicleReserveModal } from "@/components/VehicleReserveModal";

interface VehicleCardProps {
  vehicle: Vehicle;
  locations: PickupLocation[];
  settings: PublicSiteSettings;
  query?: RentalQuery;
}

export function VehicleCard({
  vehicle,
  locations,
  settings,
  query = {},
}: VehicleCardProps) {
  const [modalOpen, setModalOpen] = useState(false);

  const hasDateRange = Boolean(query.pickupDate && query.returnDate);
  const rentalDays = calculateRentalDays(
    query.pickupDate,
    query.pickupTime,
    query.returnDate,
    query.returnTime
  );
  const daily = getEffectiveDailyRate(vehicle, rentalDays);
  const total = daily * rentalDays;

  return (
    <>
      <article className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-zinc-200/90 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-lg">
        <div>
          <div className="flex items-start justify-between gap-2 px-5 pt-5">
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-block rounded-md bg-orange-50 px-2.5 py-0.5 text-[11px] font-extrabold text-[#C44200]">
                  {vehicle.category}
                </span>
                {vehicle.isFeatured && (
                  <span className="inline-block rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-extrabold text-[#15803D]">
                    Hemen Teslim
                  </span>
                )}
              </div>
              <h3 className="mt-1.5 text-lg font-extrabold text-[#111317]">
                <Link
                  href={`/arac/${vehicle.slug}`}
                  className="hover:text-[#FF5F00]"
                >
                  {vehicle.name}
                </Link>
              </h3>
              <p className="text-xs text-zinc-500">veya benzeri sınıf araç</p>
            </div>

            <div className="text-right">
              <p className="text-xl font-extrabold text-[#111317]">
                {formatTRY(daily)}
              </p>
              <p className="text-[11px] font-medium text-zinc-500">
                {rentalDays >= 4 ? `${rentalDays} gün tarifesi` : "/ gün"}
              </p>
            </div>
          </div>

          <Link
            href={`/arac/${vehicle.slug}`}
            className="relative mt-2 block aspect-[16/10] w-full bg-white"
          >
            <SafeImage
              src={vehicle.imageUrl}
              alt={`${vehicle.name} Gaziantep Kiralık Araç`}
              fill
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
              className="object-contain px-4 py-2 transition duration-300 group-hover:scale-[1.03]"
            />
          </Link>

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

          <div className="flex items-center justify-between gap-2 border-b border-zinc-100 bg-white px-4 py-2 text-[11px] font-bold text-zinc-600">
            <span className="inline-flex items-center gap-1 text-[#15803D]">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              <span>Ön Ödeme Yok</span>
            </span>
            <span className="truncate text-zinc-500">
              200 km/gün · {Math.max(23, vehicle.minAge || 23)}+ Yaş
            </span>
          </div>
        </div>

        <div className="p-4 sm:p-5">
          {hasDateRange && (
            <div className="mb-3 flex items-center justify-between rounded-xl bg-orange-50/80 px-3 py-2 text-xs">
              <span className="font-semibold text-zinc-700">
                {rentalDays} Günlük Toplam
              </span>
              <span className="text-sm font-extrabold text-[#C44200]">
                {formatTRY(total)}
              </span>
            </div>
          )}

          <div className="grid grid-cols-5 gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="col-span-3 flex h-11 items-center justify-center gap-1.5 rounded-xl bg-[#C44200] px-3 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#A63600]"
            >
              <CalendarCheck className="h-4 w-4 shrink-0" />
              <span>Rezervasyon Yap</span>
            </button>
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

      {modalOpen && (
        <VehicleReserveModal
          vehicle={vehicle}
          locations={locations}
          settings={settings}
          initialQuery={query}
          onClose={() => setModalOpen(false)}
        />
      )}
    </>
  );
}

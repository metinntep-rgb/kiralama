"use client";

import { useState } from "react";
import { SafeImage } from "@/components/SafeImage";
import { Calendar, MapPin, Phone, ShieldCheck, X } from "lucide-react";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";
import { InsurancePackageSelector } from "@/components/InsurancePackageSelector";
import {
  DEFAULT_INSURANCE_PACKAGE_ID,
  type InsurancePackageId,
} from "@/lib/insurance-packages";
import type { PickupLocation, PublicSiteSettings, Vehicle } from "@/lib/types";
import { toLocalIsoDate } from "@/lib/calendar";
import {
  buildWhatsAppVehicleUrl,
  calculateRentalDays,
  formatTRY,
  formatTurkishDate,
  getEffectiveDailyRate,
  type RentalQuery,
} from "@/lib/pricing";

interface VehicleReserveModalProps {
  vehicle: Vehicle;
  locations: PickupLocation[];
  settings: PublicSiteSettings;
  initialQuery: RentalQuery;
  onClose: () => void;
}

export function VehicleReserveModal({
  vehicle,
  locations,
  settings,
  initialQuery,
  onClose,
}: VehicleReserveModalProps) {
  const activeLocs = locations.filter((l) => l.isActive);
  const today = new Date();
  const todayStr = toLocalIsoDate(today);
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  const defaultEnd = new Date(today);
  defaultEnd.setDate(today.getDate() + 4);

  const [pickupLocation, setPickupLocation] = useState(
    initialQuery.pickupLocation || activeLocs[0]?.shortName || "Gaziantep Havalimanı"
  );
  const [pickupDate, setPickupDate] = useState(
    initialQuery.pickupDate || toLocalIsoDate(tomorrow)
  );
  const [returnDate, setReturnDate] = useState(
    initialQuery.returnDate || toLocalIsoDate(defaultEnd)
  );
  const [insurancePackage, setInsurancePackage] = useState<InsurancePackageId>(
    initialQuery.insurancePackage || DEFAULT_INSURANCE_PACKAGE_ID
  );
  const [customerNote, setCustomerNote] = useState("");

  const days = calculateRentalDays(
    pickupDate,
    initialQuery.pickupTime || "10:00",
    returnDate,
    initialQuery.returnTime || "10:00"
  );
  const daily = getEffectiveDailyRate(vehicle, days);
  const total = daily * days;

  const baseWa = buildWhatsAppVehicleUrl(settings.whatsappNumber, vehicle, {
    pickupLocation,
    returnLocation: initialQuery.returnLocation || pickupLocation,
    pickupDate,
    pickupTime: initialQuery.pickupTime || "10:00",
    returnDate,
    returnTime: initialQuery.returnTime || "10:00",
    insurancePackage,
  });

  const finalWaUrl = customerNote.trim()
    ? `${baseWa}${encodeURIComponent(`\n• Not / Uçuş Kodu: ${customerNote.trim()}`)}`
    : baseWa;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:max-h-[90vh] sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-zinc-200 bg-[#111317] px-5 py-4 text-white">
          <div>
            <p className="text-[11px] font-bold tracking-wider text-[#FF5F00] uppercase">
              Hızlı Rezervasyon Talebi
            </p>
            <h3 className="text-lg font-extrabold">{vehicle.name}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"
            aria-label="Kapat"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
          <div className="flex items-center gap-4 rounded-2xl border border-zinc-200 bg-zinc-50 p-3">
            <div className="relative h-16 w-24 shrink-0 rounded-xl bg-white">
              <SafeImage
                src={vehicle.imageUrl}
                alt={vehicle.name}
                fill
                sizes="96px"
                className="object-contain p-1"
              />
            </div>
            <div>
              <p className="text-xs font-bold text-[#C44200]">{vehicle.category}</p>
              <p className="text-sm font-extrabold text-[#111317]">
                {vehicle.transmission} · {vehicle.fuel} · {vehicle.seats} Kişi
              </p>
              <p className="mt-0.5 text-xs font-semibold text-zinc-600">
                Günlük: {formatTRY(daily)} ·{" "}
                <span className="font-extrabold text-[#111317]">
                  {days} Gün Toplam: {formatTRY(total)}
                </span>
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <label className="flex items-center gap-1.5 text-xs font-bold text-zinc-700">
                <MapPin className="h-3.5 w-3.5 text-[#FF5F00]" />
                <span>Teslim Alma Noktası</span>
              </label>
              <select
                value={pickupLocation}
                onChange={(e) => setPickupLocation(e.target.value)}
                className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2.5 text-sm font-semibold focus:border-[#FF5F00] focus:outline-none"
              >
                {activeLocs.map((loc) => (
                  <option key={loc.id} value={loc.shortName}>
                    {loc.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="min-w-0">
                <label
                  htmlFor="reserve-pickup-date"
                  className="flex items-center gap-1.5 text-xs font-bold text-zinc-700"
                >
                  <Calendar className="h-3.5 w-3.5 shrink-0 text-[#FF5F00]" />
                  <span className="truncate">Alış Tarihi</span>
                </label>
                <div className="relative mt-1 flex h-11 w-full min-w-0 items-center justify-between gap-2 overflow-hidden rounded-xl border border-zinc-200 bg-white px-3 text-sm font-semibold text-[#111317] transition focus-within:border-[#FF5F00] focus-within:ring-2 focus-within:ring-[#FF5F00]/15">
                  <span className="truncate">{formatTurkishDate(pickupDate)}</span>
                  <Calendar className="h-4 w-4 shrink-0 text-zinc-400" aria-hidden="true" />
                  <input
                    id="reserve-pickup-date"
                    type="date"
                    value={pickupDate}
                    min={todayStr}
                    onClick={(e) => {
                      if (window.matchMedia("(pointer: fine)").matches) {
                        try {
                          e.currentTarget.showPicker?.();
                        } catch {}
                      }
                    }}
                    onChange={(e) => {
                      const raw = e.target.value;
                      const nextPickup = raw || todayStr;
                      if (!raw) {
                        e.currentTarget.value = todayStr;
                      }
                      setPickupDate(nextPickup);
                      if (returnDate <= nextPickup) {
                        const nextReturn = new Date(`${nextPickup}T12:00:00`);
                        nextReturn.setDate(nextReturn.getDate() + 1);
                        setReturnDate(toLocalIsoDate(nextReturn));
                      }
                    }}
                    onBlur={(e) => {
                      if (!e.currentTarget.value) {
                        e.currentTarget.value = todayStr;
                        setPickupDate(todayStr);
                      }
                    }}
                    className="date-input-overlay absolute inset-0 h-full w-full cursor-pointer text-base opacity-0"
                  />
                </div>
              </div>
              <div className="min-w-0">
                <label
                  htmlFor="reserve-return-date"
                  className="flex items-center gap-1.5 text-xs font-bold text-zinc-700"
                >
                  <Calendar className="h-3.5 w-3.5 shrink-0 text-[#FF5F00]" />
                  <span className="truncate">İade Tarihi</span>
                </label>
                <div className="relative mt-1 flex h-11 w-full min-w-0 items-center justify-between gap-2 overflow-hidden rounded-xl border border-zinc-200 bg-white px-3 text-sm font-semibold text-[#111317] transition focus-within:border-[#FF5F00] focus-within:ring-2 focus-within:ring-[#FF5F00]/15">
                  <span className="truncate">{formatTurkishDate(returnDate)}</span>
                  <Calendar className="h-4 w-4 shrink-0 text-zinc-400" aria-hidden="true" />
                  <input
                    id="reserve-return-date"
                    type="date"
                    value={returnDate}
                    min={pickupDate || todayStr}
                    onClick={(e) => {
                      if (window.matchMedia("(pointer: fine)").matches) {
                        try {
                          e.currentTarget.showPicker?.();
                        } catch {}
                      }
                    }}
                    onChange={(e) => {
                      const raw = e.target.value;
                      if (!raw) {
                        e.currentTarget.value = todayStr;
                        if (pickupDate > todayStr) {
                          setPickupDate(todayStr);
                        }
                        setReturnDate(todayStr);
                        return;
                      }
                      setReturnDate(raw);
                    }}
                    onBlur={(e) => {
                      if (!e.currentTarget.value) {
                        e.currentTarget.value = todayStr;
                        if (pickupDate > todayStr) {
                          setPickupDate(todayStr);
                        }
                        setReturnDate(todayStr);
                      }
                    }}
                    className="date-input-overlay absolute inset-0 h-full w-full cursor-pointer text-base opacity-0"
                  />
                </div>
              </div>
            </div>

            <InsurancePackageSelector
              value={insurancePackage}
              onChange={setInsurancePackage}
              variant="compact"
            />

            <div>
              <label className="block text-xs font-bold text-zinc-700">
                Adınız / Uçuş Kodu veya Not (Opsiyonel)
              </label>
              <input
                type="text"
                value={customerNote}
                onChange={(e) => setCustomerNote(e.target.value)}
                placeholder="Örn: TK2224 uçuşu ile geleceğim..."
                className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2.5 text-sm focus:border-[#FF5F00] focus:outline-none"
              />
            </div>
          </div>

          <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-xs text-zinc-600">
            <p className="flex items-center gap-1.5 font-bold text-[#111317]">
              <ShieldCheck className="h-4 w-4 text-[#16A34A]" />
              <span>Online Kredi Kartı / Ön Ödeme Yoktur</span>
            </p>
            <p className="mt-0.5">
              Talebiniz doğrudan ekibimize iletilir; aracınız teslimatta ödeme
              kolaylığıyla adınıza ayrılır.
            </p>
          </div>
        </div>

        <div className="shrink-0 border-t border-zinc-200 bg-white px-5 py-3.5">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <a
              href={finalWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                try {
                  navigator.sendBeacon(
                    "/api/analytics/track",
                    new Blob(
                      [
                        JSON.stringify({
                          type: "cta",
                          sessionId: sessionStorage.getItem("ozturk_sid") || "",
                          ctaLabel: `WhatsApp Rezervasyon (${vehicle.name})`,
                          path: window.location.pathname,
                        }),
                      ],
                      { type: "application/json" }
                    )
                  );
                } catch {}
              }}
              className="flex h-12 items-center justify-center gap-2 rounded-xl bg-[#15803D] text-sm font-extrabold text-white shadow-sm transition hover:bg-[#166534]"
            >
              <WhatsAppIcon className="h-4 w-4" />
              <span>WhatsApp ile Rezerve Et</span>
            </a>
            <a
              href={`tel:+${settings.phoneRaw}`}
              onClick={() => {
                try {
                  navigator.sendBeacon(
                    "/api/analytics/track",
                    new Blob(
                      [
                        JSON.stringify({
                          type: "cta",
                          sessionId: sessionStorage.getItem("ozturk_sid") || "",
                          ctaLabel: `Telefon Rezervasyon (${vehicle.name})`,
                          path: window.location.pathname,
                        }),
                      ],
                      { type: "application/json" }
                    )
                  );
                } catch {}
              }}
              className="flex h-12 items-center justify-center gap-2 rounded-xl bg-[#C44200] text-sm font-extrabold text-white transition hover:bg-[#A63600]"
            >
              <Phone className="h-4 w-4" />
              <span>Ara: {settings.phoneDisplay}</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

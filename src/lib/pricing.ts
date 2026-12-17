import type { Vehicle } from "@/lib/types";
import {
  formatSelectedExtraServices,
  type ExtraServiceId,
} from "./extra-services.ts";
import {
  getInsurancePackage,
  type InsurancePackageId,
} from "./insurance-packages.ts";

export interface RentalQuery {
  pickupLocation?: string;
  returnLocation?: string;
  pickupDate?: string;
  pickupTime?: string;
  returnDate?: string;
  returnTime?: string;
  insurancePackage?: InsurancePackageId;
  extraServices?: ExtraServiceId[];
}

export function calculateRentalDays(
  pickupDate?: string,
  pickupTime?: string,
  returnDate?: string,
  returnTime?: string
): number {
  if (!pickupDate || !returnDate) return 1;
  const start = new Date(`${pickupDate}T${pickupTime || "10:00"}:00`);
  const end = new Date(`${returnDate}T${returnTime || "10:00"}:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 1;
  const diffMs = end.getTime() - start.getTime();
  if (diffMs <= 0) return 1;
  // Rent-a-car standard: 24h + 2h grace period
  const hours = diffMs / (1000 * 60 * 60);
  return Math.max(1, Math.ceil((hours - 2) / 24));
}

export function getEffectiveDailyRate(vehicle: Vehicle, days: number): number {
  if (days >= 8) return vehicle.monthlyDailyPrice;
  if (days >= 4) return vehicle.weeklyDailyPrice;
  return vehicle.dailyPrice;
}

export function formatTRY(amount: number): string {
  return new Intl.NumberFormat("tr-TR", {
    style: "currency",
    currency: "TRY",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatTurkishDate(isoDate?: string): string {
  if (!isoDate) return "";
  const date = new Date(`${isoDate}T12:00:00`);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat("tr-TR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function buildWhatsAppVehicleUrl(
  whatsappNumber: string,
  vehicle: Vehicle,
  query: RentalQuery
): string {
  const days = calculateRentalDays(
    query.pickupDate,
    query.pickupTime,
    query.returnDate,
    query.returnTime
  );
  const daily = getEffectiveDailyRate(vehicle, days);
  const total = daily * days;

  const lines = [
    `Merhaba Öztürk Rent A Car, müsaitlik ve rezervasyon bilgisi almak istiyorum:`,
    `• Araç: ${vehicle.name} (${vehicle.transmission} / ${vehicle.fuel})`,
  ];

  if (query.pickupLocation) {
    lines.push(`• Alış Noktası: ${query.pickupLocation}`);
  }
  if (query.returnLocation && query.returnLocation !== query.pickupLocation) {
    lines.push(`• İade Noktası: ${query.returnLocation}`);
  }
  if (query.pickupDate && query.returnDate) {
    lines.push(
      `• Tarih: ${formatTurkishDate(query.pickupDate)} ${query.pickupTime || "10:00"} → ${formatTurkishDate(query.returnDate)} ${query.returnTime || "10:00"} (${days} Gün)`
    );
    lines.push(
      `• Görünen Tarife: ${formatTRY(daily)}/gün (Tahmini Toplam: ${formatTRY(total)})`
    );
  } else {
    lines.push(`• Görünen Günlük Fiyat: ${formatTRY(vehicle.dailyPrice)}/gün`);
  }

  if (query.insurancePackage) {
    const pkg = getInsurancePackage(query.insurancePackage);
    lines.push(`• Güvence Paketi: ${pkg.whatsappLabel}`);
  }

  const extraLabels = formatSelectedExtraServices(query.extraServices);
  if (extraLabels.length > 0) {
    lines.push(`• Ek Hizmetler: ${extraLabels.join(", ")}`);
  }

  const cleanNumber = whatsappNumber.replace(/\D/g, "");
  return `https://wa.me/${cleanNumber}?text=${encodeURIComponent(lines.join("\n"))}`;
}

export function buildWhatsAppGeneralUrl(
  whatsappNumber: string,
  customMessage = "Merhaba Öztürk Rent A Car, Gaziantep araç kiralama hakkında bilgi almak istiyorum."
): string {
  const cleanNumber = whatsappNumber.replace(/\D/g, "");
  return `https://wa.me/${cleanNumber}?text=${encodeURIComponent(customMessage)}`;
}

export function slugifyTr(input: string): string {
  const map: Record<string, string> = {
    ç: "c",
    ğ: "g",
    ı: "i",
    ö: "o",
    ş: "s",
    ü: "u",
    Ç: "c",
    Ğ: "g",
    İ: "i",
    I: "i",
    Ö: "o",
    Ş: "s",
    Ü: "u",
  };
  return input
    .split("")
    .map((ch) => map[ch] ?? ch)
    .join("")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

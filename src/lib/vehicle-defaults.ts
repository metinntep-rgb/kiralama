import type { Vehicle } from "./types";

export interface ResolvedVehicleTerms {
  year: number;
  minAge: number;
  minLicenseYears: number;
  kmLimitText: string;
  insuranceInfo: string;
  extraDriverPolicy: string;
  fuelPolicy: string;
  cancellationPolicy: string;
  gallery: string[];
  imageAlt: string;
  seoTitle: string;
  seoDescription: string;
}

export function resolveVehicleDetails(vehicle: Vehicle): ResolvedVehicleTerms {
  const minAge = Math.max(23, vehicle.minAge || 23);
  const minLicenseYears = vehicle.minLicenseYears ?? 2;
  const year = vehicle.year ?? 2025;

  const kmLimitText =
    vehicle.kmLimitText?.trim() ||
    "Günlük 200 km · Haftalık 1.400 km · Aylık 4.000 km";

  const insuranceInfo =
    vehicle.insuranceInfo?.trim() ||
    "Temel pakette Zorunlu Trafik Sigortası, İMM ve 7/24 Yol Yardım fiyata dahildir. İhtiyacınıza göre Muafiyetli Standart veya Muafiyetsiz Full Güvence paketini rezervasyon aşamasında seçebilirsiniz.";

  const extraDriverPolicy =
    vehicle.extraDriverPolicy?.trim() ||
    `Teslimat sırasında geçerli ehliyet ve kimlik ibraz edilmesi şartıyla ek sürücü sözleşmeye tanımlanabilir (en az ${minAge} yaş ve ${minLicenseYears} yıllık geçerli B sınıfı ehliyet şartı aranır).`;

  const fuelPolicy =
    vehicle.fuelPolicy?.trim() ||
    "Eşit Yakıt Seviyesi: Araç hangi yakıt seviyesinde teslim alındıysa iade sırasında aynı yakıt seviyesinde teslim edilir.";

  const cancellationPolicy =
    vehicle.cancellationPolicy?.trim() ||
    "Online ön ödeme alınmadığı için teslimat saatinden en az 2 saat öncesine kadar WhatsApp veya telefonla ücretsiz tarih/araç değişikliği veya iptal yapabilirsiniz.";

  const rawGallery = (vehicle.gallery ?? []).filter(Boolean);
  const gallery =
    rawGallery.length > 0
      ? Array.from(new Set([vehicle.imageUrl, ...rawGallery]))
      : [vehicle.imageUrl];

  const imageAlt =
    vehicle.imageAlt?.trim() ||
    `${vehicle.name} (${vehicle.transmission}, ${vehicle.fuel}) — Gaziantep Kiralık Araç | Öztürk Rent A Car`;

  const seoTitle =
    vehicle.seoTitle?.trim() ||
    `${vehicle.name} Kiralama Gaziantep (${vehicle.dailyPrice} TL/Gün) | Öztürk Rent A Car`;

  const seoDescription =
    vehicle.seoDescription?.trim() ||
    `Gaziantep ve Gaziantep Havalimanı (GZT) teslimatlı ${vehicle.name} (${vehicle.transmission}, ${vehicle.fuel}). Günlük, haftalık ve aylık fiyatlar, kasko ve kiralama koşulları.`;

  return {
    year,
    minAge,
    minLicenseYears,
    kmLimitText,
    insuranceInfo,
    extraDriverPolicy,
    fuelPolicy,
    cancellationPolicy,
    gallery,
    imageAlt,
    seoTitle,
    seoDescription,
  };
}

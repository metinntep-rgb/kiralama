import type { FuelType, VehicleCategory } from "./types.ts";

export interface PresetTripRoute {
  id: string;
  label: string;
  cityMatch: string;
  oneWayKm: number;
  durationText: string;
  highlight: string;
}

export const PRESET_TRIP_ROUTES: PresetTripRoute[] = [
  {
    id: "gaziantep-ici",
    label: "Gaziantep Şehir İçi & Gastronomi",
    cityMatch: "Gaziantep",
    oneWayKm: 45,
    durationText: "Gün içi gezi",
    highlight: "Zeugma, Kale, Bakırcılar Çarşısı, OSB",
  },
  {
    id: "kilis",
    label: "Gaziantep → Kilis",
    cityMatch: "Kilis",
    oneWayKm: 60,
    durationText: "55 dk",
    highlight: "Sınır & ticaret ziyaretleri",
  },
  {
    id: "kahramanmaras",
    label: "Gaziantep → Kahramanmaraş",
    cityMatch: "Kahramanmaraş",
    oneWayKm: 80,
    durationText: "1 sa 10 dk",
    highlight: "Merkez & Havalimanı hattı",
  },
  {
    id: "halfeti",
    label: "Gaziantep → Rumkale & Halfeti",
    cityMatch: "Halfeti",
    oneWayKm: 105,
    durationText: "1 sa 25 dk",
    highlight: "Fırat tekne turu & Batık Şehir",
  },
  {
    id: "osmaniye",
    label: "Gaziantep → Osmaniye",
    cityMatch: "Osmaniye",
    oneWayKm: 135,
    durationText: "1 sa 35 dk",
    highlight: "Otoyol üzerinden hızlı ulaşım",
  },
  {
    id: "sanliurfa",
    label: "Gaziantep → Şanlıurfa & Göbeklitepe",
    cityMatch: "Şanlıurfa",
    oneWayKm: 150,
    durationText: "1 sa 45 dk",
    highlight: "Balıklıgöl, Göbeklitepe, GAP Havalimanı",
  },
  {
    id: "adiyaman",
    label: "Gaziantep → Adıyaman & Nemrut Dağı",
    cityMatch: "Adıyaman",
    oneWayKm: 165,
    durationText: "2 sa",
    highlight: "Günübirlik Nemrut & iş seyahati",
  },
  {
    id: "hatay",
    label: "Gaziantep → Hatay (Antakya / İskenderun)",
    cityMatch: "Hatay",
    oneWayKm: 195,
    durationText: "2 sa 20 dk",
    highlight: "Akdeniz bağlantı & tek yön drop",
  },
  {
    id: "adana",
    label: "Gaziantep → Adana / Çukurova Havalimanı",
    cityMatch: "Adana",
    oneWayKm: 225,
    durationText: "2 sa 30 dk",
    highlight: "En popüler havalimanı drop hattı",
  },
  {
    id: "malatya",
    label: "Gaziantep → Malatya",
    cityMatch: "Malatya",
    oneWayKm: 245,
    durationText: "3 sa",
    highlight: "Erhaç Havalimanı & merkez",
  },
  {
    id: "diyarbakir",
    label: "Gaziantep → Diyarbakır",
    cityMatch: "Diyarbakır",
    oneWayKm: 320,
    durationText: "3 sa 50 dk",
    highlight: "Tarihi Sur & Havalimanı drop",
  },
  {
    id: "mardin",
    label: "Gaziantep → Mardin",
    cityMatch: "Mardin",
    oneWayKm: 330,
    durationText: "4 sa",
    highlight: "Mezopotamya kültür rotası",
  },
];

export const DEFAULT_FUEL_PRICES: Record<FuelType, number> = {
  Dizel: 46,
  Benzin: 45,
  Hibrit: 45,
  Elektrik: 11,
};

export function estimateConsumptionPer100Km(
  category: VehicleCategory,
  fuel: FuelType
): number {
  if (fuel === "Elektrik") {
    return category === "SUV" || category === "Lüks" ? 18.5 : 15.5;
  }
  if (fuel === "Hibrit") {
    return category === "SUV" ? 5.6 : 4.6;
  }
  if (fuel === "Dizel") {
    switch (category) {
      case "Ekonomik":
        return 4.8;
      case "Orta Sınıf":
        return 5.3;
      case "Ticari / MPV":
        return 5.8;
      case "SUV":
        return 6.2;
      case "Üst Sınıf":
      case "Lüks":
        return 6.5;
    }
  }
  // Benzin
  switch (category) {
    case "Ekonomik":
      return 6.2;
    case "Orta Sınıf":
      return 6.8;
    case "Ticari / MPV":
      return 7.4;
    case "SUV":
      return 7.9;
    case "Üst Sınıf":
    case "Lüks":
      return 8.6;
  }
}

export interface TripCostInput {
  oneWayKm: number;
  roundTrip: boolean;
  days: number;
  dailyPrice: number;
  weeklyDailyPrice: number;
  monthlyDailyPrice: number;
  category: VehicleCategory;
  fuel: FuelType;
  fuelPricePerUnit?: number;
  dropFee?: number;
}

export interface TripCostResult {
  totalDistanceKm: number;
  days: number;
  dailyRate: number;
  tierLabel: string;
  rentalTotal: number;
  savingsVsDaily: number;
  consumptionPer100Km: number;
  fuelUnitLabel: string;
  estimatedFuelUnits: number;
  estimatedFuelCost: number;
  includedKmLimit: number;
  extraKm: number;
  dropFee: number;
  grandTotal: number;
}

export function calculateTripCost(input: TripCostInput): TripCostResult {
  const days = Math.max(1, Math.min(90, Math.round(input.days || 1)));
  const oneWayKm = Math.max(1, Math.round(input.oneWayKm || 1));
  const totalDistanceKm = input.roundTrip ? oneWayKm * 2 : oneWayKm;

  let dailyRate = input.dailyPrice;
  let tierLabel = "1-3 Gün Standart";
  if (days >= 8) {
    dailyRate = input.monthlyDailyPrice;
    tierLabel = "8+ Gün Aylık Avantajlı";
  } else if (days >= 4) {
    dailyRate = input.weeklyDailyPrice;
    tierLabel = "4-7 Gün Haftalık İndirimli";
  }

  const rentalTotal = Math.round(dailyRate * days);
  const fullDailyTotal = Math.round(input.dailyPrice * days);
  const savingsVsDaily = Math.max(0, fullDailyTotal - rentalTotal);

  const consumptionPer100Km = estimateConsumptionPer100Km(
    input.category,
    input.fuel
  );
  const unitPrice =
    typeof input.fuelPricePerUnit === "number" && input.fuelPricePerUnit > 0
      ? input.fuelPricePerUnit
      : DEFAULT_FUEL_PRICES[input.fuel];

  const estimatedFuelUnits = Number(
    ((totalDistanceKm / 100) * consumptionPer100Km).toFixed(1)
  );
  const estimatedFuelCost = Math.round(estimatedFuelUnits * unitPrice);

  const includedKmLimit = days >= 28 ? 4000 : days * 200;
  const extraKm = Math.max(0, totalDistanceKm - includedKmLimit);

  const dropFee =
    !input.roundTrip && typeof input.dropFee === "number" && input.dropFee > 0
      ? Math.round(input.dropFee)
      : 0;

  return {
    totalDistanceKm,
    days,
    dailyRate,
    tierLabel,
    rentalTotal,
    savingsVsDaily,
    consumptionPer100Km,
    fuelUnitLabel: input.fuel === "Elektrik" ? "kWh" : "L",
    estimatedFuelUnits,
    estimatedFuelCost,
    includedKmLimit,
    extraKm,
    dropFee,
    grandTotal: rentalTotal + estimatedFuelCost + dropFee,
  };
}

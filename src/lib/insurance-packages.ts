export type InsurancePackageId = "temel" | "standart" | "full";

export interface InsurancePackage {
  id: InsurancePackageId;
  name: string;
  shortName: string;
  badge: string;
  badgeTone: "included" | "recommended" | "premium";
  tagline: string;
  description: string;
  includedItems: string[];
  exclusionNote: string;
  priceNote: string;
  compactPriceNote: string;
  whatsappLabel: string;
}

export const DEFAULT_INSURANCE_PACKAGE_ID: InsurancePackageId = "temel";

export const INSURANCE_PACKAGES: InsurancePackage[] = [
  {
    id: "temel",
    name: "Temel Güvence",
    shortName: "Temel",
    badge: "Fiyata Dahil",
    badgeTone: "included",
    tagline: "Zorunlu Trafik + İMM",
    description:
      "Zorunlu trafik sigortası ve İhtiyari Mali Mesuliyet (İMM) dahildir. Kasko içermez.",
    includedItems: [
      "Zorunlu Trafik Sigortası",
      "İhtiyari Mali Mesuliyet (İMM)",
      "7/24 Yol Yardım Desteği",
    ],
    exclusionNote: "Kasko teminatı içermez.",
    priceNote: "Ek ücret yok · Kiralama fiyatına dahil",
    compactPriceNote: "Ek ücret yok",
    whatsappLabel:
      "Temel Güvence (Zorunlu Trafik + İMM — Kasko içermez, ek ücret yok)",
  },
  {
    id: "standart",
    name: "Standart Güvence",
    shortName: "Standart",
    badge: "Önerilen",
    badgeTone: "recommended",
    tagline: "Muafiyetli Kasko + Ek Hizmetler",
    description:
      "Muafiyetli Rent A Car kaskosu, ek sürücü tanımlama ve mevsimlik lastik dahildir.",
    includedItems: [
      "Muafiyetli Rent A Car Kaskosu",
      "Ek Sürücü + Mevsimlik Lastik",
      "Zorunlu Trafik + İMM + 7/24 Destek",
    ],
    exclusionNote: "Hasar anında sözleşmedeki muafiyet tutarı uygulanır.",
    priceNote: "Opsiyonel · Fiyat teslimatta / WhatsApp'ta netleşir",
    compactPriceNote: "WhatsApp'ta netleşir",
    whatsappLabel:
      "Standart Güvence (Muafiyetli Kasko + Ek Sürücü + Mevsimlik Lastik)",
  },
  {
    id: "full",
    name: "Full Güvence",
    shortName: "Full",
    badge: "Tam Koruma",
    badgeTone: "premium",
    tagline: "Muafiyetsiz (Full) Kasko",
    description:
      "Muafiyetsiz (full) Rent A Car kaskosu, ek sürücü ve mevsimlik lastik dahildir. Kaza kaynaklı gövde hasarında muafiyet sıfırdır.",
    includedItems: [
      "Muafiyetsiz (Full) Gövde Kaskosu",
      "Gövde Hasarında Sıfır Muafiyet",
      "Ek Sürücü + Mevsimlik Lastik",
    ],
    exclusionNote: "Lastik, cam, far, ayna ve iç döşeme hariçtir.",
    priceNote: "Opsiyonel · Fiyat teslimatta / WhatsApp'ta netleşir",
    compactPriceNote: "WhatsApp'ta netleşir",
    whatsappLabel:
      "Full Güvence (Muafiyetsiz Kasko + Ek Sürücü + Mevsimlik Lastik — cam/far/lastik/ayna/iç döşeme hariç)",
  },
];

export function getInsurancePackage(
  id?: InsurancePackageId | string | null
): InsurancePackage {
  return (
    INSURANCE_PACKAGES.find((pkg) => pkg.id === id) ?? INSURANCE_PACKAGES[0]
  );
}

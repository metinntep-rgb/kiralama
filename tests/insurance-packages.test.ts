import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_INSURANCE_PACKAGE_ID,
  getInsurancePackage,
  INSURANCE_PACKAGES,
} from "../src/lib/insurance-packages.ts";
import { buildWhatsAppVehicleUrl } from "../src/lib/pricing.ts";
import type { Vehicle } from "../src/lib/types.ts";

const sampleVehicle: Vehicle = {
  id: "v1",
  slug: "fiat-egea-sedan-manuel",
  name: "Fiat Egea Sedan (Manuel)",
  brand: "Fiat",
  category: "Ekonomik",
  transmission: "Manuel",
  fuel: "Dizel",
  seats: 5,
  doors: 4,
  luggage: 3,
  minAge: 23,
  deposit: 3000,
  dailyPrice: 1400,
  weeklyDailyPrice: 1290,
  monthlyDailyPrice: 1150,
  imageUrl: "/images/fleet/egea-sedan.jpg",
  features: [],
  description: "",
  isFeatured: true,
  isAvailable: true,
  sortOrder: 1,
  updatedAt: "2026-12-17T00:00:00.000Z",
};

test("INSURANCE_PACKAGES defines Temel, Standart, and Full packages without hardcoded prices", () => {
  assert.equal(INSURANCE_PACKAGES.length, 3);
  assert.equal(DEFAULT_INSURANCE_PACKAGE_ID, "temel");
  assert.equal(getInsurancePackage("unknown").id, "temel");
  assert.equal(getInsurancePackage("standart").id, "standart");
  assert.equal(getInsurancePackage("full").id, "full");

  for (const pkg of INSURANCE_PACKAGES) {
    assert.ok(!pkg.priceNote.includes("₺"), "Price note must not show TL amounts");
    assert.ok(
      !pkg.compactPriceNote.includes("₺"),
      "Compact price note must not show TL amounts"
    );
    assert.ok(
      !pkg.description.toLowerCase().includes("mevsimlik lastik"),
      "Description must not promise seasonal tires"
    );
  }
});

test("buildWhatsAppVehicleUrl includes selected insurance package and free extra services when provided", () => {
  const url = buildWhatsAppVehicleUrl("905498262727", sampleVehicle, {
    pickupLocation: "Gaziantep Havalimanı",
    pickupDate: "2026-12-18",
    returnDate: "2026-12-21",
    insurancePackage: "full",
    extraServices: ["baby-seat", "extra-driver"],
  });
  const decoded = decodeURIComponent(url);
  assert.match(decoded, /Güvence Paketi: Full Güvence/);
  assert.match(decoded, /Muafiyetsiz Kasko/);
  assert.match(
    decoded,
    /Ek Hizmetler: Bebek \/ Çocuk Koltuğu \(Ücretsiz\), Ek Sürücü Tanımlama \(Ücretsiz\)/
  );
});

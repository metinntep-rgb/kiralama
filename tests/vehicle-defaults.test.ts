import test from "node:test";
import assert from "node:assert/strict";
import { resolveVehicleDetails } from "../src/lib/vehicle-defaults.ts";
import type { Vehicle } from "../src/lib/types.ts";

const legacyVehicle: Vehicle = {
  id: "v-legacy",
  slug: "fiat-egea",
  name: "Fiat Egea Sedan",
  brand: "Fiat",
  category: "Ekonomik",
  transmission: "Manuel",
  fuel: "Dizel",
  seats: 5,
  doors: 4,
  luggage: 3,
  minAge: 21,
  deposit: 3000,
  dailyPrice: 1400,
  weeklyDailyPrice: 1290,
  monthlyDailyPrice: 1150,
  imageUrl: "/images/fleet/egea-sedan.jpg",
  features: ["Klima"],
  description: "Test",
  isFeatured: true,
  isAvailable: true,
  sortOrder: 1,
  updatedAt: "2026-12-14",
};

test("resolveVehicleDetails enforces 200 km daily limit and 23 age / 2 yr license rules", () => {
  const details = resolveVehicleDetails(legacyVehicle);
  assert.ok(details.kmLimitText.includes("Günlük 200 km"));
  assert.equal(details.kmLimitText.includes("350"), false);
  assert.equal(details.minAge, 23);
  assert.equal(details.minLicenseYears, 2);
  assert.ok(details.extraDriverPolicy.includes("23 yaş"));
  assert.ok(details.extraDriverPolicy.includes("2 yıllık"));
});

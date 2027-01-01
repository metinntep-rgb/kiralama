import test from "node:test";
import assert from "node:assert/strict";
import {
  PRESET_TRIP_ROUTES,
  calculateTripCost,
  estimateConsumptionPer100Km,
} from "../src/lib/route-calculator.ts";

test("PRESET_TRIP_ROUTES includes Gaziantep regional destinations", () => {
  assert.ok(PRESET_TRIP_ROUTES.length >= 10);
  assert.ok(PRESET_TRIP_ROUTES.some((r) => r.id === "sanliurfa"));
  assert.ok(PRESET_TRIP_ROUTES.some((r) => r.id === "halfeti"));
  assert.ok(PRESET_TRIP_ROUTES.some((r) => r.id === "adana"));
});

test("calculateTripCost computes tiers, fuel cost, round-trip vs drop, and 200km limits", () => {
  const shortRoundTrip = calculateTripCost({
    oneWayKm: 150,
    roundTrip: true,
    days: 2,
    dailyPrice: 1500,
    weeklyDailyPrice: 1350,
    monthlyDailyPrice: 1200,
    category: "Ekonomik",
    fuel: "Dizel",
    fuelPricePerUnit: 50,
    dropFee: 1000,
  });

  assert.equal(shortRoundTrip.totalDistanceKm, 300);
  assert.equal(shortRoundTrip.dailyRate, 1500);
  assert.equal(shortRoundTrip.rentalTotal, 3000);
  assert.equal(shortRoundTrip.savingsVsDaily, 0);
  assert.equal(shortRoundTrip.dropFee, 0); // round-trip ignores dropFee
  assert.equal(shortRoundTrip.includedKmLimit, 400);
  assert.equal(shortRoundTrip.extraKm, 0);
  assert.equal(
    shortRoundTrip.estimatedFuelUnits,
    Number(((300 / 100) * estimateConsumptionPer100Km("Ekonomik", "Dizel")).toFixed(1))
  );

  const weeklyDrop = calculateTripCost({
    oneWayKm: 320,
    roundTrip: false,
    days: 5,
    dailyPrice: 2000,
    weeklyDailyPrice: 1800,
    monthlyDailyPrice: 1500,
    category: "SUV",
    fuel: "Benzin",
    fuelPricePerUnit: 45,
    dropFee: 1500,
  });

  assert.equal(weeklyDrop.totalDistanceKm, 320);
  assert.equal(weeklyDrop.dailyRate, 1800);
  assert.equal(weeklyDrop.tierLabel, "4-7 Gün Haftalık İndirimli");
  assert.equal(weeklyDrop.savingsVsDaily, 1000);
  assert.equal(weeklyDrop.dropFee, 1500);
  assert.equal(
    weeklyDrop.grandTotal,
    weeklyDrop.rentalTotal + weeklyDrop.estimatedFuelCost + 1500
  );

  const overflow = calculateTripCost({
    oneWayKm: 350,
    roundTrip: true,
    days: 2,
    dailyPrice: 1500,
    weeklyDailyPrice: 1350,
    monthlyDailyPrice: 1200,
    category: "Orta Sınıf",
    fuel: "Elektrik",
  });
  assert.equal(overflow.fuelUnitLabel, "kWh");
  assert.equal(overflow.extraKm, 300); // 700 - 400
});

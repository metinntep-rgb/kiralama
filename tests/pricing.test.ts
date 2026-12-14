import test from "node:test";
import assert from "node:assert/strict";
import {
  buildWhatsAppVehicleUrl,
  calculateRentalDays,
  formatTurkishDate,
  getEffectiveDailyRate,
  slugifyTr,
} from "../src/lib/pricing.ts";
import type { Vehicle } from "../src/lib/types.ts";

const sampleVehicle: Vehicle = {
  id: "v-1",
  slug: "fiat-egea-sedan",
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
  dailyPrice: 1500,
  weeklyDailyPrice: 1350,
  monthlyDailyPrice: 1200,
  imageUrl: "/images/fleet/egea.jpg",
  features: ["Klima"],
  description: "Test",
  isFeatured: true,
  isAvailable: true,
  sortOrder: 1,
  updatedAt: "2026-01-01",
};

test("calculateRentalDays applies 24h + 2h grace period correctly", () => {
  assert.equal(calculateRentalDays("2026-12-15", "10:00", "2026-12-16", "10:00"), 1);
  assert.equal(calculateRentalDays("2026-12-15", "10:00", "2026-12-16", "12:00"), 1);
  assert.equal(calculateRentalDays("2026-12-15", "10:00", "2026-12-16", "12:30"), 2);
  assert.equal(calculateRentalDays("2026-12-15", "10:00", "2026-12-18", "10:00"), 3);
});

test("calculateRentalDays handles missing or reversed dates safely", () => {
  assert.equal(calculateRentalDays(undefined, undefined, undefined, undefined), 1);
  assert.equal(calculateRentalDays("2026-12-18", "10:00", "2026-12-15", "10:00"), 1);
  assert.equal(calculateRentalDays("invalid", "10:00", "2026-12-18", "10:00"), 1);
});

test("getEffectiveDailyRate selects daily, weekly (4-7), and monthly (8+) tiers", () => {
  assert.equal(getEffectiveDailyRate(sampleVehicle, 1), 1500);
  assert.equal(getEffectiveDailyRate(sampleVehicle, 3), 1500);
  assert.equal(getEffectiveDailyRate(sampleVehicle, 4), 1350);
  assert.equal(getEffectiveDailyRate(sampleVehicle, 7), 1350);
  assert.equal(getEffectiveDailyRate(sampleVehicle, 8), 1200);
  assert.equal(getEffectiveDailyRate(sampleVehicle, 30), 1200);
});

test("slugifyTr transliterates Turkish characters cleanly", () => {
  assert.equal(
    slugifyTr("Şanlıurfa & Gaziantep Özel Araç Kiralama (İğneada)"),
    "sanliurfa-gaziantep-ozel-arac-kiralama-igneada"
  );
  assert.equal(slugifyTr("ÇĞİÖŞÜ çğıöşü"), "cgiosu-cgiosu");
});

test("formatTurkishDate and buildWhatsAppVehicleUrl format properly", () => {
  assert.equal(formatTurkishDate(""), "");
  assert.match(formatTurkishDate("2026-12-15"), /15.*2026/);
  const url = buildWhatsAppVehicleUrl("+90 (549) 826-27-27", sampleVehicle, {
    pickupLocation: "Gaziantep Havalimanı",
    pickupDate: "2026-12-15",
    returnDate: "2026-12-18",
  });
  assert.ok(url.startsWith("https://wa.me/905498262727?text="));
  assert.ok(decodeURIComponent(url).includes("Fiat Egea Sedan"));
  assert.ok(decodeURIComponent(url).includes("(3 Gün)"));
});

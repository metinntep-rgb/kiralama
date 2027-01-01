import test from "node:test";
import assert from "node:assert/strict";
import {
  detectImageFormat,
  sanitizeFilename,
  toPublicSettings,
} from "../src/lib/security-helpers.ts";
import type { SiteSettings } from "../src/lib/types.ts";

test("detectImageFormat verifies JPEG, PNG, WEBP, and AVIF magic bytes", () => {
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual(detectImageFormat(jpeg), { mime: "image/jpeg", ext: ".jpg" });

  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
  assert.deepEqual(detectImageFormat(png), { mime: "image/png", ext: ".png" });

  const webp = new Uint8Array([
    0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
  ]);
  assert.deepEqual(detectImageFormat(webp), { mime: "image/webp", ext: ".webp" });

  const avif = new Uint8Array([
    0x00, 0x00, 0x00, 0x1c, 0x66, 0x74, 0x79, 0x70, 0x61, 0x76, 0x69, 0x66,
  ]);
  assert.deepEqual(detectImageFormat(avif), { mime: "image/avif", ext: ".avif" });
});

test("detectImageFormat rejects spoofed HTML, SVG, or short buffers", () => {
  const html = new TextEncoder().encode("<html><script>alert(1)</script></html>");
  assert.equal(detectImageFormat(html), null);

  const svg = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"></svg>');
  assert.equal(detectImageFormat(svg), null);

  assert.equal(detectImageFormat(new Uint8Array([0xff, 0xd8, 0xff])), null);
});

test("sanitizeFilename strips path traversal and enforces verified extension", () => {
  const safe = sanitizeFilename("../../evil.html", ".png");
  assert.equal(safe.includes(".."), false);
  assert.equal(safe.includes("/"), false);
  assert.ok(safe.endsWith(".png"));
  assert.ok(safe.startsWith("evil-"));
});

test("toPublicSettings strips geminiApiKey and googlePlacesApiKey", () => {
  const full = {
    companyName: "Öztürk Rent A Car",
    legalEntityName: "Test Ltd",
    taxOfficeAndNo: "123",
    mersisOrTradeNo: "456",
    tagline: "Tag",
    phoneDisplay: "0549 826 27 27",
    phoneRaw: "905498262727",
    whatsappNumber: "905498262727",
    email: "info@ozturkrentacar.com",
    address: "Gaziantep",
    workingHours: "7/24",
    googleMapsUrl: "https://maps.google.com",
    googleRating: 5,
    googleReviewCount: 100,
    heroTitle: "Title",
    heroSubtitle: "Sub",
    heroImage: "/images/hero.jpg",
    noPrepaymentTitle: "No prepay",
    noPrepaymentText: "Text",
    googlePlacesApiKey: "AIzaSecretPlacesKey",
    googlePlaceId: "ChIJ123",
    geminiApiKey: "AIzaSecretGeminiKey",
    serperApiKey: "SecretSerperKey",
    gscSiteUrl: "sc-domain:ozturkrentacar.com",
    gscAccessToken: "SecretGscToken",
    telegramBotToken: "12345:SecretTelegram",
    seoWebhookSecret: "SecretWebhookHmac",
    ga4MeasurementId: "G-12345678",
    googleSiteVerification: "abc",
    lastReviewsSyncAt: "",
    updatedAt: "2026-01-01",
  } satisfies SiteSettings;

  const pub = toPublicSettings(full) as Record<string, unknown>;
  assert.equal("geminiApiKey" in pub, false);
  assert.equal("googlePlacesApiKey" in pub, false);
  assert.equal("serperApiKey" in pub, false);
  assert.equal("gscAccessToken" in pub, false);
  assert.equal("telegramBotToken" in pub, false);
  assert.equal("seoWebhookSecret" in pub, false);
  assert.equal(pub.companyName, "Öztürk Rent A Car");
  assert.equal(pub.googlePlaceId, "ChIJ123");
});

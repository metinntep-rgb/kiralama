import path from "node:path";
import type { PublicSiteSettings, SiteSettings } from "./types";

export interface DetectedImageFormat {
  mime: "image/jpeg" | "image/png" | "image/webp" | "image/avif";
  ext: ".jpg" | ".png" | ".webp" | ".avif";
}

export function detectImageFormat(buffer: Uint8Array): DetectedImageFormat | null {
  if (buffer.length < 12) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mime: "image/jpeg", ext: ".jpg" };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { mime: "image/png", ext: ".png" };
  }

  // WEBP: "RIFF" ... "WEBP"
  if (
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return { mime: "image/webp", ext: ".webp" };
  }

  // AVIF / ISO BMFF: bytes 4..7 == "ftyp" and brand in 8..11
  if (
    buffer[4] === 0x66 &&
    buffer[5] === 0x74 &&
    buffer[6] === 0x79 &&
    buffer[7] === 0x70
  ) {
    const brand = String.fromCharCode(
      buffer[8],
      buffer[9],
      buffer[10],
      buffer[11]
    );
    if (brand === "avif" || brand === "avis" || brand === "mif1") {
      return { mime: "image/avif", ext: ".avif" };
    }
  }

  return null;
}

export function sanitizeFilename(
  name: string,
  verifiedExt: DetectedImageFormat["ext"]
): string {
  const base = path
    .basename(name, path.extname(name))
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  const stamp = Date.now().toString(36);
  return `${base || "image"}-${stamp}${verifiedExt}`;
}

export function toPublicSettings(settings: SiteSettings): PublicSiteSettings {
  const {
    geminiApiKey: _geminiApiKey,
    googlePlacesApiKey: _googlePlacesApiKey,
    serperApiKey: _serperApiKey,
    gscAccessToken: _gscAccessToken,
    telegramBotToken: _telegramBotToken,
    seoWebhookSecret: _seoWebhookSecret,
    ...publicSettings
  } = settings;
  void _geminiApiKey;
  void _googlePlacesApiKey;
  void _serperApiKey;
  void _gscAccessToken;
  void _telegramBotToken;
  void _seoWebhookSecret;
  return publicSettings;
}

import { promises as fs } from "node:fs";
import path from "node:path";
import { put } from "@vercel/blob";
import { isPostgresActive, saveMediaToPg } from "@/lib/db";
import {
  detectImageFormat,
  sanitizeFilename,
  type DetectedImageFormat,
} from "@/lib/security-helpers";

export { detectImageFormat, sanitizeFilename, type DetectedImageFormat };

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");
const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

export async function saveUploadedImage(file: File): Promise<{
  url: string;
  storage: "vercel-blob" | "postgres" | "local" | "ephemeral";
}> {
  if (file.size === 0) {
    throw new Error("Boş dosya yüklenemez.");
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error("Görsel boyutu en fazla 5 MB olabilir.");
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const detected = detectImageFormat(buffer);

  if (!detected) {
    throw new Error(
      "Geçersiz görsel dosyası. Sadece gerçek JPG, PNG, WEBP veya AVIF görselleri yükleyebilirsiniz."
    );
  }

  const safeName = sanitizeFilename(file.name, detected.ext);
  const blobToken = process.env.BLOB_READ_WRITE_TOKEN?.trim();

  if (blobToken) {
    const blob = await put(`ozturk-rentacar/${safeName}`, buffer, {
      access: "public",
      contentType: detected.mime,
      token: blobToken,
    });
    return { url: blob.url, storage: "vercel-blob" };
  }

  if (isPostgresActive()) {
    await saveMediaToPg(safeName, detected.mime, buffer);
    return {
      url: `/api/media/${safeName}`,
      storage: "postgres",
    };
  }

  if (process.env.VERCEL) {
    if (file.size > 1_200_000) {
      throw new Error(
        "Vercel üzerinde görsellerin kalıcı saklanması için Vercel Dashboard üzerinden ücretsiz Postgres (DATABASE_URL) veya Vercel Blob bağlamanız gerekir."
      );
    }
    const base64 = buffer.toString("base64");
    return {
      url: `data:${detected.mime};base64,${base64}`,
      storage: "ephemeral",
    };
  }

  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  await fs.writeFile(path.join(UPLOAD_DIR, safeName), buffer);

  return {
    url: `/api/media/${safeName}`,
    storage: "local",
  };
}

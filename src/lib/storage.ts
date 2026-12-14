import { promises as fs } from "node:fs";
import path from "node:path";
import { put } from "@vercel/blob";
import { isPostgresActive, saveMediaToPg } from "@/lib/db";

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");
const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIME = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/avif",
]);

function sanitizeFilename(name: string, mime: string): string {
  const extFromMime =
    mime === "image/webp"
      ? ".webp"
      : mime === "image/png"
      ? ".png"
      : mime === "image/avif"
      ? ".avif"
      : ".jpg";
  const ext = path.extname(name).toLowerCase() || extFromMime;
  const base = path
    .basename(name, path.extname(name))
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 40);
  const stamp = Date.now().toString(36);
  return `${base || "image"}-${stamp}${ext}`;
}

export async function saveUploadedImage(file: File): Promise<{
  url: string;
  storage: "vercel-blob" | "postgres" | "local" | "ephemeral";
}> {
  const mime = file.type || "image/webp";
  if (!ALLOWED_MIME.has(mime)) {
    throw new Error(
      "Sadece JPG, PNG, WEBP veya AVIF formatında görsel yükleyebilirsiniz."
    );
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error("Görsel boyutu en fazla 5 MB olabilir.");
  }

  const safeName = sanitizeFilename(file.name, mime);
  const blobToken = process.env.BLOB_READ_WRITE_TOKEN?.trim();

  if (blobToken) {
    const blob = await put(`ozturk-rentacar/${safeName}`, file, {
      access: "public",
      token: blobToken,
    });
    return { url: blob.url, storage: "vercel-blob" };
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  if (isPostgresActive()) {
    await saveMediaToPg(safeName, mime, buffer);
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
      url: `data:${mime};base64,${base64}`,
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

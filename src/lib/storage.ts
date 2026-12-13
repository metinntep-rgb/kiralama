import { promises as fs } from "node:fs";
import path from "node:path";
import { put } from "@vercel/blob";

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");
const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIME = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

function sanitizeFilename(name: string): string {
  const ext = path.extname(name).toLowerCase() || ".jpg";
  const base = path
    .basename(name, ext)
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 48);
  const stamp = Date.now().toString(36);
  return `${base || "image"}-${stamp}${ext}`;
}

export async function saveUploadedImage(file: File): Promise<{
  url: string;
  storage: "vercel-blob" | "local";
}> {
  if (!ALLOWED_MIME.has(file.type)) {
    throw new Error(
      "Sadece JPG, PNG, WEBP veya AVIF formatında görsel yükleyebilirsiniz."
    );
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error("Görsel boyutu en fazla 5 MB olabilir.");
  }

  const safeName = sanitizeFilename(file.name);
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

  if (process.env.VERCEL) {
    if (file.size > 1_000_000) {
      throw new Error(
        "Vercel üzerinde 1 MB'dan büyük görseller için Vercel Blob (BLOB_READ_WRITE_TOKEN) bağlamanız gerekir."
      );
    }
    const base64 = buffer.toString("base64");
    return {
      url: `data:${file.type};base64,${base64}`,
      storage: "local",
    };
  }

  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  await fs.writeFile(path.join(UPLOAD_DIR, safeName), buffer);

  return {
    url: `/uploads/${safeName}`,
    storage: "local",
  };
}

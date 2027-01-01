import { promises as fs } from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { getMediaFromPg } from "@/lib/db";

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");

function guessMime(name: string): string {
  const ext = path.extname(name).toLowerCase();
  if (ext === ".webp") return "image/webp";
  if (ext === ".png") return "image/png";
  if (ext === ".avif") return "image/avif";
  if (ext === ".svg") return "image/svg+xml";
  return "image/jpeg";
}

function buildMediaHeaders(mime: string): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": mime,
    "Cache-Control": "public, max-age=31536000, immutable",
    "X-Content-Type-Options": "nosniff",
  };
  if (mime === "image/svg+xml") {
    headers["Content-Security-Policy"] =
      "default-src 'none'; style-src 'unsafe-inline'";
  }
  return headers;
}

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const safeId = path.basename(id);
  if (!safeId || safeId.includes("..")) {
    return new NextResponse("Not found", { status: 404 });
  }

  const pgFile = await getMediaFromPg(safeId);
  if (pgFile) {
    return new NextResponse(new Uint8Array(pgFile.data), {
      headers: buildMediaHeaders(pgFile.mime),
    });
  }

  try {
    const filePath = path.join(UPLOAD_DIR, safeId);
    const buffer = await fs.readFile(filePath);
    return new NextResponse(new Uint8Array(buffer), {
      headers: buildMediaHeaders(guessMime(safeId)),
    });
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}

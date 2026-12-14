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
  return "image/jpeg";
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
      headers: {
        "Content-Type": pgFile.mime,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  }

  try {
    const filePath = path.join(UPLOAD_DIR, safeId);
    const buffer = await fs.readFile(filePath);
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": guessMime(safeId),
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}

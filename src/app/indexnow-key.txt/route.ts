import { NextResponse } from "next/server";
import { getStoreFresh } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const store = await getStoreFresh();
    const key =
      store.seoAutopilot.config.indexNowKey?.trim() ||
      process.env.INDEXNOW_KEY?.trim() ||
      "ozturk2727seoindexnow9f4a8c3e1b6d";
    return new NextResponse(key, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch {
    return new NextResponse(
      process.env.INDEXNOW_KEY?.trim() || "ozturk2727seoindexnow9f4a8c3e1b6d",
      {
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      }
    );
  }
}

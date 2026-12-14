import { NextResponse } from "next/server";
import { timingSafeStringEqual } from "@/lib/auth";
import { syncGoogleReviewsFromApi } from "@/lib/google-reviews";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET?.trim();
  const isProd =
    Boolean(process.env.VERCEL) || process.env.NODE_ENV === "production";

  if (!cronSecret) {
    if (isProd) {
      return NextResponse.json(
        { error: "CRON_SECRET ortam değişkeni tanımlı değil." },
        { status: 503 }
      );
    }
  } else {
    const authHeader = request.headers.get("authorization") || "";
    const expected = `Bearer ${cronSecret}`;
    if (!timingSafeStringEqual(authHeader, expected)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  try {
    const result = await syncGoogleReviewsFromApi();
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        message: err instanceof Error ? err.message : "Sync skipped",
      },
      { status: 200 }
    );
  }
}

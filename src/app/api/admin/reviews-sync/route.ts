import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { syncGoogleReviewsFromApi } from "@/lib/google-reviews";

export async function POST() {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 401 });
  }

  try {
    const result = await syncGoogleReviewsFromApi();
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Google yorumları senkronize edilemedi.",
      },
      { status: 400 }
    );
  }
}

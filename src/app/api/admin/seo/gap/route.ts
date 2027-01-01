import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { getStoreFresh, saveCollection } from "@/lib/db";
import { analyzeCompetitorContentGap } from "@/lib/seo-engine/crawler";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request: Request) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      competitorUrl?: string;
      language?: string;
    };
    if (!body.competitorUrl?.trim()) {
      return NextResponse.json(
        { error: "Lütfen analiz edilecek rakip site adresini girin." },
        { status: 400 }
      );
    }

    const store = await getStoreFresh();
    const gapReport = await analyzeCompetitorContentGap(
      store,
      body.competitorUrl,
      body.language
    );

    const nextAutopilot = {
      ...store.seoAutopilot,
      contentGaps: [
        gapReport,
        ...(store.seoAutopilot.contentGaps || []),
      ].slice(0, 5),
    };

    await saveCollection("seoAutopilot", nextAutopilot);

    return NextResponse.json({
      ok: true,
      gapReport,
      seoAutopilot: nextAutopilot,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Rakip içerik boşluğu analizi başarısız.",
      },
      { status: 400 }
    );
  }
}

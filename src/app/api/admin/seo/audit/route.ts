import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { getStoreFresh, saveCollection } from "@/lib/db";
import { runSiteXRayAudit } from "@/lib/seo-engine/crawler";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request: Request) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      url?: string;
      language?: string;
      mode?: "self" | "url";
    };
    const store = await getStoreFresh();
    const report = await runSiteXRayAudit({
      store,
      url: body.url,
      mode: body.mode || (body.url?.trim() ? "url" : "self"),
      language: body.language || store.seoAutopilot.config.defaultLanguage || "tr",
    });

    const nextAutopilot = {
      ...store.seoAutopilot,
      audits: [report, ...store.seoAutopilot.audits].slice(0, 10),
    };
    await saveCollection("seoAutopilot", nextAutopilot);

    return NextResponse.json({
      ok: true,
      report,
      seoAutopilot: nextAutopilot,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Site SEO röntgeni çalıştırılırken hata oluştu.",
      },
      { status: 400 }
    );
  }
}

import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { getStoreFresh, saveCollection } from "@/lib/db";
import {
  checkKeywordRankWithSerper,
  syncGoogleSearchConsole,
} from "@/lib/seo-engine/integrations";
import type { SeoRankSnapshot } from "@/lib/types";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request: Request) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      action: "rank_check" | "manual_rank" | "gsc_sync";
      keyword?: string;
      position?: number | null;
      topCompetitor?: string;
    };

    const store = await getStoreFresh();
    const targetDomain =
      store.seoAutopilot.config.targetDomain || "www.ozturkrentacar.com";

    if (body.action === "manual_rank") {
      const keyword = (body.keyword || "").trim();
      if (!keyword) {
        return NextResponse.json(
          { error: "Anahtar kelime gerekli." },
          { status: 400 }
        );
      }
      const posNum =
        body.position === null || body.position === undefined
          ? null
          : Math.max(1, Math.min(100, Math.round(Number(body.position))));
      const snapshot: SeoRankSnapshot = {
        id: `rank-${Date.now()}`,
        keyword,
        targetDomain,
        position: Number.isNaN(posNum) ? null : posNum,
        topCompetitor: body.topCompetitor?.trim() || undefined,
        checkedAt: new Date().toISOString(),
        source: "manual",
      };
      const nextAutopilot = {
        ...store.seoAutopilot,
        rankHistory: [snapshot, ...store.seoAutopilot.rankHistory].slice(0, 120),
      };
      await saveCollection("seoAutopilot", nextAutopilot);
      return NextResponse.json({
        ok: true,
        message: `"${keyword}" sıralama kaydı eklendi.`,
        seoAutopilot: nextAutopilot,
      });
    }

    if (body.action === "rank_check") {
      const serperKey =
        store.settings.serperApiKey?.trim() ||
        process.env.SERPER_API_KEY?.trim() ||
        "";
      if (!serperKey) {
        return NextResponse.json(
          {
            error:
              "Canlı Google sıralama kontrolü için Site & API Ayarları'na ücretsiz Serper API anahtarı (serper.dev) ekleyin veya manuel sıralama girin.",
          },
          { status: 400 }
        );
      }

      const keywords = body.keyword?.trim()
        ? [body.keyword.trim()]
        : Array.from(
            new Set(
              [
                ...store.posts
                  .filter((p) => p.focusKeyword)
                  .map((p) => p.focusKeyword as string),
                ...store.seoAutopilot.topics.map((t) => t.focusKeyword),
              ].filter(Boolean)
            )
          ).slice(0, 5);

      if (keywords.length === 0) {
        return NextResponse.json(
          { error: "Kontrol edilecek odak anahtar kelime bulunamadı." },
          { status: 400 }
        );
      }

      const snapshots: SeoRankSnapshot[] = [];
      for (const kw of keywords) {
        const res = await checkKeywordRankWithSerper({
          keyword: kw,
          targetDomain,
          apiKey: serperKey,
          language: store.seoAutopilot.config.defaultLanguage || "tr",
        });
        snapshots.push({
          id: `rank-${Date.now()}-${snapshots.length}`,
          keyword: kw,
          targetDomain,
          position: res.position,
          topCompetitor: res.topCompetitor,
          checkedAt: new Date().toISOString(),
          source: "serper",
        });
      }

      const nextAutopilot = {
        ...store.seoAutopilot,
        rankHistory: [...snapshots, ...store.seoAutopilot.rankHistory].slice(
          0,
          120
        ),
      };
      await saveCollection("seoAutopilot", nextAutopilot);

      return NextResponse.json({
        ok: true,
        message: `${snapshots.length} anahtar kelime için canlı Google sıralaması güncellendi.`,
        seoAutopilot: nextAutopilot,
      });
    }

    if (body.action === "gsc_sync") {
      const siteUrl =
        store.settings.gscSiteUrl?.trim() ||
        process.env.GSC_SITE_URL?.trim() ||
        "";
      const accessToken =
        store.settings.gscAccessToken?.trim() ||
        process.env.GSC_ACCESS_TOKEN?.trim() ||
        "";
      if (!siteUrl || !accessToken) {
        return NextResponse.json(
          {
            error:
              "Google Search Console senkronizasyonu için Site & API Ayarları'na GSC Site URL ve Access Token girin.",
          },
          { status: 400 }
        );
      }
      const gscSnapshot = await syncGoogleSearchConsole({
        siteUrl,
        accessToken,
      });
      const nextAutopilot = {
        ...store.seoAutopilot,
        gscSnapshot,
      };
      await saveCollection("seoAutopilot", nextAutopilot);
      return NextResponse.json({
        ok: true,
        message: "Google Search Console verileri senkronize edildi.",
        seoAutopilot: nextAutopilot,
      });
    }

    return NextResponse.json({ error: "Geçersiz işlem." }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Sıralama / GSC işlemi başarısız.",
      },
      { status: 500 }
    );
  }
}

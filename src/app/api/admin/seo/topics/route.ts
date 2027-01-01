import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { getStoreFresh, saveCollection } from "@/lib/db";
import { discoverSeoTopics } from "@/lib/seo-engine/generator";
import { checkKeywordRankWithSerper } from "@/lib/seo-engine/integrations";
import { checkKeywordCannibalization } from "@/lib/seo-engine/scorer";
import type {
  PostCategory,
  SeoContentFormat,
  SeoCoverStyle,
  SeoTopicItem,
} from "@/lib/types";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request: Request) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      action: "discover" | "add_custom" | "add_from_audit";
      language?: string;
      count?: number;
      focusArea?: string;
      competitorDomain?: string;
      topic?: {
        title?: string;
        focusKeyword?: string;
        format?: SeoContentFormat;
        category?: PostCategory;
        coverStyle?: SeoCoverStyle;
        language?: string;
        scheduledDate?: string;
        estimatedVolume?: number;
        cpcStrength?: 1 | 2 | 3 | 4 | 5;
        targetWordCount?: number;
        forceAdd?: boolean;
      };
    };

    const store = await getStoreFresh();
    const warnings: string[] = [];
    let addedCount = 0;
    const nextTopics = [...store.seoAutopilot.topics];

    if (body.action === "discover") {
      let serperContext: string[] = [];
      const serperKey =
        store.settings.serperApiKey?.trim() ||
        process.env.SERPER_API_KEY?.trim() ||
        "";
      if (serperKey && (body.focusArea || body.competitorDomain)) {
        try {
          const query = body.competitorDomain
            ? `site:${body.competitorDomain.replace(/^https?:\/\//i, "")}`
            : body.focusArea || "gaziantep araç kiralama";
          const res = await checkKeywordRankWithSerper({
            keyword: query,
            targetDomain: store.seoAutopilot.config.targetDomain,
            apiKey: serperKey,
            language: body.language || store.seoAutopilot.config.defaultLanguage,
          });
          serperContext = [
            ...res.topResults.slice(0, 5).map((r) => `SERP: ${r.title}`),
            ...res.peopleAlsoAsk.map((q) => `Soru: ${q}`),
          ];
        } catch {
          warnings.push("Serper SERP verisi alınamadı, Gemini ile devam edildi.");
        }
      }

      const discovered = await discoverSeoTopics(store, {
        language: body.language || store.seoAutopilot.config.defaultLanguage || "tr",
        count: body.count || 5,
        focusArea: body.focusArea,
        competitorDomain: body.competitorDomain,
        serperContext,
      });

      if (discovered.skippedConflicts > 0) {
        warnings.push(
          `${discovered.skippedConflicts} öneri mevcut yazılarla çakıştığı için otomatik elendi.`
        );
      }

      nextTopics.unshift(...discovered.topics);
      addedCount = discovered.topics.length;
    } else if (body.action === "add_custom" || body.action === "add_from_audit") {
      const t = body.topic;
      const title = (t?.title || "").trim();
      const focusKeyword = (t?.focusKeyword || "").trim();
      if (!title || !focusKeyword) {
        return NextResponse.json(
          { error: "Başlık ve hedef anahtar kelime zorunludur." },
          { status: 400 }
        );
      }

      const check = checkKeywordCannibalization(
        focusKeyword,
        title,
        store.posts,
        nextTopics
      );
      if (check.hasConflict && !t?.forceAdd) {
        return NextResponse.json(
          {
            error: `Anahtar kelime çakışması tespit edildi: "${check.conflicts[0]?.title}" (${check.conflicts[0]?.reason})`,
            conflicts: check.conflicts,
          },
          { status: 409 }
        );
      }

      const newTopic: SeoTopicItem = {
        id: `topic-${Date.now()}`,
        title,
        focusKeyword,
        format: t?.format || "Rehber",
        category: t?.category || "Araç Kiralama İpuçları",
        language: t?.language || store.seoAutopilot.config.defaultLanguage || "tr",
        coverStyle:
          t?.coverStyle || store.seoAutopilot.config.defaultCoverStyle || "Editoryal",
        targetWordCount: Math.max(850, Number(t?.targetWordCount) || 1150),
        estimatedVolume: Math.max(0, Number(t?.estimatedVolume) || 400),
        cpcStrength: t?.cpcStrength || 3,
        searchIntent: "Bilgilendirici",
        status: t?.scheduledDate ? "queued" : "pool",
        scheduledDate: t?.scheduledDate || undefined,
        isCustomKeyword: body.action === "add_custom",
        source: body.action === "add_from_audit" ? "audit" : "custom",
        createdAt: new Date().toISOString(),
      };

      nextTopics.unshift(newTopic);
      addedCount = 1;
    } else {
      return NextResponse.json({ error: "Geçersiz işlem." }, { status: 400 });
    }

    const nextAutopilot = {
      ...store.seoAutopilot,
      topics: nextTopics,
    };
    await saveCollection("seoAutopilot", nextAutopilot);

    return NextResponse.json({
      ok: true,
      addedCount,
      warnings,
      seoAutopilot: nextAutopilot,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Konu işlemi sırasında hata oluştu.",
      },
      { status: 500 }
    );
  }
}

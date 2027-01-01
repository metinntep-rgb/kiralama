import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isAdminAuthenticated } from "@/lib/auth";
import { getStoreFresh, saveCollection } from "@/lib/db";
import { generateFullSeoArticle } from "@/lib/seo-engine/generator";
import type { SeoTopicItem } from "@/lib/types";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request: Request) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      topicId?: string;
      customTopic?: Partial<SeoTopicItem>;
      publishImmediately?: boolean;
    };

    const store = await getStoreFresh();
    let topic: SeoTopicItem | undefined;
    let isNewTopic = false;

    if (body.topicId) {
      topic = store.seoAutopilot.topics.find((t) => t.id === body.topicId);
      if (!topic) {
        return NextResponse.json(
          { error: "Seçilen konu bulunamadı." },
          { status: 404 }
        );
      }
    } else if (body.customTopic?.title && body.customTopic?.focusKeyword) {
      isNewTopic = true;
      topic = {
        id: `topic-${Date.now()}`,
        title: body.customTopic.title.trim(),
        focusKeyword: body.customTopic.focusKeyword.trim(),
        format: body.customTopic.format || "Rehber",
        category: body.customTopic.category || "Araç Kiralama İpuçları",
        language:
          body.customTopic.language ||
          store.seoAutopilot.config.defaultLanguage ||
          "tr",
        coverStyle:
          body.customTopic.coverStyle ||
          store.seoAutopilot.config.defaultCoverStyle ||
          "Editoryal",
        targetWordCount: body.customTopic.targetWordCount || 1150,
        estimatedVolume: body.customTopic.estimatedVolume || 500,
        cpcStrength: body.customTopic.cpcStrength || 3,
        searchIntent: body.customTopic.searchIntent || "Bilgilendirici",
        status: "generating",
        isCustomKeyword: true,
        source: "custom",
        createdAt: new Date().toISOString(),
      };
    } else {
      return NextResponse.json(
        { error: "Üretim için topicId veya customTopic gerekli." },
        { status: 400 }
      );
    }

    const publishImmediately =
      typeof body.publishImmediately === "boolean"
        ? body.publishImmediately
        : store.seoAutopilot.config.autoPublish &&
          !store.seoAutopilot.config.approvalMode;

    const result = await generateFullSeoArticle(
      store,
      topic,
      publishImmediately
    );

    const nextPosts = [result.post, ...store.posts];
    const updatedTopic: SeoTopicItem = {
      ...topic,
      status: publishImmediately ? "published" : "pending_approval",
      generatedPostId: result.post.id,
      seoScore: result.scoreReport.score,
    };

    const nextTopics = isNewTopic
      ? [updatedTopic, ...store.seoAutopilot.topics]
      : store.seoAutopilot.topics.map((t) =>
          t.id === updatedTopic.id ? updatedTopic : t
        );

    const nextAutopilot = {
      ...store.seoAutopilot,
      topics: nextTopics,
    };

    await Promise.all([
      saveCollection("posts", nextPosts),
      saveCollection("seoAutopilot", nextAutopilot),
    ]);

    revalidatePath("/blog");
    revalidatePath(`/blog/${result.post.slug}`);
    revalidatePath("/sitemap.xml");
    revalidatePath("/llms.txt");

    return NextResponse.json({
      ok: true,
      post: result.post,
      scoreReport: result.scoreReport,
      coverMethod: result.coverMethod,
      posts: nextPosts,
      seoAutopilot: nextAutopilot,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Makale üretilirken hata oluştu.",
      },
      { status: 500 }
    );
  }
}

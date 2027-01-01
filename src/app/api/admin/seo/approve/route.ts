import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isAdminAuthenticated } from "@/lib/auth";
import { getStoreFresh, saveCollection } from "@/lib/db";
import { getSiteUrl } from "@/lib/seo";
import { scoreArticleSeo } from "@/lib/seo-engine/scorer";
import {
  dispatchExternalWebhook,
  pingIndexNow,
  sendTelegramNotification,
} from "@/lib/seo-engine/dispatchers";
import {
  generateAndSaveCoverVisual,
  generateAndSaveInfographicVisual,
} from "@/lib/seo-engine/visuals";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request: Request) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      postId?: string;
      action:
        | "approve"
        | "unpublish"
        | "regenerate_cover"
        | "regenerate_infographic";
    };

    if (!body.postId) {
      return NextResponse.json({ error: "postId gerekli." }, { status: 400 });
    }

    const store = await getStoreFresh();
    const target = store.posts.find((p) => p.id === body.postId);
    if (!target) {
      return NextResponse.json({ error: "Makale bulunamadı." }, { status: 404 });
    }

    let updatedPost = { ...target };
    let nextTopics = [...store.seoAutopilot.topics];

    if (body.action === "approve") {
      updatedPost = {
        ...updatedPost,
        isPublished: true,
        approvalStatus: "published",
        publishedAt: updatedPost.publishedAt || new Date().toISOString().slice(0, 10),
      };
      nextTopics = nextTopics.map((t) =>
        t.generatedPostId === updatedPost.id || t.id === updatedPost.sourceTopicId
          ? { ...t, status: "published" }
          : t
      );
    } else if (body.action === "unpublish") {
      updatedPost = {
        ...updatedPost,
        isPublished: false,
        approvalStatus: "pending_approval",
      };
      nextTopics = nextTopics.map((t) =>
        t.generatedPostId === updatedPost.id || t.id === updatedPost.sourceTopicId
          ? { ...t, status: "pending_approval" }
          : t
      );
    } else if (body.action === "regenerate_cover") {
      const apiKey =
        store.settings.geminiApiKey?.trim() ||
        process.env.GEMINI_API_KEY?.trim();
      const res = await generateAndSaveCoverVisual({
        slug: updatedPost.slug,
        title: updatedPost.title,
        category: updatedPost.category,
        focusKeyword: updatedPost.focusKeyword,
        style:
          updatedPost.coverStyle ||
          store.seoAutopilot.config.defaultCoverStyle ||
          "Editoryal",
        brandName: store.settings.companyName,
        apiKey,
      });
      updatedPost.coverImage = res.url;
    } else if (body.action === "regenerate_infographic") {
      const faqs = updatedPost.faqs || [];
      const steps =
        faqs.length >= 2
          ? faqs.slice(0, 4).map((f) => ({
              title: f.question.slice(0, 42),
              detail: f.answer.slice(0, 96),
            }))
          : [
              { title: "Hızlı Planlama", detail: "Tarih ve araç grubunu belirleyin." },
              { title: "Ön Ödemesiz Onay", detail: "WhatsApp'tan müsaitlik teyidi alın." },
              { title: "7/24 Teslimat", detail: "GZT havalimanı veya ofisten teslim alın." },
              { title: "Tam Güvence", detail: "Kasko ve yol yardımıyla güvenle sürün." },
            ];
      const res = await generateAndSaveInfographicVisual({
        slug: updatedPost.slug,
        data: {
          headline: updatedPost.title.slice(0, 68),
          badge: updatedPost.format || "ÖZET İNFOGRAFİK",
          stats: [
            { label: "SEO Puanı", value: `${updatedPost.seoScore ?? 90} / 100` },
            { label: "Ödeme Modeli", value: "Ön Ödemesiz" },
            { label: "Destek Hattı", value: "7/24 GZT" },
          ],
          steps,
          takeaway: updatedPost.excerpt.slice(0, 140),
          brandName: store.settings.companyName,
          phoneDisplay: store.settings.phoneDisplay,
        },
      });
      updatedPost.infographicImage = res.url;
    } else {
      return NextResponse.json({ error: "Geçersiz işlem." }, { status: 400 });
    }

    const scoreReport = scoreArticleSeo(updatedPost, store.posts);
    updatedPost.seoScore = scoreReport.score;

    const nextPosts = store.posts.map((p) =>
      p.id === updatedPost.id ? updatedPost : p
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
    revalidatePath(`/blog/${updatedPost.slug}`);
    revalidatePath("/sitemap.xml");
    revalidatePath("/llms.txt");

    if (body.action === "approve") {
      const siteUrl = getSiteUrl();
      const postUrl = `${siteUrl}/blog/${updatedPost.slug}`;
      const cfg = store.seoAutopilot.config;
      const tasks: Array<Promise<unknown>> = [];

      if (cfg.enableIndexNow && cfg.indexNowKey?.trim()) {
        tasks.push(
          pingIndexNow({
            siteUrl,
            key: cfg.indexNowKey,
            urls: [postUrl, `${siteUrl}/blog`],
          })
        );
      }
      if (cfg.enableWebhookPublish && cfg.webhookUrl?.trim()) {
        tasks.push(
          dispatchExternalWebhook({
            webhookUrl: cfg.webhookUrl,
            webhookSecret:
              store.settings.seoWebhookSecret?.trim() ||
              process.env.SEO_WEBHOOK_SECRET?.trim(),
            event: "article.published",
            post: updatedPost,
            siteUrl,
          })
        );
      }
      const tgToken =
        store.settings.telegramBotToken?.trim() ||
        process.env.TELEGRAM_BOT_TOKEN?.trim() ||
        "";
      if (cfg.enableTelegramNotify && tgToken && cfg.telegramChatId?.trim()) {
        tasks.push(
          sendTelegramNotification({
            botToken: tgToken,
            chatId: cfg.telegramChatId,
            text: `✅ <b>Onaylandı &amp; Yayınlandı</b>\n<b>${updatedPost.title.replace(/[<>&]/g, "")}</b>\nSEO Skoru: ${updatedPost.seoScore ?? 0}/100\n${postUrl}`,
          })
        );
      }
      if (tasks.length > 0) {
        await Promise.allSettled(tasks);
      }
    }

    return NextResponse.json({
      ok: true,
      post: updatedPost,
      posts: nextPosts,
      seoAutopilot: nextAutopilot,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "İşlem sırasında hata oluştu.",
      },
      { status: 500 }
    );
  }
}

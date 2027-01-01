import { revalidatePath } from "next/cache";
import { saveCollection } from "@/lib/db";
import { getSiteUrl } from "@/lib/seo";
import type {
  BlogPost,
  SeoAutopilotStore,
  SeoCronLogEntry,
  SiteStore,
} from "@/lib/types";
import {
  discoverSeoTopics,
  generateFullSeoArticle,
} from "@/lib/seo-engine/generator";
import { autoScheduleTopics } from "@/lib/seo-engine/scheduler";
import {
  dispatchExternalWebhook,
  pingIndexNow,
  sendTelegramNotification,
} from "@/lib/seo-engine/dispatchers";

export interface AutopilotCycleResult {
  ok: boolean;
  processed: number;
  refilledCount: number;
  scheduledCount: number;
  logEntry: SeoCronLogEntry;
  post?: BlogPost;
  posts: BlogPost[];
  seoAutopilot: SeoAutopilotStore;
}

export async function runSeoAutopilotCycle(
  store: SiteStore,
  options: { trigger: "cron" | "manual"; forceGenerateNext?: boolean }
): Promise<AutopilotCycleResult> {
  const siteUrl = getSiteUrl();
  const today = new Date().toISOString().slice(0, 10);
  const nowIso = new Date().toISOString();
  const config = store.seoAutopilot.config;

  let nextTopics = [...store.seoAutopilot.topics];
  let nextPosts = [...store.posts];
  let refilledCount = 0;
  let scheduledCount = 0;
  const notes: string[] = [];

  // 1. Auto-Refill when active queue + pool drops below threshold
  const activeCount = nextTopics.filter(
    (t) => t.status === "pool" || t.status === "queued"
  ).length;

  if (config.autoRefillQueue && activeCount < (config.minQueueThreshold || 3)) {
    try {
      const discovered = await discoverSeoTopics(
        {
          ...store,
          seoAutopilot: { ...store.seoAutopilot, topics: nextTopics },
        },
        {
          language: config.defaultLanguage || "tr",
          count: 5,
        }
      );
      if (discovered.topics.length > 0) {
        nextTopics = [...discovered.topics, ...nextTopics];
        refilledCount = discovered.topics.length;
        notes.push(`${refilledCount} yeni konu havuza eklendi.`);
      }
    } catch (err) {
      notes.push(
        `Otomatik konu yenileme atlandı: ${err instanceof Error ? err.message : "hata"}`
      );
    }
  }

  // 2. Auto-Schedule unscheduled pool items
  if (config.autoSchedulePool) {
    const sched = autoScheduleTopics(
      nextTopics,
      config.publishFrequencyDays || 3,
      today,
      30
    );
    nextTopics = sched.topics;
    scheduledCount = sched.scheduledCount;
    if (scheduledCount > 0) {
      notes.push(`${scheduledCount} konu 30 günlük takvime yerleştirildi.`);
    }
  }

  // 3. Find due topic (or next topic if forced manually)
  const dueTopic =
    nextTopics
      .filter(
        (t) => t.status === "queued" && t.scheduledDate && t.scheduledDate <= today
      )
      .sort((a, b) =>
        (a.scheduledDate || "").localeCompare(b.scheduledDate || "")
      )[0] ||
    (options.trigger === "manual" && options.forceGenerateNext
      ? nextTopics
          .filter((t) => t.status === "queued" || t.status === "pool")
          .sort((a, b) =>
            (a.scheduledDate || "9999-99-99").localeCompare(
              b.scheduledDate || "9999-99-99"
            )
          )[0]
      : undefined);

  if (!dueTopic) {
    const summary =
      notes.length > 0
        ? `Bugün için zamanı gelen konu yok. ${notes.join(" ")}`
        : "Bugün için zamanı gelen planlı konu bulunmadı.";

    const logEntry: SeoCronLogEntry = {
      id: `log-${Date.now()}`,
      ranAt: nowIso,
      trigger: options.trigger,
      status: "skipped",
      summary,
      refilledCount,
      scheduledCount,
    };

    const nextAutopilot: SeoAutopilotStore = {
      ...store.seoAutopilot,
      config: {
        ...config,
        lastCronRunAt: nowIso,
        lastCronSummary: summary,
      },
      topics: nextTopics,
      cronLogs: [logEntry, ...(store.seoAutopilot.cronLogs || [])].slice(0, 20),
    };

    await saveCollection("seoAutopilot", nextAutopilot);
    return {
      ok: true,
      processed: 0,
      refilledCount,
      scheduledCount,
      logEntry,
      posts: nextPosts,
      seoAutopilot: nextAutopilot,
    };
  }

  // 4. Generate article + visuals + smart internal links
  const publishImmediately = config.autoPublish && !config.approvalMode;
  const workingStore: SiteStore = {
    ...store,
    posts: nextPosts,
    seoAutopilot: { ...store.seoAutopilot, topics: nextTopics },
  };

  const result = await generateFullSeoArticle(
    workingStore,
    dueTopic,
    publishImmediately
  );

  nextPosts = [result.post, ...nextPosts];
  nextTopics = nextTopics.map((t) =>
    t.id === dueTopic.id
      ? {
          ...t,
          status: publishImmediately
            ? ("published" as const)
            : ("pending_approval" as const),
          generatedPostId: result.post.id,
          seoScore: result.scoreReport.score,
        }
      : t
  );

  // 5. Optional post-generation dispatchers
  let indexNowOk: boolean | undefined;
  let webhookOk: boolean | undefined;
  let telegramOk: boolean | undefined;
  const postUrl = `${siteUrl}/blog/${result.post.slug}`;

  if (publishImmediately && config.enableIndexNow && config.indexNowKey?.trim()) {
    const idx = await pingIndexNow({
      siteUrl,
      key: config.indexNowKey,
      urls: [postUrl, `${siteUrl}/blog`],
    });
    indexNowOk = idx.ok;
    if (!idx.ok) notes.push(`IndexNow: ${idx.detail}`);
  }

  if (
    publishImmediately &&
    config.enableWebhookPublish &&
    config.webhookUrl?.trim()
  ) {
    const wh = await dispatchExternalWebhook({
      webhookUrl: config.webhookUrl,
      webhookSecret:
        store.settings.seoWebhookSecret?.trim() ||
        process.env.SEO_WEBHOOK_SECRET?.trim(),
      event: "article.published",
      post: result.post,
      siteUrl,
    });
    webhookOk = wh.ok;
    if (!wh.ok) notes.push(`Webhook: ${wh.detail}`);
  }

  const tgToken =
    store.settings.telegramBotToken?.trim() ||
    process.env.TELEGRAM_BOT_TOKEN?.trim() ||
    "";
  if (config.enableTelegramNotify && tgToken && config.telegramChatId?.trim()) {
    const tg = await sendTelegramNotification({
      botToken: tgToken,
      chatId: config.telegramChatId,
      text: [
        publishImmediately
          ? "🚀 <b>Yeni SEO Makalesi Yayınlandı</b>"
          : "📝 <b>Yeni SEO Taslağı Onay Bekliyor</b>",
        `<b>Başlık:</b> ${result.post.title.replace(/[<>&]/g, "")}`,
        `<b>SEO Skoru:</b> ${result.scoreReport.score}/100`,
        `<b>Anahtar Kelime:</b> ${(result.post.focusKeyword || "").replace(/[<>&]/g, "")}`,
        publishImmediately ? `<b>Link:</b> ${postUrl}` : "Panelden inceleyip onaylayabilirsiniz.",
      ].join("\n"),
    });
    telegramOk = tg.ok;
  }

  const baseSummary = publishImmediately
    ? `"${result.post.title}" üretildi ve yayınlandı (${result.scoreReport.score}/100).`
    : `"${result.post.title}" üretildi ve onay bekliyor (${result.scoreReport.score}/100).`;
  const summary =
    notes.length > 0 ? `${baseSummary} ${notes.join(" ")}` : baseSummary;

  const logEntry: SeoCronLogEntry = {
    id: `log-${Date.now()}`,
    ranAt: nowIso,
    trigger: options.trigger,
    status: "ok",
    summary,
    generatedPostId: result.post.id,
    refilledCount,
    scheduledCount,
    indexNowOk,
    webhookOk,
    telegramOk,
  };

  const nextAutopilot: SeoAutopilotStore = {
    ...store.seoAutopilot,
    config: {
      ...config,
      lastCronRunAt: nowIso,
      lastCronSummary: summary,
    },
    topics: nextTopics,
    cronLogs: [logEntry, ...(store.seoAutopilot.cronLogs || [])].slice(0, 20),
  };

  await Promise.all([
    saveCollection("posts", nextPosts),
    saveCollection("seoAutopilot", nextAutopilot),
  ]);

  revalidatePath("/blog");
  revalidatePath(`/blog/${result.post.slug}`);
  revalidatePath("/sitemap.xml");
  revalidatePath("/llms.txt");

  return {
    ok: true,
    processed: 1,
    refilledCount,
    scheduledCount,
    logEntry,
    post: result.post,
    posts: nextPosts,
    seoAutopilot: nextAutopilot,
  };
}

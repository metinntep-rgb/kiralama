import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { getStoreFresh, saveCollection } from "@/lib/db";
import { getSiteUrl } from "@/lib/seo";
import { runSeoAutopilotCycle } from "@/lib/seo-engine/autopilot-runner";
import { autoScheduleTopics } from "@/lib/seo-engine/scheduler";
import {
  dispatchExternalWebhook,
  pingIndexNow,
  sendTelegramNotification,
} from "@/lib/seo-engine/dispatchers";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request: Request) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      action:
        | "run_now"
        | "auto_schedule"
        | "test_indexnow"
        | "test_webhook"
        | "test_telegram";
      forceGenerateNext?: boolean;
      frequencyDays?: number;
    };

    const store = await getStoreFresh();
    const siteUrl = getSiteUrl();
    const config = store.seoAutopilot.config;

    if (body.action === "run_now") {
      const res = await runSeoAutopilotCycle(store, {
        trigger: "manual",
        forceGenerateNext: Boolean(body.forceGenerateNext),
      });
      return NextResponse.json(res);
    }

    if (body.action === "auto_schedule") {
      const freq = Math.max(
        1,
        Math.min(14, Math.round(body.frequencyDays || config.publishFrequencyDays || 3))
      );
      const sched = autoScheduleTopics(store.seoAutopilot.topics, freq);
      const nextAutopilot = {
        ...store.seoAutopilot,
        config: {
          ...config,
          publishFrequencyDays: freq,
        },
        topics: sched.topics,
      };
      await saveCollection("seoAutopilot", nextAutopilot);
      return NextResponse.json({
        ok: true,
        scheduledCount: sched.scheduledCount,
        seoAutopilot: nextAutopilot,
        message:
          sched.scheduledCount > 0
            ? `${sched.scheduledCount} konu ${freq} günde bir olacak şekilde takvime yerleştirildi.`
            : "Takvimde yerleştirmeyi bekleyen tarihsiz konu bulunmadı.",
      });
    }

    if (body.action === "test_indexnow") {
      const latestPublished = store.posts.find((p) => p.isPublished);
      const urls = [
        `${siteUrl}/blog`,
        ...(latestPublished ? [`${siteUrl}/blog/${latestPublished.slug}`] : []),
      ];
      const res = await pingIndexNow({
        siteUrl,
        key: config.indexNowKey,
        urls,
      });
      return NextResponse.json(res, { status: res.ok ? 200 : 400 });
    }

    if (body.action === "test_webhook") {
      if (!config.webhookUrl?.trim()) {
        return NextResponse.json(
          { ok: false, detail: "Önce geçerli bir Webhook URL girip kaydedin." },
          { status: 400 }
        );
      }
      const samplePost = store.posts[0];
      if (!samplePost) {
        return NextResponse.json(
          { ok: false, detail: "Test için en az 1 blog yazısı gerekli." },
          { status: 400 }
        );
      }
      const res = await dispatchExternalWebhook({
        webhookUrl: config.webhookUrl,
        webhookSecret:
          store.settings.seoWebhookSecret?.trim() ||
          process.env.SEO_WEBHOOK_SECRET?.trim(),
        event: "webhook.test",
        post: samplePost,
        siteUrl,
      });
      return NextResponse.json(res, { status: res.ok ? 200 : 400 });
    }

    if (body.action === "test_telegram") {
      const token =
        store.settings.telegramBotToken?.trim() ||
        process.env.TELEGRAM_BOT_TOKEN?.trim() ||
        "";
      const chatId = config.telegramChatId?.trim() || "";
      if (!token || !chatId) {
        return NextResponse.json(
          {
            ok: false,
            detail:
              "Telegram Bot Token (Ayarlar sekmesinden) ve Chat ID girip kaydedin.",
          },
          { status: 400 }
        );
      }
      const res = await sendTelegramNotification({
        botToken: token,
        chatId,
        text: `✅ <b>Öztürk Rent A Car SEO Otopilot</b>\nTelegram bildirim bağlantısı başarıyla test edildi!\nSite: ${siteUrl}`,
      });
      return NextResponse.json(res, { status: res.ok ? 200 : 400 });
    }

    return NextResponse.json({ error: "Geçersiz işlem." }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Otopilot işlemi başarısız.",
      },
      { status: 500 }
    );
  }
}

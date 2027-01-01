import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { timingSafeStringEqual } from "@/lib/auth";
import { getStoreFresh, saveCollection } from "@/lib/db";
import { generateFullSeoArticle } from "@/lib/seo-engine/generator";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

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
    const store = await getStoreFresh();
    const today = new Date().toISOString().slice(0, 10);

    const dueTopic = store.seoAutopilot.topics
      .filter(
        (t) =>
          t.status === "queued" &&
          t.scheduledDate &&
          t.scheduledDate <= today
      )
      .sort((a, b) => (a.scheduledDate || "").localeCompare(b.scheduledDate || ""))[0];

    const nowIso = new Date().toISOString();

    if (!dueTopic) {
      const nextAutopilot = {
        ...store.seoAutopilot,
        config: {
          ...store.seoAutopilot.config,
          lastCronRunAt: nowIso,
          lastCronSummary: "Bugün için zamanı gelen planlı konu bulunmadı.",
        },
      };
      await saveCollection("seoAutopilot", nextAutopilot);
      return NextResponse.json({
        ok: true,
        processed: 0,
        message: "No due topics",
      });
    }

    const publishImmediately =
      store.seoAutopilot.config.autoPublish &&
      !store.seoAutopilot.config.approvalMode;

    const result = await generateFullSeoArticle(
      store,
      dueTopic,
      publishImmediately
    );

    const nextPosts = [result.post, ...store.posts];
    const nextTopics = store.seoAutopilot.topics.map((t) =>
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

    const summary = publishImmediately
      ? `"${result.post.title}" otomatik üretildi ve yayınlandı (${result.scoreReport.score}/100).`
      : `"${result.post.title}" üretildi ve onayınıza sunuldu (${result.scoreReport.score}/100).`;

    const nextAutopilot = {
      ...store.seoAutopilot,
      config: {
        ...store.seoAutopilot.config,
        lastCronRunAt: nowIso,
        lastCronSummary: summary,
      },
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
      processed: 1,
      postId: result.post.id,
      status: result.post.approvalStatus,
      summary,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        message:
          err instanceof Error ? err.message : "SEO cron execution failed",
      },
      { status: 200 }
    );
  }
}

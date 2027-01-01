import { NextResponse } from "next/server";
import { timingSafeStringEqual } from "@/lib/auth";
import { getStoreFresh, saveCollection } from "@/lib/db";
import { runSeoAutopilotCycle } from "@/lib/seo-engine/autopilot-runner";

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
    const res = await runSeoAutopilotCycle(store, { trigger: "cron" });
    return NextResponse.json({
      ok: res.ok,
      processed: res.processed,
      refilledCount: res.refilledCount,
      scheduledCount: res.scheduledCount,
      postId: res.post?.id,
      status: res.post?.approvalStatus,
      summary: res.logEntry.summary,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "SEO cron execution failed";
    try {
      const store = await getStoreFresh();
      const nowIso = new Date().toISOString();
      await saveCollection("seoAutopilot", {
        ...store.seoAutopilot,
        config: {
          ...store.seoAutopilot.config,
          lastCronRunAt: nowIso,
          lastCronSummary: `Hata: ${message}`,
        },
        cronLogs: [
          {
            id: `log-${Date.now()}`,
            ranAt: nowIso,
            trigger: "cron" as const,
            status: "error" as const,
            summary: message,
          },
          ...(store.seoAutopilot.cronLogs || []),
        ].slice(0, 20),
      });
    } catch {
      // ignore secondary log write failure
    }
    return NextResponse.json({ ok: false, message }, { status: 200 });
  }
}

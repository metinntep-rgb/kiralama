import { NextResponse } from "next/server";
import { isTrackableAnalyticsPath } from "@/lib/analytics-tags";
import { updateAnalyticsAtomically } from "@/lib/db";
import type { VisitSession } from "@/lib/types";

export const dynamic = "force-dynamic";

interface TrackBody {
  type?: "pageview" | "exit" | "cta";
  sessionId?: string;
  path?: string;
  referrer?: string;
  device?: "Mobil" | "Masaüstü";
  durationSec?: number;
  ctaLabel?: string;
}

const MAX_SESSIONS = 400;
const MAX_BODY_BYTES = 2048;
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 60;
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function isTrackRateLimited(request: Request): boolean {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip =
    forwarded?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "unknown";
  const now = Date.now();
  const bucket = rateBuckets.get(ip);
  if (!bucket || now >= bucket.resetAt) {
    rateBuckets.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return false;
  }
  bucket.count += 1;
  return bucket.count > RATE_MAX_REQUESTS;
}

export async function POST(request: Request) {
  try {
    if (isTrackRateLimited(request)) {
      return NextResponse.json({ ok: true }, { status: 202 });
    }

    const raw = await request.text();
    if (!raw || raw.length > MAX_BODY_BYTES) {
      return NextResponse.json({ ok: true });
    }
    const body = JSON.parse(raw) as TrackBody;

    if (
      body.type !== "pageview" &&
      body.type !== "exit" &&
      body.type !== "cta"
    ) {
      return NextResponse.json({ ok: true });
    }

    const cleanPath = (typeof body.path === "string" ? body.path : "/").slice(
      0,
      140
    );
    if (!isTrackableAnalyticsPath(cleanPath)) {
      return NextResponse.json({ ok: true });
    }

    const sessionId = (
      typeof body.sessionId === "string" ? body.sessionId : ""
    )
      .trim()
      .slice(0, 64);
    if (!sessionId) {
      return NextResponse.json({ ok: true });
    }

    const nowIso = new Date().toISOString();
    const safeDuration =
      typeof body.durationSec === "number" &&
      Number.isFinite(body.durationSec) &&
      body.durationSec >= 0 &&
      body.durationSec <= 86400
        ? Math.round(body.durationSec)
        : 0;

    await updateAnalyticsAtomically((analytics) => {
      const sessions = [...analytics.sessions];
      const idx = sessions.findIndex((s) => s.sessionId === sessionId);
      let session: VisitSession;

      if (idx === -1) {
        session = {
          sessionId,
          startedAt: nowIso,
          lastActiveAt: nowIso,
          durationSec: safeDuration,
          entryPage: cleanPath,
          exitPage: cleanPath,
          pagesVisited: [cleanPath],
          referrer: (
            typeof body.referrer === "string" ? body.referrer : "Doğrudan"
          ).slice(0, 140),
          device: body.device === "Mobil" ? "Mobil" : "Masaüstü",
          ctaClicks: 0,
        };
        sessions.unshift(session);
        if (sessions.length > MAX_SESSIONS) {
          sessions.length = MAX_SESSIONS;
        }
      } else {
        session = { ...sessions[idx] };
        session.lastActiveAt = nowIso;
        if (safeDuration > 0) {
          session.durationSec = Math.max(session.durationSec, safeDuration);
        }
        session.exitPage = cleanPath;
        if (
          body.type === "pageview" &&
          session.pagesVisited[session.pagesVisited.length - 1] !== cleanPath
        ) {
          session.pagesVisited = [...session.pagesVisited.slice(-19), cleanPath];
        }
        sessions[idx] = session;
      }

      let totalPageViews = analytics.totalPageViews;
      let totalCtaClicks = analytics.totalCtaClicks;

      if (body.type === "pageview") {
        totalPageViews += 1;
      } else if (body.type === "cta") {
        totalCtaClicks += 1;
        session.ctaClicks += 1;
        if (typeof body.ctaLabel === "string" && body.ctaLabel) {
          session.lastCtaLabel = body.ctaLabel.slice(0, 80);
        }
      }

      return {
        totalPageViews,
        totalCtaClicks,
        sessions,
      };
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[analytics/track] failed:", err);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}

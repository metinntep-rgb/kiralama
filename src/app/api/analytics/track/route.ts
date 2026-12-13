import { NextResponse } from "next/server";
import { getCollection, saveCollection } from "@/lib/db";
import type { VisitSession } from "@/lib/types";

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

export async function POST(request: Request) {
  try {
    const raw = await request.text();
    if (!raw) return NextResponse.json({ ok: true });
    const body = JSON.parse(raw) as TrackBody;

    const cleanPath = (body.path || "/").slice(0, 140);
    if (cleanPath.startsWith("/panel") || cleanPath.startsWith("/api")) {
      return NextResponse.json({ ok: true });
    }

    const sessionId = (body.sessionId || "").trim().slice(0, 64);
    if (!sessionId) {
      return NextResponse.json({ ok: true });
    }

    const analytics = await getCollection("analytics");
    const nowIso = new Date().toISOString();

    const idx = analytics.sessions.findIndex((s) => s.sessionId === sessionId);
    let session: VisitSession;

    if (idx === -1) {
      session = {
        sessionId,
        startedAt: nowIso,
        lastActiveAt: nowIso,
        durationSec: Math.max(0, Math.round(body.durationSec || 0)),
        entryPage: cleanPath,
        exitPage: cleanPath,
        pagesVisited: [cleanPath],
        referrer: (body.referrer || "Doğrudan").slice(0, 140),
        device: body.device === "Mobil" ? "Mobil" : "Masaüstü",
        ctaClicks: 0,
      };
      analytics.sessions.unshift(session);
      if (analytics.sessions.length > MAX_SESSIONS) {
        analytics.sessions = analytics.sessions.slice(0, MAX_SESSIONS);
      }
    } else {
      session = analytics.sessions[idx];
      session.lastActiveAt = nowIso;
      if (typeof body.durationSec === "number" && body.durationSec >= 0) {
        session.durationSec = Math.max(
          session.durationSec,
          Math.round(body.durationSec)
        );
      }
      session.exitPage = cleanPath;
      if (
        body.type === "pageview" &&
        session.pagesVisited[session.pagesVisited.length - 1] !== cleanPath
      ) {
        session.pagesVisited = [...session.pagesVisited.slice(-19), cleanPath];
      }
    }

    if (body.type === "pageview") {
      analytics.totalPageViews += 1;
    } else if (body.type === "cta") {
      analytics.totalCtaClicks += 1;
      session.ctaClicks += 1;
      if (body.ctaLabel) {
        session.lastCtaLabel = body.ctaLabel.slice(0, 80);
      }
    }

    await saveCollection("analytics", analytics);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: true });
  }
}

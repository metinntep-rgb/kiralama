import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { getStoreFresh, saveCollection } from "@/lib/db";
import {
  normalizeRoutePath,
  validateRedirectRule,
} from "@/lib/seo-engine/redirects";
import type { SeoRedirectRule } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      action: "add" | "toggle" | "delete" | "dismiss_404" | "clear_404";
      fromPath?: string;
      toPath?: string;
      statusCode?: 301 | 308;
      id?: string;
      path?: string;
    };

    const store = await getStoreFresh();
    let nextRedirects = [...(store.seoAutopilot.redirects || [])];
    let nextLogs = [...(store.seoAutopilot.notFoundLogs || [])];
    let message = "İşlem tamamlandı.";

    if (body.action === "add") {
      const check = validateRedirectRule(body.fromPath || "", body.toPath || "");
      if (!check.ok) {
        return NextResponse.json({ error: check.error }, { status: 400 });
      }
      const existing = nextRedirects.find(
        (r) => normalizeRoutePath(r.fromPath) === check.fromPath
      );
      if (existing) {
        nextRedirects = nextRedirects.map((r) =>
          r.id === existing.id
            ? {
                ...r,
                toPath: check.toPath,
                isActive: true,
                statusCode: body.statusCode === 301 ? 301 : 308,
              }
            : r
        );
        message = `${check.fromPath} yönlendirmesi ${check.toPath} olarak güncellendi.`;
      } else {
        const rule: SeoRedirectRule = {
          id: `redir-${Date.now()}`,
          fromPath: check.fromPath,
          toPath: check.toPath,
          statusCode: body.statusCode === 301 ? 301 : 308,
          isActive: true,
          hits: 0,
          createdAt: new Date().toISOString(),
        };
        nextRedirects.unshift(rule);
        message = `${check.fromPath} → ${check.toPath} yönlendirmesi aktif edildi.`;
      }

      nextLogs = nextLogs.map((l) =>
        normalizeRoutePath(l.path) === check.fromPath
          ? { ...l, resolved: true, suggestedTarget: check.toPath }
          : l
      );
    } else if (body.action === "toggle") {
      if (!body.id) {
        return NextResponse.json({ error: "id gerekli." }, { status: 400 });
      }
      nextRedirects = nextRedirects.map((r) =>
        r.id === body.id ? { ...r, isActive: !r.isActive } : r
      );
      message = "Yönlendirme durumu güncellendi.";
    } else if (body.action === "delete") {
      if (!body.id) {
        return NextResponse.json({ error: "id gerekli." }, { status: 400 });
      }
      nextRedirects = nextRedirects.filter((r) => r.id !== body.id);
      message = "Yönlendirme silindi.";
    } else if (body.action === "dismiss_404") {
      const target = normalizeRoutePath(body.path || "");
      nextLogs = nextLogs.filter((l) => normalizeRoutePath(l.path) !== target);
      message = "404 kaydı temizlendi.";
    } else if (body.action === "clear_404") {
      nextLogs = [];
      message = "Tüm 404 kayıtları temizlendi.";
    } else {
      return NextResponse.json({ error: "Geçersiz işlem." }, { status: 400 });
    }

    const nextAutopilot = {
      ...store.seoAutopilot,
      redirects: nextRedirects,
      notFoundLogs: nextLogs,
    };

    await saveCollection("seoAutopilot", nextAutopilot);

    return NextResponse.json({
      ok: true,
      message,
      seoAutopilot: nextAutopilot,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Yönlendirme işlemi sırasında hata oluştu.",
      },
      { status: 500 }
    );
  }
}

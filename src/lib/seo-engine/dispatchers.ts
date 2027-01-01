import crypto from "node:crypto";
import dns from "node:dns/promises";
import type { BlogPost } from "@/lib/types";
import { isPrivateIpAddress, validateAuditUrl } from "@/lib/seo-engine/audit-parser";
import {
  exportArticleAsHtml,
  exportArticleAsMarkdown,
} from "@/lib/seo-engine/scorer";

export async function pingIndexNow(params: {
  siteUrl: string;
  key: string;
  urls: string[];
}): Promise<{ ok: boolean; status: number; detail: string }> {
  const key = params.key.trim();
  const cleanUrls = params.urls.filter((u) => /^https?:\/\//i.test(u));
  if (!key || cleanUrls.length === 0) {
    return {
      ok: false,
      status: 0,
      detail: "IndexNow anahtarı veya gönderilecek URL eksik.",
    };
  }

  let host = "";
  let cleanSite = "";
  try {
    const parsed = new URL(params.siteUrl);
    host = parsed.host;
    cleanSite = parsed.origin;
  } catch {
    return { ok: false, status: 0, detail: "Geçersiz siteUrl." };
  }

  try {
    const res = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({
        host,
        key,
        keyLocation: `${cleanSite}/indexnow-key.txt`,
        urlList: cleanUrls,
      }),
      signal: AbortSignal.timeout(6000),
    });

    if (res.ok || res.status === 202) {
      return {
        ok: true,
        status: res.status,
        detail: `${cleanUrls.length} URL IndexNow'a başarıyla bildirildi (HTTP ${res.status}).`,
      };
    }
    return {
      ok: false,
      status: res.status,
      detail: `IndexNow yanıtı: HTTP ${res.status}`,
    };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      detail:
        err instanceof Error ? err.message : "IndexNow bağlantısı kurulamadı.",
    };
  }
}

async function assertWebhookTargetSafe(rawUrl: string): Promise<URL> {
  const validated = validateAuditUrl(rawUrl);
  if (!validated.ok) {
    throw new Error(validated.error);
  }
  const host = validated.url.hostname;
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.includes(":")) {
    if (isPrivateIpAddress(host)) {
      throw new Error("Webhook hedefi özel/yerel IP olamaz.");
    }
    return validated.url;
  }
  const records = await dns.lookup(host, { all: true });
  if (
    records.length === 0 ||
    records.some((r) => isPrivateIpAddress(r.address))
  ) {
    throw new Error("Webhook alan adı güvenlik nedeniyle engellendi.");
  }
  return validated.url;
}

export async function dispatchExternalWebhook(params: {
  webhookUrl: string;
  webhookSecret?: string;
  event: "article.published" | "article.pending" | "webhook.test";
  post: BlogPost;
  siteUrl: string;
}): Promise<{ ok: boolean; status: number; detail: string }> {
  try {
    const safeUrl = await assertWebhookTargetSafe(params.webhookUrl);
    const canonicalUrl = `${params.siteUrl.replace(/\/+$/, "")}/blog/${params.post.slug}`;

    const payload = {
      event: params.event,
      sentAt: new Date().toISOString(),
      siteUrl: params.siteUrl,
      canonicalUrl,
      post: {
        id: params.post.id,
        slug: params.post.slug,
        title: params.post.title,
        excerpt: params.post.excerpt,
        category: params.post.category,
        focusKeyword: params.post.focusKeyword,
        seoTitle: params.post.seoTitle,
        seoDescription: params.post.seoDescription,
        seoScore: params.post.seoScore,
        coverImage: params.post.coverImage,
        infographicImage: params.post.infographicImage,
        faqs: params.post.faqs || [],
        publishedAt: params.post.publishedAt,
        isPublished: params.post.isPublished,
      },
      markdown: exportArticleAsMarkdown(params.post, params.siteUrl),
      html: exportArticleAsHtml(params.post, params.siteUrl),
    };

    const bodyStr = JSON.stringify(payload);
    const headers: Record<string, string> = {
      "Content-Type": "application/json; charset=utf-8",
      "X-SeoAutopilot-Event": params.event,
    };

    if (params.webhookSecret?.trim()) {
      const sig = crypto
        .createHmac("sha256", params.webhookSecret.trim())
        .update(bodyStr)
        .digest("hex");
      headers["X-SeoAutopilot-Signature"] = `sha256=${sig}`;
    }

    const res = await fetch(safeUrl.toString(), {
      method: "POST",
      headers,
      body: bodyStr,
      signal: AbortSignal.timeout(8000),
    });

    return {
      ok: res.ok,
      status: res.status,
      detail: res.ok
        ? `Webhook başarıyla iletildi (HTTP ${res.status}).`
        : `Webhook hatası (HTTP ${res.status}).`,
    };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      detail: err instanceof Error ? err.message : "Webhook gönderilemedi.",
    };
  }
}

export async function sendTelegramNotification(params: {
  botToken: string;
  chatId: string;
  text: string;
}): Promise<{ ok: boolean; detail: string }> {
  const token = params.botToken.trim();
  const chatId = params.chatId.trim();
  if (!token || !chatId) {
    return { ok: false, detail: "Telegram Bot Token veya Chat ID eksik." };
  }

  try {
    const res = await fetch(
      `https://api.telegram.org/bot${encodeURIComponent(token)}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text: params.text,
          parse_mode: "HTML",
          disable_web_page_preview: true,
        }),
        signal: AbortSignal.timeout(6000),
      }
    );

    if (res.ok) {
      return { ok: true, detail: "Telegram bildirimi gönderildi." };
    }
    return { ok: false, detail: `Telegram API hatası (HTTP ${res.status}).` };
  } catch (err) {
    return {
      ok: false,
      detail:
        err instanceof Error ? err.message : "Telegram bildirimi gönderilemedi.",
    };
  }
}

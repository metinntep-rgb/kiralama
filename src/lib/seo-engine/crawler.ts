import dns from "node:dns/promises";
import { GoogleGenAI } from "@google/genai";
import { getSiteUrl } from "@/lib/seo";
import type {
  PostCategory,
  SeoBrandProfile,
  SeoContentFormat,
  SeoContentGapItem,
  SeoContentGapReport,
  SeoSitemapDuplicate,
  SeoSiteAuditReport,
  SeoSuggestedTopic,
  SiteStore,
} from "@/lib/types";
import {
  analyzeHtmlFor23PointAudit,
  extractHtmlTitle,
  isPrivateIpAddress,
  validateAuditUrl,
} from "@/lib/seo-engine/audit-parser";
import { checkKeywordCannibalization } from "@/lib/seo-engine/scorer";

const MAX_RESPONSE_BYTES = 1_500_000;

async function assertHostSafe(hostname: string): Promise<boolean> {
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(hostname) || hostname.includes(":")) {
    return !isPrivateIpAddress(hostname);
  }
  try {
    const records = await dns.lookup(hostname, { all: true });
    if (records.length === 0) return false;
    return records.every((rec) => !isPrivateIpAddress(rec.address));
  } catch {
    return false;
  }
}

async function safeFetchText(
  urlStr: string,
  timeoutMs = 8000
): Promise<{ ok: boolean; status: number; text: string; elapsedMs: number; finalUrl: string }> {
  const validated = validateAuditUrl(urlStr);
  if (!validated.ok) {
    return { ok: false, status: 0, text: "", elapsedMs: 0, finalUrl: urlStr };
  }
  const safeHost = await assertHostSafe(validated.url.hostname);
  if (!safeHost) {
    throw new Error("Güvenlik nedeniyle bu alan adı (özel/yerel IP) taranamaz.");
  }

  const start = Date.now();
  try {
    const res = await fetch(validated.url.toString(), {
      method: "GET",
      redirect: "follow",
      signal: AbortSignal.timeout(timeoutMs),
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; OzturkSEOBot/1.0; +https://www.ozturkrentacar.com)",
        Accept: "text/html,application/xml,text/plain;q=0.9,*/*;q=0.8",
      },
    });
    const finalParsed = validateAuditUrl(res.url || validated.url.toString());
    if (!finalParsed.ok || !(await assertHostSafe(finalParsed.url.hostname))) {
      throw new Error("Yönlendirme hedefi güvenlik nedeniyle engellendi.");
    }
    const rawText = await res.text();
    return {
      ok: res.ok,
      status: res.status,
      text: rawText.slice(0, MAX_RESPONSE_BYTES),
      elapsedMs: Date.now() - start,
      finalUrl: res.url || validated.url.toString(),
    };
  } catch (err) {
    if (err instanceof Error && err.message.includes("Güvenlik nedeniyle")) {
      throw err;
    }
    return {
      ok: false,
      status: 0,
      text: "",
      elapsedMs: Date.now() - start,
      finalUrl: urlStr,
    };
  }
}

function extractSitemapUrls(xml: string): string[] {
  const matches = xml.match(/<loc>\s*([^<]+?)\s*<\/loc>/gi) || [];
  return matches
    .map((m) => m.replace(/<\/?loc>/gi, "").trim())
    .filter((u) => /^https?:\/\//i.test(u));
}

function buildSelfSyntheticSnapshot(store: SiteStore): {
  html: string;
  sitemapUrls: string[];
  duplicateTitles: SeoSitemapDuplicate[];
  robotsTxt: string;
} {
  const siteUrl = getSiteUrl();
  const home = store.pages.home;
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: store.faqs.slice(0, 5).map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: { "@type": "Answer", text: f.answer },
    })),
  };
  const orgLd = {
    "@context": "https://schema.org",
    "@type": "AutoRental",
    name: store.settings.companyName,
    url: siteUrl,
  };

  const titleMap = new Map<string, string[]>();
  const addTitle = (t: string, u: string) => {
    const key = t.trim().toLowerCase();
    if (!key) return;
    const list = titleMap.get(key) || [];
    list.push(u);
    titleMap.set(key, list);
  };

  const sitemapUrls: string[] = [
    `${siteUrl}/`,
    `${siteUrl}/arac-filosu`,
    `${siteUrl}/gaziantep-havalimani-arac-kiralama`,
    `${siteUrl}/transfer`,
    `${siteUrl}/kampanyalar`,
    `${siteUrl}/blog`,
    `${siteUrl}/hakkimizda`,
    `${siteUrl}/iletisim`,
  ];

  addTitle(home.seoTitle || home.title, `${siteUrl}/`);
  addTitle(store.pages.fleet.seoTitle || store.pages.fleet.title, `${siteUrl}/arac-filosu`);
  addTitle(
    store.pages.airport.seoTitle || store.pages.airport.title,
    `${siteUrl}/gaziantep-havalimani-arac-kiralama`
  );
  for (const v of store.vehicles.filter((x) => x.isAvailable)) {
    const u = `${siteUrl}/arac/${v.slug}`;
    sitemapUrls.push(u);
    addTitle(v.seoTitle || `${v.name} Kiralık Araç — Gaziantep`, u);
  }
  for (const p of store.posts.filter((x) => x.isPublished)) {
    const u = `${siteUrl}/blog/${p.slug}`;
    sitemapUrls.push(u);
    addTitle(p.seoTitle || p.title, u);
  }
  for (const lp of Object.values(store.legalPages)) {
    const u = `${siteUrl}/${lp.slug}`;
    sitemapUrls.push(u);
    addTitle(lp.seoTitle || lp.title, u);
  }

  const duplicateTitles: SeoSitemapDuplicate[] = [];
  for (const [normTitle, urls] of titleMap.entries()) {
    if (urls.length > 1) {
      duplicateTitles.push({ title: normTitle, urls });
    }
  }

  const postLinks = store.posts
    .filter((p) => p.isPublished)
    .slice(0, 6)
    .map((p) => `<a href="/blog/${p.slug}">${p.title}</a>`)
    .join(" ");

  const html = `<!DOCTYPE html>
<html lang="tr">
<head>
  <title>${home.seoTitle || store.settings.heroTitle}</title>
  <meta name="description" content="${home.seoDescription || store.settings.heroSubtitle}" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <link rel="canonical" href="${siteUrl}/" />
  <link rel="icon" href="/favicon.ico" />
  <meta property="og:title" content="${home.seoTitle || store.settings.heroTitle}" />
  <meta property="og:description" content="${home.seoDescription || store.settings.heroSubtitle}" />
  <meta property="og:image" content="${siteUrl}${store.settings.heroImage}" />
  <meta name="twitter:card" content="summary_large_image" />
  <script type="application/ld+json">${JSON.stringify(orgLd)}</script>
  <script type="application/ld+json">${JSON.stringify(faqLd)}</script>
</head>
<body>
  <header><nav><a href="/">Ana Sayfa</a><a href="/arac-filosu">Filo</a><a href="/blog">Blog</a><a href="/iletisim">İletişim</a></nav></header>
  <main>
    <h1>${store.settings.heroTitle}</h1>
    <p>${store.settings.heroSubtitle} ${home.body}</p>
    <h2>Gaziantep Araç Kiralama Hizmetleri</h2>
    <p>${store.vehicles.map((v) => v.name).join(", ")}</p>
    <h2>Son Blog Rehberleri</h2>
    ${postLinks}
    <img src="${store.settings.heroImage}" alt="${store.settings.companyName}" />
  </main>
</body>
</html>`;

  return {
    html,
    sitemapUrls,
    duplicateTitles,
    robotsTxt: `User-agent: *\nAllow: /\nSitemap: ${siteUrl}/sitemap.xml`,
  };
}

function buildFallbackBrandAndTopics(
  mode: "self" | "url",
  url: string,
  title: string,
  description: string
): { brandProfile: SeoBrandProfile; suggestedTopics: SeoSuggestedTopic[] } {
  if (mode === "self") {
    return {
      brandProfile: {
        detectedSector: "Yerel Araç Kiralama & VIP Transfer (Gaziantep)",
        brandTone: "Güvenilir, kurumsal, şeffaf ve çözüm odaklı",
        targetAudience:
          "Gaziantep Havalimanı (GZT) yolcuları, iş insanları, aileler ve çevre illere seyahat edenler",
        summary:
          "Ön ödemesiz WhatsApp/telefon rezervasyon modeli, 7/24 havalimanı karşılama ve tek yön Drop hizmetleriyle yerel otorite kurmaya çok uygun.",
      },
      suggestedTopics: [
        {
          title: "Gaziantep İş Seyahatlerinde Fatura ve Kurumsal Kiralama Rehberi",
          focusKeyword: "gaziantep kurumsal araç kiralama",
          format: "Rehber",
          category: "Araç Kiralama İpuçları",
          estimatedVolume: 640,
          cpcStrength: 5,
          rationale: "Yüksek ticari niyet ve B2B OSB müşteri kitlesine hitap eder.",
        },
        {
          title: "Kış Aylarında Gaziantep ve Güneydoğu Yollarında Araç Kiralama İpuçları",
          focusKeyword: "gaziantep kış lastikli araç kiralama",
          format: "Bilgi",
          category: "Araç Kiralama İpuçları",
          estimatedVolume: 480,
          cpcStrength: 4,
          rationale: "Mevsimsel arama talebini yakalar ve güvenlik güveni verir.",
        },
        {
          title: "Gaziantep'ten Nemrut Dağı ve Adıyaman'a Araçla Günübirlik Rota",
          focusKeyword: "gaziantep nemrut dağı araç kiralama",
          format: "Rehber",
          category: "Gaziantep Rehberi",
          estimatedVolume: 1100,
          cpcStrength: 3,
          rationale: "Turizm trafiğini yakalayıp uzun dönem araç kiralamaya yönlendirir.",
        },
      ],
    };
  }

  return {
    brandProfile: {
      detectedSector: "Web Sitesi Analizi",
      brandTone: "Bilgilendirici / Kurumsal",
      targetAudience: `${url} ziyaretçileri`,
      summary: title
        ? `${title} — ${description.slice(0, 140) || "Site metinlerinden temel profil çıkarıldı."}`
        : `${url} için teknik röntgen tamamlandı. Detaylı AI marka profili ve konu önerileri için Ayarlar'a Gemini API anahtarı ekleyebilirsiniz.`,
    },
    suggestedTopics: [],
  };
}

async function generateAuditInsightsWithGemini(params: {
  apiKey?: string;
  mode: "self" | "url";
  url: string;
  language: string;
  title: string;
  description: string;
  plainTextSample: string;
  store: SiteStore;
}): Promise<{ brandProfile: SeoBrandProfile; suggestedTopics: SeoSuggestedTopic[] }> {
  const apiKey = params.apiKey?.trim();
  if (!apiKey) {
    return buildFallbackBrandAndTopics(
      params.mode,
      params.url,
      params.title,
      params.description
    );
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const existingList = params.store.posts
      .map((p) => `- ${p.title} (${p.focusKeyword || p.slug})`)
      .join("\n");

    const prompt = `Sen kıdemli bir SEO stratejistisin. Aşağıdaki web sitesi analiz verisine bakarak JSON formatında marka profili ve 5 adet çakışmayan (non-cannibalizing) SEO içerik konusu üret.
Hedef dil: ${params.language}
Site URL: ${params.url}
Title: ${params.title}
Description: ${params.description}
Örnek metin: ${params.plainTextSample.slice(0, 1800)}
Mevcut blog yazıları (BUNLARLA ÇAKIŞMASIN):
${existingList || "(henüz yok)"}

Yalnızca şu JSON yapısını döndür:
{
  "brandProfile": {
    "detectedSector": "...",
    "brandTone": "...",
    "targetAudience": "...",
    "summary": "..."
  },
  "suggestedTopics": [
    {
      "title": "...",
      "focusKeyword": "...",
      "format": "Rehber",
      "category": "Gaziantep Rehberi",
      "estimatedVolume": 800,
      "cpcStrength": 4,
      "rationale": "..."
    }
  ]
}
format sadece "Rehber" | "Bilgi" | "Nasıl Yapılır" | "Haber" olabilir.
category sadece "Haberler" | "Gaziantep Rehberi" | "Araç Kiralama İpuçları" | "Duyuru" olabilir.`;

    const res = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [prompt],
      config: {
        responseMimeType: "application/json",
      },
    });
    const parsed = JSON.parse(res.text || "{}") as {
      brandProfile?: SeoBrandProfile;
      suggestedTopics?: SeoSuggestedTopic[];
    };
    const filteredTopics = (parsed.suggestedTopics || []).filter(
      (t) =>
        t.title &&
        t.focusKeyword &&
        !checkKeywordCannibalization(
          t.focusKeyword,
          t.title,
          params.store.posts,
          params.store.seoAutopilot.topics
        ).hasConflict
    );

    if (parsed.brandProfile) {
      return {
        brandProfile: parsed.brandProfile,
        suggestedTopics: filteredTopics.slice(0, 6),
      };
    }
  } catch {
    // Graceful deterministic fallback
  }

  return buildFallbackBrandAndTopics(
    params.mode,
    params.url,
    params.title,
    params.description
  );
}

export async function runSiteXRayAudit(params: {
  store: SiteStore;
  url?: string;
  mode?: "self" | "url";
  language?: string;
}): Promise<SeoSiteAuditReport> {
  const mode = params.mode || (params.url ? "url" : "self");
  const language = params.language || params.store.seoAutopilot.config.defaultLanguage || "tr";
  const targetUrl =
    mode === "self" ? getSiteUrl() : (params.url || "").trim();

  const validation = validateAuditUrl(targetUrl);
  if (!validation.ok) {
    throw new Error(validation.error);
  }

  const origin = validation.url.origin;
  let html = "";
  let httpStatus = 0;
  let responseTimeMs = 0;
  let hasRobotsTxt = false;
  let robotsBlocksAll = false;
  let robotsHasSitemap = false;
  let hasSitemapXml = false;
  let sitemapUrls: string[] = [];
  let duplicateTitles: SeoSitemapDuplicate[] = [];
  let usedSyntheticSelf = false;

  const mainRes = await safeFetchText(validation.url.toString(), 8000);

  if (mainRes.ok && mainRes.text) {
    html = mainRes.text;
    httpStatus = mainRes.status;
    responseTimeMs = mainRes.elapsedMs;

    const [robotsRes, sitemapRes] = await Promise.all([
      safeFetchText(`${origin}/robots.txt`, 4500).catch(() => null),
      safeFetchText(`${origin}/sitemap.xml`, 4500).catch(() => null),
    ]);

    if (robotsRes?.ok && robotsRes.text) {
      hasRobotsTxt = true;
      robotsBlocksAll = /user-agent:\s*\*[\s\S]*?disallow:\s*\/\s*($|\n)/i.test(
        robotsRes.text
      );
      robotsHasSitemap = /sitemap:/i.test(robotsRes.text);
    }

    if (sitemapRes?.ok && sitemapRes.text) {
      hasSitemapXml = true;
      sitemapUrls = extractSitemapUrls(sitemapRes.text);
      const sample = sitemapUrls.slice(0, 8);
      const titleMap = new Map<string, string[]>();
      await Promise.all(
        sample.map(async (u) => {
          try {
            const pageRes = await safeFetchText(u, 4000);
            if (pageRes.ok && pageRes.text) {
              const t = extractHtmlTitle(pageRes.text).toLowerCase().trim();
              if (t) {
                const list = titleMap.get(t) || [];
                list.push(u);
                titleMap.set(t, list);
              }
            }
          } catch {
            // Skip individual failing sitemap sample
          }
        })
      );
      for (const [t, urls] of titleMap.entries()) {
        if (urls.length > 1) {
          duplicateTitles.push({ title: t, urls });
        }
      }
    }
  } else if (mode === "self") {
    usedSyntheticSelf = true;
    const synth = buildSelfSyntheticSnapshot(params.store);
    html = synth.html;
    httpStatus = 200;
    responseTimeMs = 140;
    hasRobotsTxt = true;
    robotsHasSitemap = true;
    hasSitemapXml = true;
    sitemapUrls = synth.sitemapUrls;
    duplicateTitles = synth.duplicateTitles;
  } else {
    throw new Error(
      "Hedef siteye ulaşılamadı veya yanıt alınamadı. Alan adını kontrol edip tekrar deneyin."
    );
  }

  const parsedAudit = analyzeHtmlFor23PointAudit({
    url: validation.url.toString(),
    html,
    httpStatus,
    responseTimeMs,
    hasRobotsTxt,
    robotsBlocksAll,
    robotsHasSitemap,
    hasSitemapXml,
    sitemapUrlCount: sitemapUrls.length,
    duplicateTitles,
  });

  const apiKey =
    params.store.settings.geminiApiKey?.trim() ||
    process.env.GEMINI_API_KEY?.trim();

  const insights = await generateAuditInsightsWithGemini({
    apiKey,
    mode,
    url: validation.url.toString(),
    language,
    title: parsedAudit.extractedTitle,
    description: parsedAudit.extractedDescription,
    plainTextSample: parsedAudit.plainTextSample,
    store: params.store,
  });

  if (usedSyntheticSelf) {
    insights.brandProfile.summary +=
      " (Not: Canlı domain yerine doğrudan site veritabanından iç röntgen alındı.)";
  }

  return {
    id: `audit-${Date.now()}`,
    url: validation.url.toString(),
    mode,
    language,
    checkedAt: new Date().toISOString(),
    overallScore: parsedAudit.overallScore,
    httpStatus,
    responseTimeMs,
    sitemapUrlCount: sitemapUrls.length,
    duplicateTitles,
    checks: parsedAudit.checks,
    brandProfile: insights.brandProfile,
    suggestedTopics: insights.suggestedTopics,
  };
}

function slugPathToLabel(urlStr: string): string {
  try {
    const pathname = new URL(urlStr).pathname;
    const lastSeg = pathname
      .split("/")
      .filter(Boolean)
      .pop();
    if (!lastSeg) return "";
    return decodeURIComponent(lastSeg)
      .replace(/\.html?$/i, "")
      .replace(/[-_]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  } catch {
    return "";
  }
}

export async function analyzeCompetitorContentGap(
  store: SiteStore,
  competitorUrlRaw: string,
  language?: string
): Promise<SeoContentGapReport> {
  const validation = validateAuditUrl(competitorUrlRaw);
  if (!validation.ok) {
    throw new Error(validation.error);
  }
  const targetLang =
    language || store.seoAutopilot.config.defaultLanguage || "tr";
  const origin = validation.url.origin;

  const [homeRes, sitemapRes] = await Promise.all([
    safeFetchText(validation.url.toString(), 8000),
    safeFetchText(`${origin}/sitemap.xml`, 5500).catch(() => null),
  ]);

  if (!homeRes.ok && !sitemapRes?.ok) {
    throw new Error(
      "Rakip siteye veya sitemap.xml dosyasına ulaşılamadı. Adresi kontrol edin."
    );
  }

  const sitemapUrls = sitemapRes?.ok ? extractSitemapUrls(sitemapRes.text) : [];
  const candidateUrls = sitemapUrls.slice(0, 60);
  const samplePages = candidateUrls.slice(0, 6);
  const sampledTitles: Array<{ url: string; title: string }> = [];

  await Promise.all(
    samplePages.map(async (u) => {
      try {
        const res = await safeFetchText(u, 4000);
        if (res.ok && res.text) {
          const t = extractHtmlTitle(res.text);
          if (t) sampledTitles.push({ url: u, title: t });
        }
      } catch {
        // skip failing sample
      }
    })
  );

  const pathLabels = candidateUrls
    .map((u) => ({ url: u, label: slugPathToLabel(u) }))
    .filter((x) => x.label.length >= 6);

  const apiKey =
    store.settings.geminiApiKey?.trim() ||
    process.env.GEMINI_API_KEY?.trim() ||
    "";

  let gaps: SeoContentGapItem[] = [];

  if (apiKey) {
    try {
      const ai = new GoogleGenAI({ apiKey });
      const ourPosts = store.posts
        .map((p) => `- ${p.title} (${p.focusKeyword || p.slug})`)
        .join("\n");
      const ourTopics = store.seoAutopilot.topics
        .map((t) => `- ${t.title} (${t.focusKeyword})`)
        .join("\n");
      const competitorSignals = [
        ...sampledTitles.map((s) => `Başlık: ${s.title} (${s.url})`),
        ...pathLabels.slice(0, 40).map((p) => `Sayfa: ${p.label}`),
      ].join("\n");

      const prompt = `Sen kıdemli bir SEO rakip analiz uzmanısın.
Bizim markamız: ${store.settings.companyName} (${store.seoAutopilot.config.brandVoicePrompt.slice(0, 260)})
Hedef dil: ${targetLang}
Rakip site: ${validation.url.toString()}

Rakibin sayfa / başlık sinyalleri:
${competitorSignals || "(sitemap boş — sektör odaklı rakip boşlukları üret)"}

BİZİM MEVCUT YAZILARIMIZ (BUNLARLA ÇAKIŞMASIN):
${ourPosts || "(yok)"}
BİZİM PLANLI KONULARIMIZ:
${ourTopics || "(yok)"}

Rakipte olup bizde eksik olan (Content Gap) 6-8 adet yüksek potansiyelli içerik konusu öner.
Yalnızca şu JSON yapısını döndür:
{
  "gaps": [
    {
      "title": "...",
      "focusKeyword": "...",
      "format": "Rehber",
      "category": "Araç Kiralama İpuçları",
      "estimatedVolume": 750,
      "cpcStrength": 4,
      "competitorExample": "https://...",
      "reason": "Rakipte bu konu var, bizde eksik..."
    }
  ]
}
format: "Rehber" | "Bilgi" | "Nasıl Yapılır" | "Haber"
category: "Haberler" | "Gaziantep Rehberi" | "Araç Kiralama İpuçları" | "Duyuru"`;

      const res = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [prompt],
        config: { responseMimeType: "application/json" },
      });
      const parsed = JSON.parse(res.text || "{}") as {
        gaps?: SeoContentGapItem[];
      };
      const validFormats = new Set<SeoContentFormat>([
        "Rehber",
        "Bilgi",
        "Nasıl Yapılır",
        "Haber",
      ]);
      const validCats = new Set<PostCategory>([
        "Haberler",
        "Gaziantep Rehberi",
        "Araç Kiralama İpuçları",
        "Duyuru",
      ]);

      gaps = (parsed.gaps || [])
        .filter(
          (g) =>
            g.title &&
            g.focusKeyword &&
            !checkKeywordCannibalization(
              g.focusKeyword,
              g.title,
              store.posts,
              store.seoAutopilot.topics
            ).hasConflict
        )
        .map((g) => ({
          title: g.title.trim(),
          focusKeyword: g.focusKeyword.trim(),
          format: validFormats.has(g.format) ? g.format : "Rehber",
          category: validCats.has(g.category)
            ? g.category
            : "Araç Kiralama İpuçları",
          estimatedVolume: Math.max(50, Number(g.estimatedVolume) || 500),
          cpcStrength: Math.max(
            1,
            Math.min(5, Math.round(Number(g.cpcStrength) || 3))
          ) as 1 | 2 | 3 | 4 | 5,
          competitorExample: g.competitorExample,
          reason: g.reason || "Rakip sitede benzer bir içerik bulundu.",
        }))
        .slice(0, 8);
    } catch {
      // Fallback below
    }
  }

  if (gaps.length === 0) {
    gaps = pathLabels
      .filter(
        (item) =>
          !checkKeywordCannibalization(
            item.label,
            item.label,
            store.posts,
            store.seoAutopilot.topics
          ).hasConflict
      )
      .slice(0, 6)
      .map((item) => ({
        title: `${item.label.charAt(0).toUpperCase()}${item.label.slice(1)} Rehberi`,
        focusKeyword: item.label.toLowerCase(),
        format: "Rehber" as const,
        category: "Araç Kiralama İpuçları" as const,
        estimatedVolume: 450,
        cpcStrength: 3 as const,
        competitorExample: item.url,
        reason: "Rakip sitemap üzerinden tespit edilen eksik konu.",
      }));
  }

  return {
    id: `gap-${Date.now()}`,
    competitorUrl: validation.url.toString(),
    language: targetLang,
    analyzedAt: new Date().toISOString(),
    competitorUrlCount: sitemapUrls.length,
    gaps,
  };
}

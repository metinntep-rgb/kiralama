import type { SeoAuditCheck, SeoSitemapDuplicate } from "../types.ts";

export function isPrivateIpAddress(ip: string): boolean {
  const clean = ip.trim().toLowerCase().replace(/^\[|\]$/g, "");

  // IPv4-mapped IPv6
  if (clean.startsWith("::ffff:")) {
    return isPrivateIpAddress(clean.slice(7));
  }

  // IPv6 checks
  if (clean.includes(":")) {
    if (clean === "::1" || clean === "::") return true;
    if (/^(fc|fd)/i.test(clean)) return true; // unique local
    if (/^fe[89ab]/i.test(clean)) return true; // link-local
    return false;
  }

  const parts = clean.split(".").map((n) => Number(n));
  if (parts.length !== 4 || parts.some((p) => !Number.isInteger(p) || p < 0 || p > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true; // link-local / metadata
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
  if (a >= 224) return true; // multicast/reserved
  return false;
}

export function validateAuditUrl(
  rawUrl: string
): { ok: true; url: URL } | { ok: false; error: string } {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { ok: false, error: "Lütfen taranacak bir web sitesi adresi girin." };
  }
  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  let parsed: URL;
  try {
    parsed = new URL(withProtocol);
  } catch {
    return { ok: false, error: "Geçersiz URL biçimi. Örnek: orneksite.com" };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return {
      ok: false,
      error: "Yalnızca http:// veya https:// adresleri taranabilir.",
    };
  }

  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host === "0.0.0.0" ||
    host === "::1" ||
    host === "[::1]"
  ) {
    return {
      ok: false,
      error: "Yerel veya özel ağ adresleri güvenlik nedeniyle taranamaz.",
    };
  }

  // Block raw IP literals in private ranges
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.includes(":")) {
    if (isPrivateIpAddress(host)) {
      return {
        ok: false,
        error: "Özel IP aralıkları güvenlik nedeniyle taranamaz.",
      };
    }
  }

  if (!host.includes(".")) {
    return { ok: false, error: "Lütfen geçerli bir alan adı girin (ör. site.com)." };
  }

  return { ok: true, url: parsed };
}

function decodeBasicEntities(str: string): string {
  return str
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&nbsp;/gi, " ")
    .trim();
}

export function extractHtmlTitle(html: string): string {
  const match = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return match ? decodeBasicEntities(match[1].replace(/\s+/g, " ")) : "";
}

function extractMetaContent(
  html: string,
  attrName: "name" | "property",
  targetValue: string
): string {
  const regex = /<meta\s+[^>]*>/gi;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(html)) !== null) {
    const tag = m[0];
    const keyRe = new RegExp(`${attrName}\\s*=\\s*["']([^"']+)["']`, "i");
    const keyMatch = tag.match(keyRe);
    if (!keyMatch || keyMatch[1].toLowerCase() !== targetValue.toLowerCase()) {
      continue;
    }
    const contentMatch = tag.match(/content\s*=\s*["']([\s\S]*?)["']/i);
    if (contentMatch) return decodeBasicEntities(contentMatch[1]);
  }
  return "";
}

function extractLinkHref(html: string, relValue: string): string {
  const regex = /<link\s+[^>]*>/gi;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(html)) !== null) {
    const tag = m[0];
    const relMatch = tag.match(/rel\s*=\s*["']([^"']+)["']/i);
    if (!relMatch) continue;
    const rels = relMatch[1].toLowerCase().split(/\s+/);
    if (!rels.includes(relValue.toLowerCase())) continue;
    const hrefMatch = tag.match(/href\s*=\s*["']([^"']+)["']/i);
    if (hrefMatch) return hrefMatch[1].trim();
  }
  return "";
}

export function extractPlainTextFromHtml(html: string): string {
  return decodeBasicEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
      .replace(/<svg[\s\S]*?<\/svg>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
  );
}

export interface AuditInputParams {
  url: string;
  html: string;
  httpStatus: number;
  responseTimeMs: number;
  hasRobotsTxt: boolean;
  robotsBlocksAll: boolean;
  robotsHasSitemap: boolean;
  hasSitemapXml: boolean;
  sitemapUrlCount: number;
  duplicateTitles: SeoSitemapDuplicate[];
  internalLinkCountOverride?: number;
}

export interface AuditAnalysisResult {
  overallScore: number;
  checks: SeoAuditCheck[];
  extractedTitle: string;
  extractedDescription: string;
  plainTextSample: string;
}

export function analyzeHtmlFor23PointAudit(
  params: AuditInputParams
): AuditAnalysisResult {
  const { html, url, httpStatus, responseTimeMs } = params;
  const parsedUrl = (() => {
    try {
      return new URL(url);
    } catch {
      return null;
    }
  })();
  const isHttps = parsedUrl?.protocol === "https:";
  const host = parsedUrl?.hostname || "";

  const title = extractHtmlTitle(html);
  const metaDesc = extractMetaContent(html, "name", "description");
  const robotsMeta = extractMetaContent(html, "name", "robots").toLowerCase();
  const viewport = extractMetaContent(html, "name", "viewport");
  const ogTitle = extractMetaContent(html, "property", "og:title");
  const ogDesc = extractMetaContent(html, "property", "og:description");
  const ogImage = extractMetaContent(html, "property", "og:image");
  const twitterCard = extractMetaContent(html, "name", "twitter:card");
  const canonical = extractLinkHref(html, "canonical");
  const favicon =
    extractLinkHref(html, "icon") || extractLinkHref(html, "shortcut icon");
  const htmlLangMatch = html.match(/<html[^>]*\blang\s*=\s*["']([^"']+)["']/i);
  const htmlLang = htmlLangMatch ? htmlLangMatch[1].trim() : "";

  const h1Matches = html.match(/<h1\b[^>]*>[\s\S]*?<\/h1>/gi) || [];
  const h2Matches = html.match(/<h2\b[^>]*>[\s\S]*?<\/h2>/gi) || [];

  const imgTags = html.match(/<img\b[^>]*>/gi) || [];
  const imgsWithoutAlt = imgTags.filter((tag) => {
    const altMatch = tag.match(/\balt\s*=\s*["']([^"']*)["']/i);
    return !altMatch || altMatch[1].trim().length === 0;
  });

  const anchorTags = html.match(/<a\b[^>]*href\s*=\s*["']([^"']+)["'][^>]*>/gi) || [];
  let internalLinks = params.internalLinkCountOverride ?? 0;
  if (params.internalLinkCountOverride === undefined) {
    for (const tag of anchorTags) {
      const href = tag.match(/href\s*=\s*["']([^"']+)["']/i)?.[1] || "";
      if (
        href.startsWith("/") ||
        (host && href.toLowerCase().includes(host.toLowerCase()))
      ) {
        internalLinks += 1;
      }
    }
  }

  const ldJsonMatches =
    html.match(/<script[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/gi) ||
    [];
  const ldJsonRaw = ldJsonMatches.join("\n").toLowerCase();
  const hasFaqSchema = ldJsonRaw.includes("faqpage");
  const hasOrgOrLocalSchema =
    ldJsonRaw.includes("organization") ||
    ldJsonRaw.includes("localbusiness") ||
    ldJsonRaw.includes("autorental") ||
    ldJsonRaw.includes("article") ||
    ldJsonRaw.includes("blogposting");

  const hasHeaderOrNav = /<(header|nav)\b/i.test(html);
  const hasMainTag = /<main\b/i.test(html);

  const plainText = extractPlainTextFromHtml(html);
  const wordCount = plainText.split(/\s+/).filter(Boolean).length;

  const isNoIndex = robotsMeta.includes("noindex");
  const titleLen = title.length;
  const descLen = metaDesc.length;

  const checks: SeoAuditCheck[] = [
    // Category 1: Meta & Başlık (5 checks)
    {
      id: "meta_title_exists",
      category: "Meta & Başlık",
      label: "Sayfa <title> etiketi mevcut",
      status: titleLen > 0 ? "pass" : "fail",
      detail: titleLen > 0 ? `"${title.slice(0, 70)}"` : "Başlık etiketi bulunamadı.",
      fixInstruction:
        "Her sayfada benzersiz ve hedef anahtar kelimeyi içeren bir <title> etiketi tanımlayın.",
      weight: 6,
    },
    {
      id: "meta_title_length",
      category: "Meta & Başlık",
      label: "Başlık uzunluğu (30–65 karakter)",
      status:
        titleLen >= 30 && titleLen <= 68
          ? "pass"
          : titleLen > 0
            ? "warn"
            : "fail",
      detail: `${titleLen} karakter`,
      fixInstruction:
        "Google sonuçlarında kesilmemesi için başlığı 30–65 karakter aralığında tutun.",
      weight: 4,
    },
    {
      id: "meta_description_exists",
      category: "Meta & Başlık",
      label: "Meta açıklama (description) mevcut",
      status: descLen > 0 ? "pass" : "fail",
      detail:
        descLen > 0 ? `"${metaDesc.slice(0, 90)}"` : "Meta açıklama bulunamadı.",
      fixInstruction:
        "Tıklama oranını (CTR) artırmak için özgün bir meta description etiketi ekleyin.",
      weight: 6,
    },
    {
      id: "meta_description_length",
      category: "Meta & Başlık",
      label: "Meta açıklama uzunluğu (110–165 karakter)",
      status:
        descLen >= 110 && descLen <= 165
          ? "pass"
          : descLen >= 60
            ? "warn"
            : "fail",
      detail: `${descLen} karakter`,
      fixInstruction:
        "Meta açıklamayı 110–165 karakter aralığına getirip kullanıcıyı harekete geçirin.",
      weight: 4,
    },
    {
      id: "html_lang",
      category: "Meta & Başlık",
      label: "HTML dil (lang) niteliği tanımlı",
      status: htmlLang ? "pass" : "warn",
      detail: htmlLang ? `lang="${htmlLang}"` : "lang niteliği eksik.",
      fixInstruction:
        "Arama motorlarının içerik dilini anlaması için <html lang=\"tr\"> gibi bir değer ekleyin.",
      weight: 3,
    },

    // Category 2: Teknik & İndeks (6 checks)
    {
      id: "https_enabled",
      category: "Teknik & İndeks",
      label: "HTTPS / SSL güvenli bağlantı",
      status: isHttps ? "pass" : "fail",
      detail: isHttps ? "HTTPS aktif" : "Güvenli olmayan HTTP kullanılıyor.",
      fixInstruction:
        "Tüm trafiği 301 yönlendirmesiyle HTTPS sürümüne taşıyın.",
      weight: 6,
    },
    {
      id: "http_status_ok",
      category: "Teknik & İndeks",
      label: "HTTP durum kodu sağlıklı (200)",
      status:
        httpStatus >= 200 && httpStatus < 300
          ? "pass"
          : httpStatus >= 300 && httpStatus < 400
            ? "warn"
            : "fail",
      detail: `HTTP ${httpStatus}`,
      fixInstruction:
        "Hedef sayfanın doğrudan HTTP 200 OK döndürmesini sağlayın.",
      weight: 5,
    },
    {
      id: "response_speed",
      category: "Teknik & İndeks",
      label: "Sunucu yanıt süresi (< 1500 ms)",
      status:
        responseTimeMs <= 1500
          ? "pass"
          : responseTimeMs <= 3000
            ? "warn"
            : "fail",
      detail: `${responseTimeMs} ms`,
      fixInstruction:
        "TTFB süresini düşürmek için önbellekleme (ISR/CDN) ve sunucu optimizasyonu uygulayın.",
      weight: 4,
    },
    {
      id: "canonical_tag",
      category: "Teknik & İndeks",
      label: "Canonical URL etiketi tanımlı",
      status: canonical ? "pass" : "warn",
      detail: canonical ? canonical.slice(0, 80) : "Canonical etiketi bulunamadı.",
      fixInstruction:
        "Kopya içerik riskini önlemek için <link rel=\"canonical\" href=\"...\"> ekleyin.",
      weight: 5,
    },
    {
      id: "mobile_viewport",
      category: "Teknik & İndeks",
      label: "Mobil uyumluluk (viewport) etiketi",
      status: viewport.toLowerCase().includes("width=device-width")
        ? "pass"
        : "fail",
      detail: viewport || "Viewport meta etiketi yok.",
      fixInstruction:
        "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\"> ekleyin.",
      weight: 5,
    },
    {
      id: "robots_indexable",
      category: "Teknik & İndeks",
      label: "Sayfa dizine eklenebilir (noindex yok)",
      status: !isNoIndex && !params.robotsBlocksAll ? "pass" : "fail",
      detail: isNoIndex
        ? "Meta robots noindex içeriyor!"
        : params.robotsBlocksAll
          ? "robots.txt tüm taramayı engelliyor!"
          : "İndekslemeye açık.",
      fixInstruction:
        "Önemli sayfaların taranması için noindex etiketini ve Disallow: / kuralını kaldırın.",
      weight: 6,
    },

    // Category 3: Yapısal Veri & AEO (5 checks)
    {
      id: "jsonld_exists",
      category: "Yapısal Veri & AEO",
      label: "JSON-LD yapısal veri şeması mevcut",
      status: ldJsonMatches.length > 0 ? "pass" : "fail",
      detail:
        ldJsonMatches.length > 0
          ? `${ldJsonMatches.length} adet JSON-LD bloğu bulundu.`
          : "Hiç JSON-LD şeması bulunamadı.",
      fixInstruction:
        "Google zengin sonuçlar ve yapay zeka aramaları için application/ld+json şemaları ekleyin.",
      weight: 5,
    },
    {
      id: "schema_org_type",
      category: "Yapısal Veri & AEO",
      label: "Kurumsal / Makale şema tipi aktif",
      status: hasOrgOrLocalSchema ? "pass" : "warn",
      detail: hasOrgOrLocalSchema
        ? "Organization / LocalBusiness / AutoRental / Article şeması algılandı."
        : "Bilinen kurumsal veya makale şema tipi tespit edilemedi.",
      fixInstruction:
        "AutoRental, LocalBusiness, Organization veya BlogPosting şema tiplerinden uygun olanı ekleyin.",
      weight: 4,
    },
    {
      id: "schema_faq_aeo",
      category: "Yapısal Veri & AEO",
      label: "SSS / FAQPage (AEO) şeması mevcut",
      status: hasFaqSchema ? "pass" : "warn",
      detail: hasFaqSchema
        ? "FAQPage yapısal verisi aktif (yapay zeka alıntılarına hazır)."
        : "FAQPage şeması bulunamadı.",
      fixInstruction:
        "Yapay zeka yanıt motorlarında öne çıkmak için sayfaya SSS bölümü ve FAQPage JSON-LD ekleyin.",
      weight: 4,
    },
    {
      id: "open_graph_complete",
      category: "Yapısal Veri & AEO",
      label: "OpenGraph sosyal paylaşım etiketleri",
      status: ogTitle && ogDesc && ogImage ? "pass" : ogTitle || ogImage ? "warn" : "fail",
      detail: `og:title=${ogTitle ? "✓" : "✗"}, og:desc=${ogDesc ? "✓" : "✗"}, og:image=${ogImage ? "✓" : "✗"}`,
      fixInstruction:
        "WhatsApp, LinkedIn ve Facebook paylaşımlarında düzgün kart görünümü için og:title, og:description ve og:image ekleyin.",
      weight: 4,
    },
    {
      id: "twitter_card",
      category: "Yapısal Veri & AEO",
      label: "Twitter / X Card & Favicon tanımlı",
      status: twitterCard && favicon ? "pass" : twitterCard || favicon ? "warn" : "fail",
      detail: `twitter:card=${twitterCard || "yok"}, favicon=${favicon ? "✓" : "✗"}`,
      fixInstruction:
        "<meta name=\"twitter:card\" content=\"summary_large_image\"> ve <link rel=\"icon\"> tanımlayın.",
      weight: 2,
    },

    // Category 4: İçerik & Görsel (4 checks)
    {
      id: "h1_single",
      category: "İçerik & Görsel",
      label: "Tek ve net H1 ana başlık",
      status:
        h1Matches.length === 1
          ? "pass"
          : h1Matches.length > 1
            ? "warn"
            : "fail",
      detail: `${h1Matches.length} adet H1 bulundu.`,
      fixInstruction:
        "Her sayfada tam olarak 1 adet açıklayıcı <h1> başlığı kullanın.",
      weight: 5,
    },
    {
      id: "h2_structure",
      category: "İçerik & Görsel",
      label: "H2 alt başlık hiyerarşisi & semantik HTML",
      status:
        h2Matches.length >= 2 && (hasHeaderOrNav || hasMainTag)
          ? "pass"
          : h2Matches.length >= 1
            ? "warn"
            : "fail",
      detail: `${h2Matches.length} adet H2, <main>=${hasMainTag ? "✓" : "✗"}`,
      fixInstruction:
        "İçeriği anlamlı <h2> başlıklarıyla bölün ve <main>/<header>/<nav> etiketlerini kullanın.",
      weight: 4,
    },
    {
      id: "word_count_depth",
      category: "İçerik & Görsel",
      label: "İçerik derinliği (kelime sayısı)",
      status: wordCount >= 300 ? "pass" : wordCount >= 120 ? "warn" : "fail",
      detail: `~${wordCount} kelime`,
      fixInstruction:
        "Arama motorlarına konu otoritesi göstermek için ana sayfalarda en az 300+ kelime özgün içerik sunun.",
      weight: 4,
    },
    {
      id: "images_alt_and_links",
      category: "İçerik & Görsel",
      label: "Görsel alt metinleri ve iç linkleme",
      status:
        imgsWithoutAlt.length === 0 && internalLinks >= 3
          ? "pass"
          : imgsWithoutAlt.length <= 2 && internalLinks >= 1
            ? "warn"
            : "fail",
      detail: `${imgTags.length} görsel (${imgsWithoutAlt.length} alt eksik), ${internalLinks} iç link`,
      fixInstruction:
        "Tüm <img> etiketlerine açıklayıcı alt metin yazın ve ilgili sayfalara en az 3 iç bağlantı verin.",
      weight: 4,
    },

    // Category 5: Sitemap & Çakışma (3 checks)
    {
      id: "robots_txt_exists",
      category: "Sitemap & Çakışma",
      label: "robots.txt dosyası erişilebilir",
      status: params.hasRobotsTxt ? "pass" : "warn",
      detail: params.hasRobotsTxt
        ? params.robotsHasSitemap
          ? "robots.txt aktif ve Sitemap bildirimi içeriyor."
          : "robots.txt aktif ancak Sitemap satırı eksik."
        : "robots.txt bulunamadı.",
      fixInstruction:
        "Kök dizine robots.txt ekleyin ve Sitemap: https://alanadiniz.com/sitemap.xml satırını yazın.",
      weight: 3,
    },
    {
      id: "sitemap_xml_exists",
      category: "Sitemap & Çakışma",
      label: "sitemap.xml haritası aktif",
      status:
        params.hasSitemapXml && params.sitemapUrlCount > 0
          ? "pass"
          : params.hasSitemapXml
            ? "warn"
            : "fail",
      detail: params.hasSitemapXml
        ? `${params.sitemapUrlCount} URL listeleniyor.`
        : "sitemap.xml erişilemedi veya bulunamadı.",
      fixInstruction:
        "Google Search Console'un sayfalarınızı keşfetmesi için güncel bir sitemap.xml yayınlayın.",
      weight: 4,
    },
    {
      id: "duplicate_titles",
      category: "Sitemap & Çakışma",
      label: "Mükerrer (tekrar eden) sayfa başlığı yok",
      status: params.duplicateTitles.length === 0 ? "pass" : "warn",
      detail:
        params.duplicateTitles.length === 0
          ? "Taranan sayfalarda mükerrer başlık tespit edilmedi."
          : `${params.duplicateTitles.length} mükerrer başlık grubu bulundu.`,
      fixInstruction:
        "Aynı başlığı paylaşan sayfaların <title> etiketlerini her URL'ye özgü hale getirin.",
      weight: 3,
    },
  ];

  let earned = 0;
  let totalWeight = 0;
  for (const check of checks) {
    totalWeight += check.weight;
    if (check.status === "pass") earned += check.weight;
    else if (check.status === "warn") earned += check.weight * 0.5;
  }
  const overallScore =
    totalWeight > 0 ? Math.round((earned / totalWeight) * 100) : 0;

  return {
    overallScore,
    checks,
    extractedTitle: title,
    extractedDescription: metaDesc,
    plainTextSample: plainText.slice(0, 2800),
  };
}

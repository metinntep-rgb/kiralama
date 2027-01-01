import type {
  BlogPost,
  SeoScoreCheckItem,
  SeoScoreReport,
  SeoTopicItem,
} from "../types.ts";

const TR_STOPWORDS = new Set([
  "ve",
  "ile",
  "icin",
  "bir",
  "bu",
  "da",
  "de",
  "mi",
  "mu",
  "mı",
  "mü",
  "en",
  "cok",
  "daha",
  "gibi",
  "olan",
  "olarak",
  "nedir",
  "nasil",
  "rehberi",
  "rehber",
  "2025",
  "2026",
  "2027",
  "the",
  "and",
  "for",
  "with",
  "how",
  "guide",
]);

export function normalizeTrText(text: string): string {
  return text
    .replace(/İ/g, "i")
    .replace(/I/g, "ı")
    .toLowerCase()
    .replace(/ç/g, "c")
    .replace(/ğ/g, "g")
    .replace(/ı/g, "i")
    .replace(/ö/g, "o")
    .replace(/ş/g, "s")
    .replace(/ü/g, "u")
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function slugifySeo(text: string): string {
  return normalizeTrText(text)
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function meaningfulTokens(text: string): string[] {
  return Array.from(
    new Set(
      normalizeTrText(text)
        .split(/\s+/)
        .filter((t) => t.length >= 2 && !TR_STOPWORDS.has(t))
    )
  );
}

function tokenOverlapRatio(a: string, b: string): number {
  const tokensA = meaningfulTokens(a);
  const tokensB = new Set(meaningfulTokens(b));
  if (tokensA.length === 0 || tokensB.size === 0) return 0;
  let matched = 0;
  for (const t of tokensA) {
    if (tokensB.has(t)) matched += 1;
  }
  const minLen = Math.min(tokensA.length, tokensB.size);
  return minLen > 0 ? matched / minLen : 0;
}

export interface CannibalizationConflict {
  kind: "post" | "topic";
  id: string;
  title: string;
  keywordOrSlug: string;
  reason: string;
  similarity: number;
}

export function checkKeywordCannibalization(
  keyword: string,
  title: string,
  existingPosts: Array<Pick<BlogPost, "id" | "title" | "slug" | "focusKeyword">>,
  existingTopics: Array<Pick<SeoTopicItem, "id" | "title" | "focusKeyword">> = [],
  excludeId?: string
): { hasConflict: boolean; conflicts: CannibalizationConflict[] } {
  const normKw = normalizeTrText(keyword);
  const normTitle = normalizeTrText(title);
  const targetSlug = slugifySeo(keyword || title);
  const conflicts: CannibalizationConflict[] = [];

  for (const post of existingPosts) {
    if (excludeId && post.id === excludeId) continue;
    const postKw = normalizeTrText(post.focusKeyword || "");
    const postTitle = normalizeTrText(post.title);
    const postSlug = normalizeTrText(post.slug.replace(/-/g, " "));

    if (normKw && postKw && normKw === postKw) {
      conflicts.push({
        kind: "post",
        id: post.id,
        title: post.title,
        keywordOrSlug: post.focusKeyword || post.slug,
        reason: "Aynı hedef anahtar kelime yayındaki başka bir yazıda kullanılıyor.",
        similarity: 1,
      });
      continue;
    }

    if (targetSlug && post.slug === targetSlug) {
      conflicts.push({
        kind: "post",
        id: post.id,
        title: post.title,
        keywordOrSlug: post.slug,
        reason: "Aynı URL (slug) yapısına sahip mevcut bir blog yazısı var.",
        similarity: 1,
      });
      continue;
    }

    const kwOverlap = normKw
      ? Math.max(
          tokenOverlapRatio(normKw, postKw || postTitle),
          tokenOverlapRatio(normKw, postSlug)
        )
      : 0;
    const titleOverlap = normTitle ? tokenOverlapRatio(normTitle, postTitle) : 0;
    const maxSim = Math.max(kwOverlap, titleOverlap);

    if (maxSim >= 0.65) {
      conflicts.push({
        kind: "post",
        id: post.id,
        title: post.title,
        keywordOrSlug: post.focusKeyword || post.slug,
        reason: `Mevcut yazı ile yüksek konu/kelime çakışması (%${Math.round(maxSim * 100)}).`,
        similarity: maxSim,
      });
    }
  }

  for (const topic of existingTopics) {
    if (excludeId && topic.id === excludeId) continue;
    const topicKw = normalizeTrText(topic.focusKeyword);
    const topicTitle = normalizeTrText(topic.title);

    if (normKw && topicKw && normKw === topicKw) {
      conflicts.push({
        kind: "topic",
        id: topic.id,
        title: topic.title,
        keywordOrSlug: topic.focusKeyword,
        reason: "Aynı hedef kelime konu havuzunda / takvimde zaten var.",
        similarity: 1,
      });
      continue;
    }

    const kwOverlap = normKw ? tokenOverlapRatio(normKw, topicKw || topicTitle) : 0;
    const titleOverlap = normTitle ? tokenOverlapRatio(normTitle, topicTitle) : 0;
    const maxSim = Math.max(kwOverlap, titleOverlap);

    if (maxSim >= 0.72) {
      conflicts.push({
        kind: "topic",
        id: topic.id,
        title: topic.title,
        keywordOrSlug: topic.focusKeyword,
        reason: `Planlı konu ile yüksek benzerlik (%${Math.round(maxSim * 100)}).`,
        similarity: maxSim,
      });
    }
  }

  return {
    hasConflict: conflicts.length > 0,
    conflicts: conflicts.sort((a, b) => b.similarity - a.similarity),
  };
}

export function countArticleWords(content: string): number {
  return content
    .replace(/^[#>-]+\s*/gm, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

export function scoreArticleSeo(
  article: Partial<BlogPost>,
  existingPosts: Array<Pick<BlogPost, "id" | "title" | "slug" | "focusKeyword">> = []
): SeoScoreReport {
  const title = article.title || "";
  const seoTitle = article.seoTitle || title;
  const seoDesc = article.seoDescription || article.excerpt || "";
  const slug = article.slug || "";
  const content = article.content || "";
  const focusKeyword = article.focusKeyword || "";
  const normKw = normalizeTrText(focusKeyword);
  const kwTokens = meaningfulTokens(focusKeyword);

  const wordCount = countArticleWords(content);
  const h2Matches = content.match(/^##\s+.+$/gm) || [];
  const h3Matches = content.match(/^###\s+.+$/gm) || [];
  const headingCount = h2Matches.length + h3Matches.length;
  const hasList = /^[-•]\s+.+$/m.test(content);
  const hasCallout = /^>\s+.+$/m.test(content);
  const faqCount = Array.isArray(article.faqs) ? article.faqs.length : 0;

  const introSlice = normalizeTrText(content.slice(0, 420));
  const h2Combined = normalizeTrText(h2Matches.join(" "));
  const normTitle = normalizeTrText(title);
  const normDesc = normalizeTrText(seoDesc);
  const normSlug = normalizeTrText(slug.replace(/-/g, " "));

  const containsKeyword = (haystack: string): boolean => {
    if (!normKw) return false;
    if (haystack.includes(normKw)) return true;
    if (kwTokens.length === 0) return false;
    const matched = kwTokens.filter((t) => haystack.includes(t)).length;
    return matched / kwTokens.length >= 0.75;
  };

  const kwInTitle = normKw ? containsKeyword(normTitle) : title.length >= 25;
  const seoTitleOk = seoTitle.length >= 42 && seoTitle.length <= 68;
  const seoDescLenOk = seoDesc.length >= 115 && seoDesc.length <= 165;
  const seoDescOk = seoDescLenOk && (normKw ? containsKeyword(normDesc) : true);
  const slugOk = slug.length >= 12 && (normKw ? containsKeyword(normSlug) : true);
  const wordsPoints =
    wordCount >= 900 ? 12 : wordCount >= 700 ? 9 : wordCount >= 450 ? 5 : 0;
  const headingPoints =
    h2Matches.length >= 3 ? 10 : h2Matches.length >= 2 ? 6 : h2Matches.length >= 1 ? 3 : 0;
  const kwIntroAndH2Points =
    (normKw ? (containsKeyword(introSlice) ? 5 : 0) : 5) +
    (normKw ? (containsKeyword(h2Combined) ? 5 : 0) : 5);
  const readabilityOk = hasList && hasCallout;
  const readabilityPoints = readabilityOk ? 6 : hasList || hasCallout ? 3 : 0;
  const faqPoints = faqCount >= 3 ? 10 : faqCount >= 1 ? 5 : 0;
  const coverOk = Boolean(article.coverImage?.trim());
  const coverAltOk = Boolean(article.coverAlt?.trim() || article.title?.trim());
  const coverPoints = coverOk && coverAltOk ? 6 : coverOk ? 4 : 0;
  const infographicOk = Boolean(article.infographicImage?.trim());

  const cannibal = focusKeyword
    ? checkKeywordCannibalization(
        focusKeyword,
        title,
        existingPosts,
        [],
        article.id
      )
    : { hasConflict: false, conflicts: [] };

  const checks: SeoScoreCheckItem[] = [
    {
      id: "kw_title",
      label: "Hedef anahtar kelime başlıkta (H1)",
      passed: kwInTitle,
      points: kwInTitle ? 10 : 0,
      maxPoints: 10,
      tip: kwInTitle
        ? undefined
        : "Hedef anahtar kelimeyi veya tüm ana köklerini makale başlığına doğal biçimde ekleyin.",
    },
    {
      id: "seo_title_len",
      label: `SEO başlık uzunluğu (${seoTitle.length} kr.)`,
      passed: seoTitleOk,
      points: seoTitleOk ? 8 : seoTitle.length >= 30 ? 4 : 0,
      maxPoints: 8,
      tip: seoTitleOk
        ? undefined
        : "Google SERP için SEO başlığını 45–65 karakter arasında tutun.",
    },
    {
      id: "meta_desc",
      label: `Meta açıklama (${seoDesc.length} kr. + kelime)`,
      passed: seoDescOk,
      points: seoDescOk ? 10 : seoDescLenOk ? 6 : seoDesc.length >= 70 ? 3 : 0,
      maxPoints: 10,
      tip: seoDescOk
        ? undefined
        : "Meta açıklamayı 120–160 karakter aralığında yazıp hedef kelimeyi geçirin.",
    },
    {
      id: "slug_kw",
      label: "URL (slug) hedef kelime uyumu",
      passed: slugOk,
      points: slugOk ? 6 : slug.length > 0 ? 3 : 0,
      maxPoints: 6,
      tip: slugOk
        ? undefined
        : "Kısa, Türkçe karaktersiz ve hedef kelime içeren bir URL kullanın.",
    },
    {
      id: "word_count",
      label: `Kelime sayısı (${wordCount} kelime)`,
      passed: wordCount >= 900,
      points: wordsPoints,
      maxPoints: 12,
      tip:
        wordCount >= 900
          ? undefined
          : "Rehber niteliğindeki içerikler için en az 900 kelime hedefleyin.",
    },
    {
      id: "headings",
      label: `Başlık hiyerarşisi (${h2Matches.length} H2, ${h3Matches.length} H3)`,
      passed: h2Matches.length >= 3,
      points: headingPoints,
      maxPoints: 10,
      tip:
        h2Matches.length >= 3
          ? undefined
          : "İçindekiler (TOC) ve okunabilirlik için en az 3 adet ## H2 alt başlığı ekleyin.",
    },
    {
      id: "kw_placement",
      label: "Hedef kelime giriş ve alt başlıklarda",
      passed: kwIntroAndH2Points === 10,
      points: kwIntroAndH2Points,
      maxPoints: 10,
      tip:
        kwIntroAndH2Points === 10
          ? undefined
          : "Hedef kelimeyi ilk paragrafta ve en az bir H2 başlığında geçirin.",
    },
    {
      id: "readability",
      label: "Okunabilirlik (madde listesi & özet kutusu)",
      passed: readabilityOk,
      points: readabilityPoints,
      maxPoints: 6,
      tip: readabilityOk
        ? undefined
        : "'>' ile özet kutusu (callout) ve '-' ile madde işaretli listeler ekleyin.",
    },
    {
      id: "aeo_faq",
      label: `AEO / SSS bloğu (${faqCount} soru)`,
      passed: faqCount >= 3,
      points: faqPoints,
      maxPoints: 10,
      tip:
        faqCount >= 3
          ? undefined
          : "Google ve yapay zeka arama motorları (FAQPage schema) için en az 3 SSS ekleyin.",
    },
    {
      id: "cover_visual",
      label: "Kapak görseli ve SEO alt metni",
      passed: coverOk && coverAltOk,
      points: coverPoints,
      maxPoints: 6,
      tip:
        coverOk && coverAltOk
          ? undefined
          : "Kapak görseli ve açıklayıcı alt metin (coverAlt) tanımlayın.",
    },
    {
      id: "infographic_visual",
      label: "Özet infografik görseli",
      passed: infographicOk,
      points: infographicOk ? 6 : 0,
      maxPoints: 6,
      tip: infographicOk
        ? undefined
        : "SEOTANK standardı gibi yazıya özel bir özet infografik görseli ekleyin.",
    },
    {
      id: "no_cannibal",
      label: "Çakışma (Cannibalization) yok",
      passed: !cannibal.hasConflict,
      points: cannibal.hasConflict ? 0 : 6,
      maxPoints: 6,
      tip: cannibal.hasConflict
        ? `Çakışma bulundu: "${cannibal.conflicts[0]?.title}". Farklı bir odak kelime seçin.`
        : undefined,
    },
  ];

  const totalScore = checks.reduce((sum, c) => sum + c.points, 0);
  const score = Math.max(0, Math.min(100, Math.round(totalScore)));

  return {
    score,
    wordCount,
    headingCount,
    faqCount,
    checks,
  };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function toAbsExportUrl(siteUrl: string, pathOrUrl: string): string {
  if (!pathOrUrl) return "";
  if (/^(https?:\/\/|data:)/i.test(pathOrUrl)) return pathOrUrl;
  const cleanSite = siteUrl.replace(/\/+$/, "");
  const cleanPath = pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`;
  return `${cleanSite}${cleanPath}`;
}

export function exportArticleAsMarkdown(post: BlogPost, siteUrl: string): string {
  const coverUrl = toAbsExportUrl(siteUrl, post.coverImage);
  const infoUrl = post.infographicImage
    ? toAbsExportUrl(siteUrl, post.infographicImage)
    : "";

  const frontmatter = [
    "---",
    `title: "${post.title.replace(/"/g, '\\"')}"`,
    `slug: "${post.slug}"`,
    `seoTitle: "${(post.seoTitle || post.title).replace(/"/g, '\\"')}"`,
    `description: "${(post.seoDescription || post.excerpt).replace(/"/g, '\\"')}"`,
    `focusKeyword: "${(post.focusKeyword || "").replace(/"/g, '\\"')}"`,
    `category: "${post.category}"`,
    `language: "${post.language || "tr"}"`,
    `publishedAt: "${post.publishedAt}"`,
    `seoScore: ${post.seoScore ?? 0}`,
    "---",
  ].join("\n");

  const parts: string[] = [frontmatter, "", `# ${post.title}`, ""];

  if (coverUrl) {
    parts.push(`![${post.coverAlt || post.title}](${coverUrl})`, "");
  }
  if (post.excerpt) {
    parts.push(post.excerpt, "");
  }
  parts.push(post.content, "");

  if (infoUrl) {
    parts.push(
      `## Özet İnfografik`,
      "",
      `![${post.infographicAlt || `${post.title} Özet İnfografik`}](${infoUrl})`,
      ""
    );
  }

  if (post.faqs && post.faqs.length > 0) {
    parts.push("## Sıkça Sorulan Sorular", "");
    for (const faq of post.faqs) {
      parts.push(`### ${faq.question}`, "", faq.answer, "");
    }
  }

  return parts.join("\n");
}

function renderMarkdownBodyToHtml(content: string): string {
  const lines = content.split(/\r?\n/);
  const out: string[] = [];
  let inList = false;

  const closeList = () => {
    if (inList) {
      out.push("</ul>");
      inList = false;
    }
  };

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) {
      closeList();
      continue;
    }
    if (line.startsWith("- ") || line.startsWith("• ")) {
      if (!inList) {
        out.push("<ul>");
        inList = true;
      }
      out.push(`  <li>${escapeHtml(line.slice(2).trim())}</li>`);
      continue;
    }
    closeList();
    if (line.startsWith("### ")) {
      out.push(`<h3>${escapeHtml(line.slice(4).trim())}</h3>`);
    } else if (line.startsWith("## ")) {
      const h = line.slice(3).trim();
      out.push(`<h2 id="${escapeHtml(slugifySeo(h))}">${escapeHtml(h)}</h2>`);
    } else if (line.startsWith("> ")) {
      out.push(`<blockquote>${escapeHtml(line.slice(2).trim())}</blockquote>`);
    } else {
      out.push(`<p>${escapeHtml(line)}</p>`);
    }
  }
  closeList();
  return out.join("\n");
}

export function exportArticleAsHtml(post: BlogPost, siteUrl: string): string {
  const coverUrl = toAbsExportUrl(siteUrl, post.coverImage);
  const infoUrl = post.infographicImage
    ? toAbsExportUrl(siteUrl, post.infographicImage)
    : "";
  const canonicalUrl = `${siteUrl.replace(/\/+$/, "")}/blog/${post.slug}`;

  const schemaBlocks: Record<string, unknown>[] = [
    {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: post.title,
      description: post.seoDescription || post.excerpt,
      image: coverUrl,
      datePublished: post.publishedAt,
      inLanguage: post.language || "tr",
      mainEntityOfPage: canonicalUrl,
    },
  ];
  if (post.faqs && post.faqs.length > 0) {
    schemaBlocks.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: post.faqs.map((f) => ({
        "@type": "Question",
        name: f.question,
        acceptedAnswer: { "@type": "Answer", text: f.answer },
      })),
    });
  }

  const faqHtml =
    post.faqs && post.faqs.length > 0
      ? `<section class="faq"><h2>Sıkça Sorulan Sorular</h2>${post.faqs
          .map(
            (f) =>
              `<div class="faq-item"><h3>${escapeHtml(f.question)}</h3><p>${escapeHtml(f.answer)}</p></div>`
          )
          .join("\n")}</section>`
      : "";

  const safeSchemas = schemaBlocks
    .map(
      (s) =>
        `<script type="application/ld+json">${JSON.stringify(s)
          .replace(/</g, "\\u003c")
          .replace(/>/g, "\\u003e")
          .replace(/&/g, "\\u0026")}</script>`
    )
    .join("\n");

  return `<!DOCTYPE html>
<html lang="${escapeHtml(post.language || "tr")}">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${escapeHtml(post.seoTitle || post.title)}</title>
<meta name="description" content="${escapeHtml(post.seoDescription || post.excerpt)}" />
<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
${safeSchemas}
<style>
  body { font-family: system-ui, -apple-system, sans-serif; color: #111317; background: #f6f7f9; margin: 0; padding: 32px 16px; line-height: 1.7; }
  article { max-width: 820px; margin: 0 auto; background: #fff; border-radius: 20px; padding: 36px; border: 1px solid #e4e4e7; }
  h1 { font-size: 2rem; line-height: 1.25; margin-top: 8px; }
  h2 { font-size: 1.4rem; margin-top: 28px; color: #111317; }
  h3 { font-size: 1.15rem; margin-top: 20px; }
  blockquote { border-left: 4px solid #ff5f00; background: #fff7ed; padding: 14px 18px; border-radius: 10px; margin: 20px 0; }
  img { width: 100%; height: auto; border-radius: 14px; margin: 18px 0; }
  .meta { font-size: 0.85rem; color: #52525b; font-weight: 600; }
  .faq { margin-top: 32px; padding-top: 20px; border-top: 1px solid #e4e4e7; }
  .faq-item { background: #fafafa; border: 1px solid #e4e4e7; border-radius: 12px; padding: 14px 18px; margin-bottom: 12px; }
</style>
</head>
<body>
<article>
  <p class="meta">${escapeHtml(post.category)} · ${escapeHtml(post.publishedAt)} · ${escapeHtml(post.author)}</p>
  <h1>${escapeHtml(post.title)}</h1>
  <p><strong>${escapeHtml(post.excerpt)}</strong></p>
  ${coverUrl ? `<img src="${escapeHtml(coverUrl)}" alt="${escapeHtml(post.coverAlt || post.title)}" />` : ""}
  ${renderMarkdownBodyToHtml(post.content)}
  ${infoUrl ? `<h2>Özet İnfografik</h2><img src="${escapeHtml(infoUrl)}" alt="${escapeHtml(post.infographicAlt || `${post.title} Özet İnfografik`)}" />` : ""}
  ${faqHtml}
</article>
</body>
</html>`;
}

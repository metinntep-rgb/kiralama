import { GoogleGenAI } from "@google/genai";
import type {
  BlogPost,
  PostCategory,
  SeoContentFormat,
  SeoCoverStyle,
  SeoFaqItem,
  SeoScoreReport,
  SeoTopicItem,
  SiteStore,
} from "@/lib/types";
import {
  checkKeywordCannibalization,
  scoreArticleSeo,
  slugifySeo,
} from "@/lib/seo-engine/scorer";
import {
  generateAndSaveCoverVisual,
  generateAndSaveInfographicVisual,
} from "@/lib/seo-engine/visuals";
import {
  injectSmartInternalLinks,
  type InternalLinkTarget,
} from "@/lib/seo-engine/internal-linker";

export function buildSiteInternalLinkTargets(
  store: SiteStore,
  excludePostId?: string
): InternalLinkTarget[] {
  const targets: InternalLinkTarget[] = [
    {
      phrase: "Gaziantep Havalimanı araç kiralama",
      href: "/gaziantep-havalimani-arac-kiralama",
      label: "Gaziantep Havalimanı (GZT) Araç Kiralama",
    },
    {
      phrase: "Gaziantep Havalimanı (GZT)",
      href: "/gaziantep-havalimani-arac-kiralama",
      label: "Gaziantep Havalimanı (GZT) 7/24 Teslimat",
    },
    {
      phrase: "araç filomuz",
      href: "/arac-filosu",
      label: "Gaziantep Araç Kiralama Filosu ve Fiyatlar",
    },
    {
      phrase: "kiralık araç filosu",
      href: "/arac-filosu",
      label: "Gaziantep Araç Kiralama Filosu",
    },
    {
      phrase: "tek yön drop",
      href: "/transfer",
      label: "Şehirlerarası Tek Yön Drop ve VIP Transfer",
    },
    {
      phrase: "VIP transfer",
      href: "/transfer",
      label: "Gaziantep Şoförlü VIP Transfer Hizmeti",
    },
    {
      phrase: "kiralama şartları",
      href: "/kiralama-kosullari",
      label: "Gaziantep Araç Kiralama Koşulları",
    },
  ];

  for (const v of store.vehicles.filter((x) => x.isAvailable).slice(0, 6)) {
    targets.push({
      phrase: v.name.replace(/\s*\([^)]*\)\s*/g, "").trim(),
      href: `/arac/${v.slug}`,
      label: `${v.name} Kiralama`,
    });
  }

  for (const p of store.posts
    .filter((x) => x.isPublished && x.id !== excludePostId)
    .slice(0, 8)) {
    if (p.focusKeyword) {
      targets.push({
        phrase: p.focusKeyword,
        href: `/blog/${p.slug}`,
        label: p.title,
      });
    }
  }

  return targets;
}

const VALID_FORMATS = new Set<SeoContentFormat>([
  "Rehber",
  "Bilgi",
  "Nasıl Yapılır",
  "Haber",
]);
const VALID_CATEGORIES = new Set<PostCategory>([
  "Haberler",
  "Gaziantep Rehberi",
  "Araç Kiralama İpuçları",
  "Duyuru",
]);
const VALID_INTENTS = new Set<SeoTopicItem["searchIntent"]>([
  "Bilgilendirici",
  "Ticari",
  "Yerel",
  "Karşılaştırma",
]);

function resolveGeminiKey(store: SiteStore): string {
  return (
    store.settings.geminiApiKey?.trim() ||
    process.env.GEMINI_API_KEY?.trim() ||
    ""
  );
}

async function callGeminiJson<T>(
  apiKey: string,
  prompt: string
): Promise<T> {
  const ai = new GoogleGenAI({ apiKey });
  const models = ["gemini-2.5-flash", "gemini-2.0-flash"];
  let lastError: unknown = null;

  for (const model of models) {
    try {
      const res = await ai.models.generateContent({
        model,
        contents: [prompt],
        config: {
          responseMimeType: "application/json",
        },
      });
      const text = (res.text || "").trim();
      if (!text) throw new Error("Gemini boş yanıt döndürdü.");
      return JSON.parse(text) as T;
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError instanceof Error
    ? lastError
    : new Error("Gemini AI yanıtı alınamadı.");
}

export async function discoverSeoTopics(
  store: SiteStore,
  options: {
    language: string;
    count: number;
    focusArea?: string;
    competitorDomain?: string;
    serperContext?: string[];
  }
): Promise<{ topics: SeoTopicItem[]; skippedConflicts: number }> {
  const apiKey = resolveGeminiKey(store);
  if (!apiKey) {
    throw new Error(
      "Konu keşfi için Gemini API anahtarı gerekli. Site & API Ayarları sekmesinden ekleyebilirsiniz."
    );
  }

  const existingPostsSummary = store.posts
    .map((p) => `- ${p.title} [${p.focusKeyword || p.slug}]`)
    .join("\n");
  const existingTopicsSummary = store.seoAutopilot.topics
    .map((t) => `- ${t.title} [${t.focusKeyword}]`)
    .join("\n");

  const count = Math.max(1, Math.min(10, options.count || 5));
  const prompt = `Sen kıdemli bir SEO ve içerik stratejistisin.
Marka bağlamı:
${store.seoAutopilot.config.brandVoicePrompt}

Hedef dil: ${options.language} (tüm başlık ve anahtar kelimeleri doğal olarak bu dilde sıfırdan yaz, çeviri gibi durmasın).
Odak alan / not: ${options.focusArea || "Gaziantep araç kiralama, havalimanı teslimat, çevre il gezileri, tek yön drop, kurumsal filo"}
${options.competitorDomain ? `Rakip domain bağlamı: ${options.competitorDomain}` : ""}
${options.serperContext?.length ? `Güncel Google arama / Soru verisi:\n${options.serperContext.join("\n")}` : ""}

YASAK / ÇAKIŞMAMASI GEREKEN MEVCUT YAZILAR:
${existingPostsSummary || "(yok)"}

YASAK / ÇAKIŞMAMASI GEREKEN MEVCUT KONULAR:
${existingTopicsSummary || "(yok)"}

Yukarıdakilerle HİÇ çakışmayan (anti-cannibalization) tam ${count} adet yüksek potansiyelli SEO konusu üret.
Sadece şu JSON yapısını döndür:
{
  "topics": [
    {
      "title": "...",
      "focusKeyword": "...",
      "secondaryKeywords": ["...", "..."],
      "format": "Rehber",
      "category": "Gaziantep Rehberi",
      "targetWordCount": 1150,
      "estimatedVolume": 950,
      "cpcStrength": 4,
      "searchIntent": "Ticari"
    }
  ]
}
format: "Rehber" | "Bilgi" | "Nasıl Yapılır" | "Haber"
category: "Haberler" | "Gaziantep Rehberi" | "Araç Kiralama İpuçları" | "Duyuru"
searchIntent: "Bilgilendirici" | "Ticari" | "Yerel" | "Karşılaştırma"
cpcStrength: 1-5 arası tam sayı.`;

  const data = await callGeminiJson<{
    topics?: Array<{
      title?: string;
      focusKeyword?: string;
      secondaryKeywords?: string[];
      format?: string;
      category?: string;
      targetWordCount?: number;
      estimatedVolume?: number;
      cpcStrength?: number;
      searchIntent?: string;
    }>;
  }>(apiKey, prompt);

  const created: SeoTopicItem[] = [];
  let skippedConflicts = 0;

  for (const item of data.topics || []) {
    const title = (item.title || "").trim();
    const focusKeyword = (item.focusKeyword || "").trim();
    if (!title || !focusKeyword) continue;

    const check = checkKeywordCannibalization(
      focusKeyword,
      title,
      store.posts,
      [...store.seoAutopilot.topics, ...created]
    );
    if (check.hasConflict) {
      skippedConflicts += 1;
      continue;
    }

    const rawCpc = Math.round(Number(item.cpcStrength) || 3);
    const cpcStrength = Math.max(1, Math.min(5, rawCpc)) as 1 | 2 | 3 | 4 | 5;
    const format = VALID_FORMATS.has(item.format as SeoContentFormat)
      ? (item.format as SeoContentFormat)
      : "Rehber";
    const category = VALID_CATEGORIES.has(item.category as PostCategory)
      ? (item.category as PostCategory)
      : "Araç Kiralama İpuçları";
    const searchIntent = VALID_INTENTS.has(
      item.searchIntent as SeoTopicItem["searchIntent"]
    )
      ? (item.searchIntent as SeoTopicItem["searchIntent"])
      : "Bilgilendirici";

    created.push({
      id: `topic-${Date.now()}-${created.length}`,
      title,
      focusKeyword,
      secondaryKeywords: Array.isArray(item.secondaryKeywords)
        ? item.secondaryKeywords.slice(0, 4)
        : [],
      format,
      category,
      language: options.language || "tr",
      coverStyle: store.seoAutopilot.config.defaultCoverStyle || "Editoryal",
      targetWordCount: Math.max(850, Math.min(2000, Number(item.targetWordCount) || 1150)),
      estimatedVolume: Math.max(50, Number(item.estimatedVolume) || 450),
      cpcStrength,
      searchIntent,
      status: "pool",
      source: "ai",
      createdAt: new Date().toISOString(),
    });
  }

  return { topics: created, skippedConflicts };
}

interface GeneratedArticleJson {
  title: string;
  slug: string;
  seoTitle: string;
  seoDescription: string;
  excerpt: string;
  content: string;
  coverAlt: string;
  infographicAlt: string;
  faqs: SeoFaqItem[];
  infographic: {
    headline: string;
    stats: Array<{ label: string; value: string }>;
    steps: Array<{ title: string; detail: string }>;
    takeaway: string;
  };
}

function buildFallbackInfographic(topic: SeoTopicItem, title: string) {
  return {
    headline: title.slice(0, 68),
    stats: [
      { label: "Hedef Kelime Hacmi", value: `${topic.estimatedVolume}+ / ay` },
      { label: "Rezervasyon Modeli", value: "Ön Ödemesiz" },
      { label: "Havalimanı Destek", value: "7/24 GZT" },
    ],
    steps: [
      { title: "Tarih & Araç Seçimi", detail: "Online takvimden uygun aracı belirleyin." },
      { title: "Hızlı Onay", detail: "WhatsApp veya telefonla müsaitlik teyidi alın." },
      { title: "Esnek Teslimat", detail: "Havalimanı veya merkez ofisten teslim alın." },
      { title: "Şeffaf Kullanım", detail: "Kasko ve yol yardımı güvencesiyle yola çıkın." },
    ],
    takeaway:
      "Öztürk Rent A Car ile Gaziantep'te sürpriz ücret ve online kredi kartı şartı olmadan güvenle araç kiralayın.",
  };
}

export async function generateFullSeoArticle(
  store: SiteStore,
  topic: SeoTopicItem,
  publishImmediately: boolean
): Promise<{
  post: BlogPost;
  scoreReport: SeoScoreReport;
  coverMethod: "ai-image" | "svg-editorial";
}> {
  const apiKey = resolveGeminiKey(store);
  if (!apiKey) {
    throw new Error(
      "Makale üretmek için Gemini API anahtarı gerekli. Site & API Ayarları sekmesinden ekleyebilirsiniz."
    );
  }

  const language = topic.language || store.seoAutopilot.config.defaultLanguage || "tr";
  const coverStyle: SeoCoverStyle =
    topic.coverStyle || store.seoAutopilot.config.defaultCoverStyle || "Editoryal";
  const targetWords = Math.max(950, topic.targetWordCount || 1100);

  const prompt = `Sen Öztürk Rent A Car için çalışan uzman SEO + AEO içerik yazarısın.
Marka Bilgileri:
${store.seoAutopilot.config.brandVoicePrompt}
Telefon & WhatsApp: ${store.settings.phoneDisplay}

İçerik Görevi:
- Başlık fikri: ${topic.title}
- Odak anahtar kelime (MUTLAKA başlıkta, ilk paragrafta, en az bir H2 başlığında, SEO başlığında ve meta açıklamada geçsin): ${topic.focusKeyword}
- Yardımcı kelimeler: ${(topic.secondaryKeywords || []).join(", ") || "Gaziantep araç kiralama, GZT"}
- Format: ${topic.format}
- Kategori: ${topic.category}
- Yazım dili: ${language} (doğrudan bu dilde özgün olarak yaz)
- Hedef kelime sayısı: En az ${targetWords} kelime

İçerik biçimlendirme kuralları (content alanı):
- Düz Markdown kullan: İlk satırda "> Kısa Özet: ..." şeklinde özet callout kutusu yaz.
- En az 4 adet "## " H2 ana başlığı ve gerekirse "### " H3 alt başlıkları kullan.
- En az 2 farklı bölümde "- " ile başlayan madde işaretli listeler kullan.
- Online kredi kartı ön ödemesi alınmadığını ve WhatsApp / telefonla hızlı onay verildiğini doğal biçimde belirt.

Yalnızca şu JSON yapısını döndür:
{
  "title": "...",
  "slug": "kisa-turkce-karaktersiz-url",
  "seoTitle": "45-62 karakter arası SEO başlığı",
  "seoDescription": "125-158 karakter arası, odak kelime içeren meta açıklama",
  "excerpt": "1-2 cümlelik özet",
  "content": "> Kısa Özet: ...\\n\\n## 1. ...",
  "coverAlt": "Kapak görseli için SEO alt metni",
  "infographicAlt": "İnfografik için SEO alt metni",
  "faqs": [
    { "question": "...", "answer": "..." },
    { "question": "...", "answer": "..." },
    { "question": "...", "answer": "..." },
    { "question": "...", "answer": "..." }
  ],
  "infographic": {
    "headline": "Kısa infografik başlığı (max 58 kr.)",
    "stats": [
      { "label": "...", "value": "..." },
      { "label": "...", "value": "..." },
      { "label": "...", "value": "..." }
    ],
    "steps": [
      { "title": "...", "detail": "..." },
      { "title": "...", "detail": "..." },
      { "title": "...", "detail": "..." },
      { "title": "...", "detail": "..." }
    ],
    "takeaway": "Tek cümlelik vurgulu sonuç notu."
  }
}`;

  const raw = await callGeminiJson<GeneratedArticleJson>(apiKey, prompt);
  const title = (raw.title || topic.title).trim();

  const existingSlugs = new Set(store.posts.map((p) => p.slug));
  let slug = slugifySeo(raw.slug || topic.focusKeyword || title);
  if (!slug) slug = `rehber-${Date.now()}`;
  if (existingSlugs.has(slug)) {
    slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
  }

  const [coverResult, infoResult] = await Promise.all([
    generateAndSaveCoverVisual({
      slug,
      title,
      category: topic.category,
      focusKeyword: topic.focusKeyword,
      style: coverStyle,
      brandName: store.settings.companyName,
      apiKey,
    }),
    generateAndSaveInfographicVisual({
      slug,
      data: {
        ...(raw.infographic?.stats?.length && raw.infographic?.steps?.length
          ? raw.infographic
          : buildFallbackInfographic(topic, title)),
        badge: topic.format,
        brandName: store.settings.companyName,
        phoneDisplay: store.settings.phoneDisplay,
      },
    }),
  ]);

  const faqs = Array.isArray(raw.faqs)
    ? raw.faqs
        .filter((f) => f?.question?.trim() && f?.answer?.trim())
        .slice(0, 6)
    : [];

  const rawContent = (raw.content || "").trim();
  const finalContent = store.seoAutopilot.config.enableInternalLinking
    ? injectSmartInternalLinks(
        rawContent,
        buildSiteInternalLinkTargets(store),
        5
      ).content
    : rawContent;

  const post: BlogPost = {
    id: `post-seo-${Date.now()}`,
    slug,
    title,
    excerpt: (raw.excerpt || "").trim() || (raw.seoDescription || title).trim(),
    content: finalContent,
    category: topic.category,
    coverImage: coverResult.url,
    coverAlt: (raw.coverAlt || `${title} — ${store.settings.companyName}`).trim(),
    infographicImage: infoResult.url,
    infographicAlt: (
      raw.infographicAlt || `${title} — Özet İnfografik`
    ).trim(),
    seoTitle: (raw.seoTitle || title).trim().slice(0, 72),
    seoDescription: (raw.seoDescription || raw.excerpt || title)
      .trim()
      .slice(0, 170),
    publishedAt: new Date().toISOString().slice(0, 10),
    isPublished: publishImmediately,
    approvalStatus: publishImmediately ? "published" : "pending_approval",
    author: store.settings.companyName || "Öztürk Rent A Car",
    focusKeyword: topic.focusKeyword,
    format: topic.format,
    language,
    coverStyle,
    faqs,
    sourceTopicId: topic.id,
  };

  const scoreReport = scoreArticleSeo(post, store.posts);
  post.seoScore = scoreReport.score;

  return {
    post,
    scoreReport,
    coverMethod: coverResult.method,
  };
}

export async function boostExistingArticle(
  store: SiteStore,
  existingPost: BlogPost
): Promise<{ post: BlogPost; scoreReport: SeoScoreReport }> {
  const apiKey = resolveGeminiKey(store);
  if (!apiKey) {
    throw new Error(
      "Mevcut makaleyi iyileştirmek için Gemini API anahtarı gerekli. Site & API Ayarları sekmesinden ekleyebilirsiniz."
    );
  }

  const currentReport = scoreArticleSeo(existingPost, store.posts);
  const missingTips = currentReport.checks
    .filter((c) => !c.passed)
    .map((c) => `- ${c.label}: ${c.tip || "İyileştir"}`)
    .join("\n");

  const prompt = `Sen kıdemli bir SEO ve AEO içerik editörüsün. Mevcut bir blog yazısını 95+ SEO skoruna çıkarmak için geliştir.
Marka bağlamı:
${store.seoAutopilot.config.brandVoicePrompt}
Telefon & WhatsApp: ${store.settings.phoneDisplay}

Mevcut Yazı:
- Başlık: ${existingPost.title}
- Mevcut Odak Kelime: ${existingPost.focusKeyword || "(yok — en uygun odak kelimeyi seç)"}
- Kategori: ${existingPost.category}
- Mevcut İçerik:
${existingPost.content.slice(0, 4200)}

Eksikler (MUTLAKA GİDER):
${missingTips || "- İçeriği daha kapsamlı ve AEO uyumlu hale getir."}

Kurallar:
- Mevcut bilgiyi koru ve genişlet (en az 950 kelime).
- İlk satırda "> Kısa Özet: ..." callout kutusu olsun.
- En az 4 adet "## " H2 başlığı ve en az 2 madde işaretli liste ("- ") olsun.
- Odak kelime başlıkta, ilk paragrafta, en az bir H2'de, seoTitle ve seoDescription'da geçsin.
- En az 4 özgün ve faydalı SSS (faqs) ekle.
- Sadece şu JSON yapısını döndür:
{
  "title": "...",
  "focusKeyword": "...",
  "seoTitle": "45-62 karakter arası SEO başlığı",
  "seoDescription": "125-158 karakter arası meta açıklama",
  "excerpt": "1-2 cümlelik özet",
  "content": "> Kısa Özet: ...\\n\\n## 1. ...",
  "coverAlt": "Açıklayıcı kapak alt metni",
  "infographicAlt": "Açıklayıcı infografik alt metni",
  "faqs": [
    { "question": "...", "answer": "..." }
  ],
  "infographic": {
    "headline": "Kısa başlık",
    "stats": [
      { "label": "...", "value": "..." },
      { "label": "...", "value": "..." },
      { "label": "...", "value": "..." }
    ],
    "steps": [
      { "title": "...", "detail": "..." },
      { "title": "...", "detail": "..." },
      { "title": "...", "detail": "..." },
      { "title": "...", "detail": "..." }
    ],
    "takeaway": "Tek cümlelik özet sonuç."
  }
}`;

  const raw = await callGeminiJson<Partial<GeneratedArticleJson> & { focusKeyword?: string }>(
    apiKey,
    prompt
  );

  const nextTitle = (raw.title || existingPost.title).trim();
  const nextKw = (raw.focusKeyword || existingPost.focusKeyword || "").trim();
  const rawBody = (raw.content || existingPost.content).trim();
  const linkedBody = store.seoAutopilot.config.enableInternalLinking
    ? injectSmartInternalLinks(
        rawBody,
        buildSiteInternalLinkTargets(store, existingPost.id),
        5
      ).content
    : rawBody;

  const infoPayload =
    raw.infographic?.stats?.length && raw.infographic?.steps?.length
      ? raw.infographic
      : {
          headline: nextTitle.slice(0, 68),
          stats: [
            { label: "Havalimanı Hizmeti", value: "7/24 GZT" },
            { label: "Rezervasyon", value: "Ön Ödemesiz" },
            { label: "Günlük KM", value: "200 KM" },
          ],
          steps: [
            { title: "Hızlı Seçim", detail: "Online filodan uygun aracı belirleyin." },
            { title: "WhatsApp Onay", detail: "Ön ödemesiz müsaitlik teyidi alın." },
            { title: "Kolay Teslimat", detail: "GZT veya merkez ofisten teslim alın." },
            { title: "Tam Kasko", detail: "7/24 yol yardım güvencesiyle yola çıkın." },
          ],
          takeaway:
            "Öztürk Rent A Car ile Gaziantep'te şeffaf ve güvenli araç kiralama deneyimi.",
        };

  const infoVisual = await generateAndSaveInfographicVisual({
    slug: existingPost.slug,
    data: {
      ...infoPayload,
      badge: existingPost.format || "ÖZET İNFOGRAFİK",
      brandName: store.settings.companyName,
      phoneDisplay: store.settings.phoneDisplay,
    },
  });

  let coverImage = existingPost.coverImage;
  if (!coverImage?.trim()) {
    const coverRes = await generateAndSaveCoverVisual({
      slug: existingPost.slug,
      title: nextTitle,
      category: existingPost.category,
      focusKeyword: nextKw,
      style:
        existingPost.coverStyle ||
        store.seoAutopilot.config.defaultCoverStyle ||
        "Editoryal",
      brandName: store.settings.companyName,
      apiKey,
    });
    coverImage = coverRes.url;
  }

  const upgraded: BlogPost = {
    ...existingPost,
    title: nextTitle,
    focusKeyword: nextKw || existingPost.focusKeyword,
    seoTitle: (raw.seoTitle || existingPost.seoTitle || nextTitle)
      .trim()
      .slice(0, 72),
    seoDescription: (
      raw.seoDescription ||
      existingPost.seoDescription ||
      raw.excerpt ||
      existingPost.excerpt
    )
      .trim()
      .slice(0, 170),
    excerpt: (raw.excerpt || existingPost.excerpt).trim(),
    content: linkedBody,
    coverImage,
    coverAlt: (raw.coverAlt || existingPost.coverAlt || nextTitle).trim(),
    infographicImage: infoVisual.url,
    infographicAlt: (
      raw.infographicAlt || `${nextTitle} — Özet İnfografik`
    ).trim(),
    faqs:
      Array.isArray(raw.faqs) && raw.faqs.length > 0
        ? raw.faqs
            .filter((f) => f?.question?.trim() && f?.answer?.trim())
            .slice(0, 6)
        : existingPost.faqs,
  };

  const scoreReport = scoreArticleSeo(upgraded, store.posts);
  upgraded.seoScore = scoreReport.score;

  return { post: upgraded, scoreReport };
}

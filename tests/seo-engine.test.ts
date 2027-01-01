import test from "node:test";
import assert from "node:assert/strict";
import {
  checkKeywordCannibalization,
  exportArticleAsHtml,
  exportArticleAsMarkdown,
  scoreArticleSeo,
} from "../src/lib/seo-engine/scorer.ts";
import {
  analyzeHtmlFor23PointAudit,
  isPrivateIpAddress,
  validateAuditUrl,
} from "../src/lib/seo-engine/audit-parser.ts";
import {
  buildStyledCoverSvg,
  buildSummaryInfographicSvg,
} from "../src/lib/seo-engine/visual-svg.ts";
import {
  injectSmartInternalLinks,
  parseInlineMarkdownLinks,
} from "../src/lib/seo-engine/internal-linker.ts";
import { autoScheduleTopics } from "../src/lib/seo-engine/scheduler.ts";
import {
  findPostBySlugOrAlias,
  isTrackable404Path,
  normalizeRoutePath,
  suggestRedirectTarget,
  validateRedirectRule,
} from "../src/lib/seo-engine/redirects.ts";
import type { BlogPost, SeoTopicItem } from "../src/lib/types.ts";

test("checkKeywordCannibalization detects Turkish normalized duplicates and respects excludeId", () => {
  const existing: Array<Pick<BlogPost, "id" | "title" | "slug" | "focusKeyword">> = [
    {
      id: "p1",
      title: "Gaziantep Havalimanı Araç Kiralama Şartları",
      slug: "gaziantep-havalimani-arac-kiralama-sartlari",
      focusKeyword: "gaziantep havalimanı araç kiralama",
    },
  ];

  const dup = checkKeywordCannibalization(
    "Gaziantep Havalimani Arac Kiralama",
    "Yeni Başlık",
    existing
  );
  assert.equal(dup.hasConflict, true);
  assert.equal(dup.conflicts[0]?.id, "p1");

  const selfOk = checkKeywordCannibalization(
    "gaziantep havalimanı araç kiralama",
    "Aynı Yazı",
    existing,
    [],
    "p1"
  );
  assert.equal(selfOk.hasConflict, false);

  const unique = checkKeywordCannibalization(
    "halfeti tekne turu ücretleri",
    "Halfeti Tekne Turu ve Rumkale Rehberi",
    existing
  );
  assert.equal(unique.hasConflict, false);
});

test("scoreArticleSeo differentiates strong SEO/AEO articles from weak drafts", () => {
  const longBody = [
    "> Kısa Özet: Gaziantep kış lastikli araç kiralama ile güvenli yolculuk yapın.",
    "## 1. Gaziantep Kış Lastikli Araç Kiralama Nedir?",
    "Gaziantep ve Güneydoğu yollarında kış aylarında güvenli sürüş için " +
      "kış lastikli araç kiralama hizmeti büyük önem taşır. ".repeat(35),
    "- M+S ve kar tanesi logolu güncel lastikler",
    "- 7/24 yol yardımı ve tam kasko güvencesi",
    "## 2. Rezervasyon ve Teslimat Süreci",
    "Ön ödemesiz WhatsApp rezervasyonu ile havalimanında beklemeden teslimat. ".repeat(30),
    "## 3. Fiyatlar ve Uzun Dönem Avantajları",
    "4-7 gün ve 8+ gün kiralamalarda indirimli tarifeler uygulanır. ".repeat(30),
  ].join("\n\n");

  const strong: Partial<BlogPost> = {
    id: "strong-1",
    slug: "gaziantep-kis-lastikli-arac-kiralama-rehberi",
    title: "Gaziantep Kış Lastikli Araç Kiralama Rehberi 2027",
    seoTitle: "Gaziantep Kış Lastikli Araç Kiralama | Öztürk Rent A Car",
    seoDescription:
      "Gaziantep kış lastikli araç kiralama ile soğuk ve yağışlı havalarda güvenle yola çıkın. Ön ödemesiz rezervasyon ve 7/24 GZT teslimat detayları.",
    content: longBody,
    focusKeyword: "gaziantep kış lastikli araç kiralama",
    coverImage: "/api/media/cover.svg",
    coverAlt: "Gaziantep kış lastikli araç kiralama",
    infographicImage: "/api/media/info.svg",
    faqs: [
      { question: "Kış lastiği zorunlu mu?", answer: "Evet, kış döneminde güvenlik için standarttır." },
      { question: "Ek ücret alınır mı?", answer: "Hayır, filomuzda ücretsiz sunulur." },
      { question: "Havalimanında teslim var mı?", answer: "Evet, 7/24 GZT teslimatımız aktiftir." },
    ],
  };

  const weak: Partial<BlogPost> = {
    id: "weak-1",
    slug: "yazi",
    title: "Kısa",
    seoTitle: "Kısa",
    seoDescription: "Çok kısa açıklama.",
    content: "Sadece tek cümlelik içerik.",
    focusKeyword: "gaziantep otomatik araç kiralama",
  };

  const strongReport = scoreArticleSeo(strong);
  const weakReport = scoreArticleSeo(weak);

  assert.ok(strongReport.score >= 90, `Expected >= 90, got ${strongReport.score}`);
  assert.ok(weakReport.score <= 35, `Expected <= 35, got ${weakReport.score}`);
  assert.equal(strongReport.checks.length, 12);
});

test("exportArticleAsMarkdown and exportArticleAsHtml escape script payloads", () => {
  const post: BlogPost = {
    id: "exp-1",
    slug: "test-yazi",
    title: 'Test <script>alert("xss")</script> Rehberi',
    excerpt: "Özet metni",
    content: "> Özet\n\n## Bölüm\n\n- Madde <b>kalın</b>",
    category: "Haberler",
    coverImage: "/images/hero.jpg",
    infographicImage: "/api/media/info.svg",
    seoTitle: "Test Rehberi",
    seoDescription: "Test açıklama",
    publishedAt: "2027-01-01",
    isPublished: true,
    author: "Öztürk Rent A Car",
    faqs: [{ question: "Soru?", answer: "Cevap." }],
  };

  const md = exportArticleAsMarkdown(post, "https://www.ozturkrentacar.com");
  assert.ok(md.includes("https://www.ozturkrentacar.com/images/hero.jpg"));
  assert.ok(md.includes("Sıkça Sorulan Sorular"));

  const html = exportArticleAsHtml(post, "https://www.ozturkrentacar.com");
  assert.equal(html.includes('<script>alert("xss")</script>'), false);
  assert.ok(html.includes("application/ld+json"));
  assert.ok(html.includes("FAQPage"));
});

test("validateAuditUrl and isPrivateIpAddress block SSRF targets", () => {
  assert.equal(validateAuditUrl("http://localhost:3000").ok, false);
  assert.equal(validateAuditUrl("http://127.0.0.1/admin").ok, false);
  assert.equal(validateAuditUrl("http://169.254.169.254/latest/meta-data").ok, false);
  assert.equal(validateAuditUrl("http://192.168.1.1").ok, false);
  assert.equal(validateAuditUrl("ftp://example.com").ok, false);
  assert.equal(validateAuditUrl("https://www.ozturkrentacar.com").ok, true);

  assert.equal(isPrivateIpAddress("10.0.0.5"), true);
  assert.equal(isPrivateIpAddress("172.16.4.2"), true);
  assert.equal(isPrivateIpAddress("::1"), true);
  assert.equal(isPrivateIpAddress("8.8.8.8"), false);
});

test("analyzeHtmlFor23PointAudit returns exactly 23 checks with accurate statuses", () => {
  const html = `<!DOCTYPE html><html lang="tr"><head>
    <title>Gaziantep Araç Kiralama | Öztürk Rent A Car Hizmetleri</title>
    <meta name="description" content="Gaziantep araç kiralama ve Gaziantep Havalimanı (GZT) 7/24 teslimat hizmetleri ile ön ödemesiz hızlı rezervasyon yapın." />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <link rel="canonical" href="https://www.ozturkrentacar.com/" />
    <link rel="icon" href="/favicon.ico" />
    <meta property="og:title" content="Öztürk Rent A Car" />
    <meta property="og:description" content="Güvenilir kiralama" />
    <meta property="og:image" content="https://www.ozturkrentacar.com/hero.jpg" />
    <meta name="twitter:card" content="summary_large_image" />
    <script type="application/ld+json">{"@type":"AutoRental"}</script>
    <script type="application/ld+json">{"@type":"FAQPage"}</script>
  </head><body><header><nav><a href="/a">A</a><a href="/b">B</a><a href="/c">C</a></nav></header>
  <main><h1>Ana Başlık</h1><h2>Alt 1</h2><h2>Alt 2</h2><img src="/a.jpg" alt="Araç" />
  <p>${"Gaziantep araç kiralama rehberi metni. ".repeat(80)}</p></main></body></html>`;

  const result = analyzeHtmlFor23PointAudit({
    url: "https://www.ozturkrentacar.com/",
    html,
    httpStatus: 200,
    responseTimeMs: 320,
    hasRobotsTxt: true,
    robotsBlocksAll: false,
    robotsHasSitemap: true,
    hasSitemapXml: true,
    sitemapUrlCount: 24,
    duplicateTitles: [],
  });

  assert.equal(result.checks.length, 23);
  assert.ok(result.overallScore >= 90, `Expected >= 90, got ${result.overallScore}`);
});

test("SVG generators produce valid XML-escaped SVGs", () => {
  const cover = buildStyledCoverSvg({
    title: 'Gaziantep <Rent> & "Car" Rehberi',
    category: "Haberler",
    focusKeyword: "gaziantep & oto",
    style: "Editoryal",
    brandName: "Öztürk Rent A Car",
  });
  assert.ok(cover.startsWith('<?xml version="1.0"'));
  assert.ok(cover.includes("<svg"));
  assert.equal(cover.includes("<Rent>"), false);
  assert.ok(cover.includes("&lt;Rent&gt;"));

  const info = buildSummaryInfographicSvg({
    headline: "Özet <Başlık> & İpuçları",
    stats: [{ label: "Süre", value: "7/24" }],
    steps: [{ title: "Adım 1", detail: "Detay & açıklama" }],
    takeaway: "Sonuç notu",
    brandName: "Öztürk Rent A Car",
    phoneDisplay: "0549 826 27 27",
  });
  assert.ok(info.includes("</svg>"));
  assert.equal(info.includes("<Başlık>"), false);
  assert.ok(info.includes("&lt;Başlık&gt;"));
});

test("injectSmartInternalLinks inserts contextual links, skips headings, and avoids duplicates", () => {
  const body = [
    "## Gaziantep Havalimanı araç kiralama Rehberi",
    "Yolculuğunuzda Gaziantep Havalimanı araç kiralama ve tek yön drop seçeneklerini değerlendirebilirsiniz.",
    "Ayrıca Gaziantep Havalimanı araç kiralama için 7/24 destek sunulur.",
    "Zaten linklenmiş [mevcut]( /transfer ) metni bozulmamalıdır.",
  ].join("\n");

  const res = injectSmartInternalLinks(
    body,
    [
      { phrase: "Gaziantep Havalimanı araç kiralama", href: "/gaziantep-havalimani-arac-kiralama", label: "GZT Kiralama" },
      { phrase: "tek yön drop", href: "/transfer", label: "Drop Transfer" },
    ],
    4
  );

  // Heading must remain unmodified
  assert.ok(res.content.startsWith("## Gaziantep Havalimanı araç kiralama Rehberi"));
  // Contextual link injected once per href
  const gztMatches = res.content.match(/\]\(\/gaziantep-havalimani-arac-kiralama\)/g) || [];
  assert.equal(gztMatches.length, 1);
  assert.ok(res.content.includes("[tek yön drop](/transfer)"));
  assert.equal(res.insertedCount, 2);

  // Fallback section appended when fewer than 2 contextual matches occur
  const sparse = injectSmartInternalLinks(
    "Genel bir bilgi paragrafı.",
    [
      { phrase: "araç filomuz", href: "/arac-filosu", label: "Filo" },
      { phrase: "kiralama şartları", href: "/kiralama-kosullari", label: "Şartlar" },
    ],
    4
  );
  assert.ok(sparse.content.includes("## İlgili Hizmetler ve Rehberler"));
  assert.ok(sparse.content.includes("[Filo](/arac-filosu)"));
});

test("parseInlineMarkdownLinks parses safe links and neutralizes unsafe protocols", () => {
  const segs = parseInlineMarkdownLinks(
    "Bakın [filo](/arac-filosu), [site](https://www.ozturkrentacar.com) ve [tehlikeli](javascript:alert(1))."
  );
  const links = segs.filter((s) => s.type === "link");
  assert.equal(links.length, 2);
  assert.deepEqual(links[0], { type: "link", label: "filo", href: "/arac-filosu" });
  assert.deepEqual(links[1], {
    type: "link",
    label: "site",
    href: "https://www.ozturkrentacar.com",
  });
  assert.ok(
    segs.some((s) => s.type === "text" && s.text.includes("javascript:alert(1)"))
  );
});

test("autoScheduleTopics respects frequencyDays, preserves existing queued dates, and obeys horizon", () => {
  const makeTopic = (id: string, status: "pool" | "queued", scheduledDate?: string): SeoTopicItem => ({
    id,
    title: `Topic ${id}`,
    focusKeyword: `keyword ${id}`,
    format: "Rehber",
    category: "Haberler",
    language: "tr",
    coverStyle: "Editoryal",
    targetWordCount: 1000,
    estimatedVolume: 500,
    cpcStrength: 3,
    searchIntent: "Bilgilendirici",
    status,
    scheduledDate,
    createdAt: "2027-01-01T00:00:00.000Z",
  });

  const input: SeoTopicItem[] = [
    makeTopic("q1", "queued", "2027-01-05"),
    makeTopic("p1", "pool"),
    makeTopic("p2", "pool"),
    makeTopic("p3", "pool"),
  ];

  const out = autoScheduleTopics(input, 3, "2027-01-01", 12);
  assert.equal(out.topics.find((t) => t.id === "q1")?.scheduledDate, "2027-01-05");
  assert.equal(out.topics.find((t) => t.id === "p1")?.scheduledDate, "2027-01-08");
  assert.equal(out.topics.find((t) => t.id === "p2")?.scheduledDate, "2027-01-11");
  // p3 would fall on 2027-01-14 which is beyond horizon 2027-01-13
  assert.equal(out.topics.find((t) => t.id === "p3")?.status, "pool");
  assert.equal(out.scheduledCount, 2);
});

test("404 redirect helpers normalize paths, filter scanner probes, prevent open redirects, and suggest targets", () => {
  assert.equal(normalizeRoutePath("Eski-Sayfa/?ref=1#top"), "/eski-sayfa");
  assert.equal(normalizeRoutePath("/"), "/");

  assert.equal(isTrackable404Path("/eski-arac-listesi"), true);
  assert.equal(isTrackable404Path("/wp-admin/install.php"), false);
  assert.equal(isTrackable404Path("/.env"), false);
  assert.equal(isTrackable404Path("/api/admin/store"), false);
  assert.equal(isTrackable404Path("/images/missing.png"), false);

  assert.equal(validateRedirectRule("/eski", "https://evil.com").ok, false);
  assert.equal(validateRedirectRule("/eski", "//evil.com").ok, false);
  assert.equal(validateRedirectRule("/panel", "/").ok, false);
  assert.equal(validateRedirectRule("/ayni", "/ayni").ok, false);
  assert.deepEqual(validateRedirectRule("/eski-sayfa/", "/kampanyalar"), {
    ok: true,
    fromPath: "/eski-sayfa",
    toPath: "/kampanyalar",
  });

  const vehicles = [{ slug: "fiat-egea-sedan-otomatik", name: "Fiat Egea Sedan", brand: "Fiat" }];
  const posts = [{ slug: "halfeti-gezi-rotasi", title: "Halfeti Gezi", isPublished: true }];
  assert.equal(
    suggestRedirectTarget("/gaziantep-airport-rent-a-car", vehicles, posts),
    "/gaziantep-havalimani-arac-kiralama"
  );
  assert.equal(
    suggestRedirectTarget("/fiat-egea-kiralik", vehicles, posts),
    "/arac/fiat-egea-sedan-otomatik"
  );
  assert.equal(
    suggestRedirectTarget("/halfeti-gezi-yazisi", vehicles, posts),
    "/blog/halfeti-gezi-rotasi"
  );
});

test("findPostBySlugOrAlias resolves exact slugs and drifted seed-vs-DB aliases safely", () => {
  const livePosts = [
    {
      slug: "sahinbey-ve-sehitkamil-gaziantep-arac-kiralama-teslimat-rehberi",
      title: "Şahinbey ve Şehitkamil",
      isPublished: true,
    },
    {
      slug: "gaziantep-havalimani-gzt-on-odemesiz-7-24-arac-kiralama-rehberi",
      title: "GZT Ön Ödemesiz",
      isPublished: true,
    },
    {
      slug: "gaziantep-arac-kiralama-fiyatlari-2027-gunluk-haftalik-aylik",
      title: "Fiyatlar 2027",
      isPublished: true,
    },
  ];

  // Exact
  const exact = findPostBySlugOrAlias(
    "gaziantep-arac-kiralama-fiyatlari-2027-gunluk-haftalik-aylik",
    livePosts
  );
  assert.equal(exact?.isExact, true);

  // Drifted aliases
  assert.equal(
    findPostBySlugOrAlias(
      "sahinbey-sehitkamil-gaziantep-merkez-arac-kiralama-teslimat-rehberi",
      livePosts
    )?.post.slug,
    "sahinbey-ve-sehitkamil-gaziantep-arac-kiralama-teslimat-rehberi"
  );
  assert.equal(
    findPostBySlugOrAlias(
      "gaziantep-havalimani-gzt-on-odemesiz-arac-kiralama-rehberi",
      livePosts
    )?.post.slug,
    "gaziantep-havalimani-gzt-on-odemesiz-7-24-arac-kiralama-rehberi"
  );
  assert.equal(
    findPostBySlugOrAlias(
      "gaziantep-arac-kiralama-fiyatlari-2027-gunluk-haftalik-aylik-rehber",
      livePosts
    )?.post.slug,
    "gaziantep-arac-kiralama-fiyatlari-2027-gunluk-haftalik-aylik"
  );

  // Nonexistent unrelated slug returns null
  assert.equal(
    findPostBySlugOrAlias("tamamen-alakasiz-sayfa-yok", livePosts),
    null
  );
});

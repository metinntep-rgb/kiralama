import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Car,
  Clock,
  FileText,
  Navigation,
  Phone,
  Plane,
} from "lucide-react";
import { getPublicStore } from "@/lib/db";
import {
  buildBlogPostingJsonLd,
  buildFaqJsonLd,
  getSiteUrl,
  serializeJsonLd,
  toAbsoluteUrl,
} from "@/lib/seo";
import { buildWhatsAppGeneralUrl, slugifyTr } from "@/lib/pricing";
import { parseInlineMarkdownLinks } from "@/lib/seo-engine/internal-linker";
import { findPostBySlugOrAlias } from "@/lib/seo-engine/redirects";
import { SafeImage } from "@/components/SafeImage";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { FloatingContactBar } from "@/components/FloatingContactBar";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";

export const dynamic = "force-dynamic";

interface BlogPostPageProps {
  params: Promise<{ slug: string }>;
}

type ContentBlock =
  | { type: "h2"; id: string; text: string }
  | { type: "h3"; text: string }
  | { type: "callout"; text: string }
  | { type: "list"; items: string[] }
  | { type: "p"; text: string };

function parseArticleBlocks(content: string): ContentBlock[] {
  const lines = content
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const blocks: ContentBlock[] = [];
  let listBuffer: string[] = [];

  function flushList() {
    if (listBuffer.length > 0) {
      blocks.push({ type: "list", items: listBuffer });
      listBuffer = [];
    }
  }

  for (const line of lines) {
    if (line.startsWith("- ") || line.startsWith("• ")) {
      listBuffer.push(line.slice(2).trim());
      continue;
    }
    flushList();

    if (line.startsWith("### ")) {
      blocks.push({ type: "h3", text: line.slice(4).trim() });
    } else if (line.startsWith("## ")) {
      const text = line.slice(3).trim();
      blocks.push({ type: "h2", id: slugifyTr(text) || `bolum-${blocks.length}`, text });
    } else if (line.startsWith("> ")) {
      blocks.push({ type: "callout", text: line.slice(2).trim() });
    } else {
      blocks.push({ type: "p", text: line });
    }
  }
  flushList();

  return blocks;
}

function estimateReadMinutes(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 180));
}

function renderRichInline(text: string) {
  const segments = parseInlineMarkdownLinks(text);
  return segments.map((seg, idx) => {
    if (seg.type === "text") return <span key={idx}>{seg.text}</span>;
    if (seg.href.startsWith("/")) {
      return (
        <Link
          key={idx}
          href={seg.href}
          className="font-bold text-[#C44200] underline decoration-orange-300 underline-offset-2 transition hover:text-[#FF5F00]"
        >
          {seg.label}
        </Link>
      );
    }
    return (
      <a
        key={idx}
        href={seg.href}
        target="_blank"
        rel="noopener noreferrer"
        className="font-bold text-[#C44200] underline decoration-orange-300 underline-offset-2 transition hover:text-[#FF5F00]"
      >
        {seg.label}
      </a>
    );
  });
}

export async function generateMetadata({
  params,
}: BlogPostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const store = await getPublicStore();
  const match = findPostBySlugOrAlias(slug, store.posts);
  const post = match?.post;
  if (!post) return { title: "Yazı Bulunamadı" };

  const siteUrl = getSiteUrl();
  return {
    title: post.seoTitle || post.title,
    description: post.seoDescription || post.excerpt,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      type: "article",
      title: post.seoTitle || post.title,
      description: post.seoDescription || post.excerpt,
      publishedTime: post.publishedAt,
      images: [
        {
          url: toAbsoluteUrl(siteUrl, post.coverImage),
          width: 1344,
          height: 756,
          alt: post.title,
        },
      ],
    },
  };
}

export default async function BlogDetailPage({ params }: BlogPostPageProps) {
  const { slug } = await params;
  const store = await getPublicStore();
  const match = findPostBySlugOrAlias(slug, store.posts);
  if (!match) notFound();
  if (!match.isExact) {
    permanentRedirect(`/blog/${match.post.slug}`);
  }
  const post = match.post;

  const topAnnouncement = store.announcements.find(
    (a) => a.isActive && a.placement === "top-bar"
  );
  const siteUrl = getSiteUrl();
  const jsonLd = buildBlogPostingJsonLd(post, store);
  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Ana Sayfa", item: `${siteUrl}/` },
      {
        "@type": "ListItem",
        position: 2,
        name: "Blog & Haberler",
        item: `${siteUrl}/blog`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: post.title,
        item: `${siteUrl}/blog/${post.slug}`,
      },
    ],
  };

  const blocks = parseArticleBlocks(post.content);
  const headings = blocks.filter(
    (b): b is Extract<ContentBlock, { type: "h2" }> => b.type === "h2"
  );
  const readMinutes = estimateReadMinutes(post.content);

  const relatedPosts = store.posts
    .filter((p) => p.isPublished && p.slug !== post.slug)
    .sort((a, b) => (b.publishedAt > a.publishedAt ? 1 : -1))
    .slice(0, 3);

  const faqJsonLd =
    post.faqs && post.faqs.length > 0 ? buildFaqJsonLd(post.faqs) : null;

  return (
    <div className="min-h-screen bg-[#F6F7F9]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd) }}
      />
      {faqJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(faqJsonLd) }}
        />
      )}
      <SiteHeader settings={store.settings} topAnnouncement={topAnnouncement} />

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <nav
          aria-label="Sayfa Yolu"
          className="flex flex-wrap items-center gap-2 text-xs font-bold text-zinc-500"
        >
          <Link href="/" className="hover:text-[#FF5F00]">
            Ana Sayfa
          </Link>
          <span>/</span>
          <Link href="/blog" className="hover:text-[#FF5F00]">
            Blog &amp; Haberler
          </Link>
          <span>/</span>
          <span className="truncate text-[#111317]">{post.category}</span>
        </nav>

        <Link
          href="/blog"
          className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-zinc-600 hover:text-[#FF5F00]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Tüm Yazılara Dön</span>
        </Link>

        <article className="mt-5 overflow-hidden rounded-3xl border border-zinc-200 bg-white p-6 shadow-xs sm:p-10">
          <div className="flex flex-wrap items-center gap-3 text-xs font-bold">
            <span className="rounded-full bg-orange-50 px-3 py-1 text-[#C44200]">
              {post.category}
            </span>
            <span className="text-zinc-600">{post.publishedAt}</span>
            <span className="inline-flex items-center gap-1 text-zinc-600">
              <Clock className="h-3.5 w-3.5 text-[#FF5F00]" />
              {readMinutes} dk okuma
            </span>
            <span className="text-zinc-600">· {post.author}</span>
          </div>

          <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-[#111317] sm:text-4xl sm:leading-tight">
            {post.title}
          </h1>

          <p className="mt-3 text-sm leading-relaxed font-medium text-zinc-600 sm:text-base">
            {post.excerpt}
          </p>

          <div className="relative mt-6 aspect-[16/9] w-full overflow-hidden rounded-2xl bg-zinc-100">
            <SafeImage
              src={post.coverImage}
              alt={post.coverAlt || post.title}
              fill
              priority
              fetchPriority="high"
              sizes="(max-width: 1024px) 100vw, 800px"
              className="object-cover"
            />
          </div>

          {headings.length >= 2 && (
            <div className="mt-7 rounded-2xl border border-zinc-200 bg-zinc-50 p-5">
              <p className="flex items-center gap-2 text-xs font-extrabold tracking-wider text-[#111317] uppercase">
                <BookOpen className="h-4 w-4 text-[#FF5F00]" />
                <span>Bu Rehberde Neler Var?</span>
              </p>
              <ul className="mt-3 grid grid-cols-1 gap-1.5 text-sm font-semibold text-zinc-700 sm:grid-cols-2">
                {headings.map((h) => (
                  <li key={h.id}>
                    <a
                      href={`#${h.id}`}
                      className="inline-flex items-center gap-1.5 hover:text-[#FF5F00]"
                    >
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#FF5F00]" />
                      <span>{h.text}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-8 space-y-5 text-[15px] leading-relaxed text-zinc-700 sm:text-base">
            {blocks.map((block, idx) => {
              if (block.type === "callout") {
                return (
                  <div
                    key={idx}
                    className="rounded-2xl border-l-4 border-[#FF5F00] bg-orange-50/70 p-4 text-sm leading-relaxed font-medium text-[#111317] sm:p-5"
                  >
                    {renderRichInline(block.text)}
                  </div>
                );
              }
              if (block.type === "h2") {
                return (
                  <h2
                    key={idx}
                    id={block.id}
                    className="scroll-mt-24 pt-3 text-xl font-extrabold tracking-tight text-[#111317] sm:text-2xl"
                  >
                    {block.text}
                  </h2>
                );
              }
              if (block.type === "h3") {
                return (
                  <h3
                    key={idx}
                    className="pt-2 text-lg font-extrabold text-[#111317]"
                  >
                    {block.text}
                  </h3>
                );
              }
              if (block.type === "list") {
                return (
                  <ul key={idx} className="space-y-2.5 pl-1">
                    {block.items.map((item, iIdx) => (
                      <li key={iIdx} className="flex items-start gap-2.5">
                        <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-[#FF5F00]" />
                        <span>{renderRichInline(item)}</span>
                      </li>
                    ))}
                  </ul>
                );
              }
              return <p key={idx}>{renderRichInline(block.text)}</p>;
            })}
          </div>

          {post.infographicImage && (
            <figure className="mt-9 overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-50 p-3 sm:p-4">
              <div className="mb-2.5 flex items-center justify-between px-1">
                <span className="text-xs font-extrabold tracking-wider text-[#C44200] uppercase">
                  Özet İnfografik
                </span>
                <span className="text-[11px] font-semibold text-zinc-500">
                  {store.settings.companyName}
                </span>
              </div>
              <div className="relative aspect-[1200/780] w-full overflow-hidden rounded-xl bg-white">
                <SafeImage
                  src={post.infographicImage}
                  alt={post.infographicAlt || `${post.title} — Özet İnfografik`}
                  fill
                  sizes="(max-width: 1024px) 100vw, 800px"
                  className="object-contain"
                />
              </div>
              {post.infographicAlt && (
                <figcaption className="mt-2 px-1 text-center text-xs font-medium text-zinc-500">
                  {post.infographicAlt}
                </figcaption>
              )}
            </figure>
          )}

          {post.faqs && post.faqs.length > 0 && (
            <section className="mt-9 border-t border-zinc-200 pt-7">
              <h2 className="text-xl font-extrabold tracking-tight text-[#111317] sm:text-2xl">
                Sıkça Sorulan Sorular
              </h2>
              <div className="mt-4 space-y-3">
                {post.faqs.map((faq, fIdx) => (
                  <details
                    key={fIdx}
                    open={fIdx === 0}
                    className="group rounded-2xl border border-zinc-200 bg-zinc-50 p-4 open:bg-white open:shadow-xs"
                  >
                    <summary className="cursor-pointer list-none text-sm font-extrabold text-[#111317] sm:text-[15px]">
                      {faq.question}
                    </summary>
                    <p className="mt-2.5 text-sm leading-relaxed text-zinc-600">
                      {faq.answer}
                    </p>
                  </details>
                ))}
              </div>
            </section>
          )}

          {/* Useful Internal Links */}
          <div className="mt-10 grid grid-cols-2 gap-3 border-t border-zinc-200 pt-7 sm:grid-cols-4">
            <Link
              href="/arac-filosu"
              className="flex items-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-3 text-xs font-extrabold text-[#111317] transition hover:border-[#FF5F00] hover:text-[#FF5F00]"
            >
              <Car className="h-4 w-4 shrink-0 text-[#FF5F00]" />
              <span>Araç Filosu</span>
            </Link>
            <Link
              href="/gaziantep-havalimani-arac-kiralama"
              className="flex items-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-3 text-xs font-extrabold text-[#111317] transition hover:border-[#FF5F00] hover:text-[#FF5F00]"
            >
              <Plane className="h-4 w-4 shrink-0 text-[#FF5F00]" />
              <span>GZT Havalimanı</span>
            </Link>
            <Link
              href="/transfer"
              className="flex items-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-3 text-xs font-extrabold text-[#111317] transition hover:border-[#FF5F00] hover:text-[#FF5F00]"
            >
              <Navigation className="h-4 w-4 shrink-0 text-[#FF5F00]" />
              <span>Transfer &amp; Drop</span>
            </Link>
            <Link
              href="/kiralama-kosullari"
              className="flex items-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-3 text-xs font-extrabold text-[#111317] transition hover:border-[#FF5F00] hover:text-[#FF5F00]"
            >
              <FileText className="h-4 w-4 shrink-0 text-[#FF5F00]" />
              <span>Kiralama Şartları</span>
            </Link>
          </div>
        </article>

        {/* Calculator Mini-Banner */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-orange-200 bg-orange-50/80 p-5">
          <div>
            <p className="text-xs font-extrabold tracking-wider text-[#C44200] uppercase">
              Ücretsiz Planlama Aracı
            </p>
            <p className="mt-1 text-sm font-extrabold text-[#111317]">
              Gaziantep &amp; Çevre İller Rota + Yakıt &amp; Kiralama Maliyet
              Hesaplayıcı
            </p>
            <p className="mt-0.5 text-xs text-zinc-600">
              Halfeti, Şanlıurfa, Adana veya kendi rotanız için toplam bütçeyi
              hemen hesaplayın.
            </p>
          </div>
          <Link
            href="/rota-ve-maliyet-hesaplayici"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF5F00] px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-[#e55500]"
          >
            <span>Maliyeti Hesapla</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Conversion CTA Box */}
        <div className="mt-8 rounded-3xl bg-[#111317] p-7 text-white sm:p-8">
          <h2 className="text-xl font-extrabold">
            Gaziantep&apos;te Hemen Araç Kiralamak İster misiniz?
          </h2>
          <p className="mt-2 text-sm text-zinc-300">
            Online ön ödeme olmadan filomuzdan dilediğiniz aracı seçin, WhatsApp
            veya telefon hattımızdan saniyeler içinde müsaitlik teyidi alın.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href="/arac-filosu"
              className="inline-flex items-center gap-2 rounded-xl bg-[#C44200] px-5 py-3 text-xs font-extrabold text-white transition hover:bg-[#A63600]"
            >
              <span>Araç Filosunu İncele</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <a
              href={buildWhatsAppGeneralUrl(store.settings.whatsappNumber)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-[#15803D] px-5 py-3 text-xs font-extrabold text-white transition hover:bg-[#166534]"
            >
              <WhatsAppIcon className="h-4 w-4" />
              <span>WhatsApp ile İletişim</span>
            </a>
            <a
              href={`tel:+${store.settings.phoneRaw}`}
              className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 px-5 py-3 text-xs font-extrabold text-white transition hover:border-zinc-500"
            >
              <Phone className="h-4 w-4 text-[#FF5F00]" />
              <span>{store.settings.phoneDisplay}</span>
            </a>
          </div>
        </div>

        {/* Related Guides */}
        {relatedPosts.length > 0 && (
          <section className="mt-10">
            <h2 className="text-xl font-extrabold text-[#111317]">
              Diğer Faydalı Rehberler &amp; Haberler
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-3">
              {relatedPosts.map((rel) => (
                <article
                  key={rel.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xs transition hover:shadow-md"
                >
                  <Link
                    href={`/blog/${rel.slug}`}
                    className="relative aspect-[16/9] w-full bg-zinc-100"
                  >
                    <SafeImage
                      src={rel.coverImage}
                      alt={rel.title}
                      fill
                      sizes="(max-width: 640px) 100vw, 33vw"
                      className="object-cover transition duration-300 group-hover:scale-105"
                    />
                  </Link>
                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <span className="text-[11px] font-extrabold text-[#C44200] uppercase">
                        {rel.category}
                      </span>
                      <h3 className="mt-1.5 text-sm font-extrabold leading-snug text-[#111317] group-hover:text-[#FF5F00]">
                        <Link href={`/blog/${rel.slug}`}>{rel.title}</Link>
                      </h3>
                    </div>
                    <Link
                      href={`/blog/${rel.slug}`}
                      className="mt-3 inline-flex items-center gap-1 text-xs font-extrabold text-zinc-700 hover:text-[#FF5F00]"
                    >
                      <span>Oku</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}
      </main>

      <SiteFooter settings={store.settings} locations={store.locations} />
      <FloatingContactBar settings={store.settings} />
    </div>
  );
}

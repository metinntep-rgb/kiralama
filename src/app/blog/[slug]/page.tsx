import type { Metadata } from "next";
import Link from "next/link";
import { SafeImage } from "@/components/SafeImage";
import { notFound } from "next/navigation";
import { ArrowLeft, MessageCircle } from "lucide-react";
import { getPublicStore } from "@/lib/db";
import { buildBlogPostingJsonLd, serializeJsonLd } from "@/lib/seo";
import { buildWhatsAppGeneralUrl } from "@/lib/pricing";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { FloatingContactBar } from "@/components/FloatingContactBar";

export const revalidate = 300;

interface BlogPostPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: BlogPostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const store = await getPublicStore();
  const post = store.posts.find((p) => p.slug === slug && p.isPublished);
  if (!post) return { title: "Yazı Bulunamadı" };

  return {
    title: post.seoTitle || post.title,
    description: post.seoDescription || post.excerpt,
    alternates: { canonical: `/blog/${post.slug}` },
  };
}

export default async function BlogDetailPage({ params }: BlogPostPageProps) {
  const { slug } = await params;
  const store = await getPublicStore();
  const post = store.posts.find((p) => p.slug === slug && p.isPublished);
  if (!post) notFound();

  const topAnnouncement = store.announcements.find(
    (a) => a.isActive && a.placement === "top-bar"
  );
  const jsonLd = buildBlogPostingJsonLd(post, store);
  const paragraphs = post.content.split(/\n+/).filter(Boolean);

  return (
    <div className="min-h-screen bg-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <SiteHeader settings={store.settings} topAnnouncement={topAnnouncement} />

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <Link
          href="/blog"
          className="inline-flex items-center gap-2 text-sm font-bold text-zinc-600 hover:text-[#FF5F00]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Tüm Yazılara Dön</span>
        </Link>

        <article className="mt-6">
          <div className="flex items-center gap-3 text-xs font-bold">
            <span className="rounded-full bg-orange-50 px-3 py-1 text-[#FF5F00]">
              {post.category}
            </span>
            <span className="text-zinc-500">{post.publishedAt}</span>
            <span className="text-zinc-400">· {post.author}</span>
          </div>

          <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-[#111317] sm:text-4xl">
            {post.title}
          </h1>

          <div className="relative mt-6 aspect-[16/9] w-full overflow-hidden rounded-3xl bg-zinc-100">
            <SafeImage
              src={post.coverImage}
              alt={post.title}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 800px"
              className="object-cover"
            />
          </div>

          <div className="mt-8 space-y-5 text-base leading-relaxed text-zinc-700">
            {paragraphs.map((p, idx) => (
              <p key={idx}>{p}</p>
            ))}
          </div>
        </article>

        <div className="mt-12 rounded-3xl bg-[#111317] p-7 text-white sm:p-8">
          <h2 className="text-xl font-extrabold">
            Gaziantep&apos;te Hemen Araç Kiralamak İster misiniz?
          </h2>
          <p className="mt-2 text-sm text-zinc-300">
            Filomuzdan dilediğiniz aracı seçip WhatsApp üzerinden saniyeler içinde
            müsaitlik teyidi alabilirsiniz.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href="/arac-filosu"
              className="rounded-xl bg-[#FF5F00] px-5 py-3 text-xs font-extrabold text-white"
            >
              Araç Filosunu İncele
            </Link>
            <a
              href={buildWhatsAppGeneralUrl(store.settings.whatsappNumber)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-[#16A34A] px-5 py-3 text-xs font-extrabold text-white"
            >
              <MessageCircle className="h-4 w-4" />
              <span>WhatsApp ile İletişim</span>
            </a>
          </div>
        </div>
      </main>

      <SiteFooter settings={store.settings} locations={store.locations} />
      <FloatingContactBar settings={store.settings} />
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Clock } from "lucide-react";
import { getPublicStore } from "@/lib/db";
import { SafeImage } from "@/components/SafeImage";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { FloatingContactBar } from "@/components/FloatingContactBar";

export const dynamic = "force-dynamic";

function estimateReadMinutes(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 180));
}

export async function generateMetadata(): Promise<Metadata> {
  const store = await getPublicStore();
  const page = store.pages.blog;
  return {
    title: page.seoTitle || page.title,
    description: page.seoDescription || page.subtitle,
    alternates: { canonical: "/blog" },
  };
}

export default async function BlogIndexPage() {
  const store = await getPublicStore();
  const page = store.pages.blog;
  const topAnnouncement = store.announcements.find(
    (a) => a.isActive && a.placement === "top-bar"
  );
  const posts = store.posts
    .filter((p) => p.isPublished)
    .sort((a, b) => (b.publishedAt > a.publishedAt ? 1 : -1));

  const featuredPost = posts[0];
  const restPosts = posts.slice(1);

  return (
    <div className="min-h-screen bg-[#F6F7F9]">
      <SiteHeader settings={store.settings} topAnnouncement={topAnnouncement} />

      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <p className="text-xs font-extrabold tracking-wider text-[#C44200] uppercase">
            {page.eyebrow}
          </p>
          <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight text-[#111317] sm:text-4xl">
            {page.title}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-zinc-600 sm:text-base">
            {page.subtitle}
          </p>
        </div>

        {/* Featured Latest Guide */}
        {featuredPost && (
          <article className="group mt-8 grid grid-cols-1 overflow-hidden rounded-3xl border border-zinc-200 bg-white shadow-sm transition hover:shadow-md lg:grid-cols-12">
            <Link
              href={`/blog/${featuredPost.slug}`}
              className="relative aspect-[16/9] w-full bg-zinc-100 lg:col-span-7 lg:aspect-auto lg:min-h-[340px]"
            >
              <SafeImage
                src={featuredPost.coverImage}
                alt={featuredPost.title}
                fill
                priority
                fetchPriority="high"
                sizes="(max-width: 1024px) 100vw, 58vw"
                className="object-cover transition duration-500 group-hover:scale-105"
              />
              <span className="absolute left-4 top-4 rounded-full bg-[#C44200] px-3 py-1 text-xs font-extrabold text-white shadow-xs">
                Öne Çıkan Rehber
              </span>
            </Link>
            <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-5">
              <div>
                <div className="flex flex-wrap items-center gap-2.5 text-xs font-bold">
                  <span className="rounded-full bg-orange-50 px-3 py-1 text-[#C44200]">
                    {featuredPost.category}
                  </span>
                  <span className="text-zinc-600">{featuredPost.publishedAt}</span>
                  <span className="inline-flex items-center gap-1 text-zinc-600">
                    <Clock className="h-3.5 w-3.5" />
                    {estimateReadMinutes(featuredPost.content)} dk okuma
                  </span>
                </div>
                <h2 className="mt-3 text-xl font-extrabold leading-snug text-[#111317] group-hover:text-[#FF5F00] sm:text-2xl">
                  <Link href={`/blog/${featuredPost.slug}`}>
                    {featuredPost.title}
                  </Link>
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-zinc-600">
                  {featuredPost.excerpt}
                </p>
              </div>
              <Link
                href={`/blog/${featuredPost.slug}`}
                className="mt-6 inline-flex w-fit items-center gap-2 rounded-xl bg-[#111317] px-5 py-3 text-xs font-extrabold text-white transition hover:bg-[#C44200]"
              >
                <span>Rehberi İncele</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </article>
        )}

        {/* All Guides & News Grid */}
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {restPosts.map((post) => (
            <article
              key={post.id}
              className="group flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm transition hover:shadow-md"
            >
              <Link
                href={`/blog/${post.slug}`}
                className="relative aspect-[16/9] w-full bg-zinc-100"
              >
                <SafeImage
                  src={post.coverImage}
                  alt={post.title}
                  fill
                  sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  className="object-cover transition duration-300 group-hover:scale-105"
                />
              </Link>
              <div className="flex flex-1 flex-col justify-between p-6">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                    <span className="text-[#C44200] uppercase">
                      {post.category}
                    </span>
                    <span className="inline-flex items-center gap-1 text-zinc-600">
                      <Clock className="h-3 w-3" />
                      {estimateReadMinutes(post.content)} dk · {post.publishedAt}
                    </span>
                  </div>
                  <h2 className="mt-2 text-lg font-extrabold leading-snug text-[#111317] group-hover:text-[#FF5F00]">
                    <Link href={`/blog/${post.slug}`}>{post.title}</Link>
                  </h2>
                  <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-zinc-600">
                    {post.excerpt}
                  </p>
                </div>
                <Link
                  href={`/blog/${post.slug}`}
                  className="mt-5 inline-flex items-center gap-1.5 text-xs font-extrabold text-[#111317] hover:text-[#FF5F00]"
                >
                  <span>Yazıyı Oku</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </main>

      <SiteFooter settings={store.settings} locations={store.locations} />
      <FloatingContactBar settings={store.settings} />
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { getStore } from "@/lib/db";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { FloatingContactBar } from "@/components/FloatingContactBar";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Blog, Haberler ve Gaziantep Seyahat Rehberi",
  description:
    "Gaziantep araç kiralama ipuçları, Gaziantep Havalimanı ulaşım rehberi, güncel filo haberleri ve şehir gezi önerileri.",
  alternates: { canonical: "/blog" },
};

export default async function BlogIndexPage() {
  const store = await getStore();
  const topAnnouncement = store.announcements.find(
    (a) => a.isActive && a.placement === "top-bar"
  );
  const posts = store.posts
    .filter((p) => p.isPublished)
    .sort((a, b) => (b.publishedAt > a.publishedAt ? 1 : -1));

  return (
    <div className="min-h-screen bg-[#F6F7F9]">
      <SiteHeader settings={store.settings} topAnnouncement={topAnnouncement} />

      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-extrabold tracking-wider text-[#FF5F00] uppercase">
            Yayınlar &amp; Haberler
          </p>
          <h1 className="mt-1.5 text-3xl font-extrabold text-[#111317] sm:text-4xl">
            Gaziantep Araç Kiralama Blog ve Haberler
          </h1>
          <p className="mt-2 text-sm text-zinc-600 sm:text-base">
            Filomuza katılan yeni modeller, Gaziantep gezi rotaları ve havalimanı
            teslimat rehberleri.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
          {posts.map((post) => (
            <article
              key={post.id}
              className="group flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm transition hover:shadow-md"
            >
              <Link
                href={`/blog/${post.slug}`}
                className="relative aspect-[16/9] w-full bg-zinc-100"
              >
                <Image
                  src={post.coverImage}
                  alt={post.title}
                  fill
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="object-cover transition duration-300 group-hover:scale-105"
                />
              </Link>
              <div className="flex flex-1 flex-col justify-between p-6">
                <div>
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-[#FF5F00] uppercase">{post.category}</span>
                    <span className="text-zinc-400">{post.publishedAt}</span>
                  </div>
                  <h2 className="mt-2 text-lg font-extrabold text-[#111317] group-hover:text-[#FF5F00]">
                    <Link href={`/blog/${post.slug}`}>{post.title}</Link>
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-600">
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

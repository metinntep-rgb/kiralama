"use client";

import { Plus, Save } from "lucide-react";
import type { BlogPost } from "@/lib/types";
import { slugifyTr } from "@/lib/pricing";
import { ImageUploadField } from "@/components/admin/ImageUploadField";

interface PostsTabProps {
  posts: BlogPost[];
  saving: boolean;
  onChange: (next: BlogPost[]) => void;
  onSave: () => void;
}

export function PostsTab({ posts, saving, onChange, onSave }: PostsTabProps) {
  function addPost() {
    const post: BlogPost = {
      id: `post-${Date.now()}`,
      slug: `yeni-yazi-${Date.now()}`,
      title: "Yeni Haber / Blog Başlığı",
      excerpt: "Yazının kısa özeti (Google arama sonuçlarında görünür).",
      content: "Yazının ana gövdesi...",
      category: "Haberler",
      coverImage: "/images/blog-kurumsal.jpg",
      seoTitle: "",
      seoDescription: "",
      publishedAt: new Date().toISOString().slice(0, 10),
      isPublished: true,
      author: "Öztürk Rent A Car",
    };
    onChange([post, ...posts]);
  }

  function patchPost(id: string, partial: Partial<BlogPost>) {
    onChange(posts.map((p) => (p.id === id ? { ...p, ...partial } : p)));
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white p-5">
        <div>
          <h2 className="text-lg font-extrabold text-[#111317]">
            Blog, Haberler &amp; Yayınlar
          </h2>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={addPost}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-xs font-extrabold"
          >
            <Plus className="h-4 w-4 text-[#FF5F00]" />
            <span>Yeni Haber / Yazı</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={onSave}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF5F00] px-5 py-2.5 text-xs font-extrabold text-white"
          >
            <Save className="h-4 w-4" />
            <span>Kaydet</span>
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {posts.map((post) => (
          <div
            key={post.id}
            className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs"
          >
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <div className="md:col-span-2">
                <label className="text-xs font-bold text-zinc-600">
                  Yazı Başlığı
                </label>
                <input
                  type="text"
                  value={post.title}
                  onChange={(e) => {
                    const nextTitle = e.target.value;
                    const shouldAutoSlug =
                      !post.slug || post.slug.startsWith("yeni-yazi-");
                    patchPost(post.id, {
                      title: nextTitle,
                      ...(shouldAutoSlug
                        ? { slug: slugifyTr(nextTitle) || post.slug }
                        : {}),
                    });
                  }}
                  className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm font-bold"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-bold text-zinc-600">
                    Kategori
                  </label>
                  <select
                    value={post.category}
                    onChange={(e) =>
                      patchPost(post.id, {
                        category: e.target.value as BlogPost["category"],
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-zinc-200 px-2.5 py-2 text-xs"
                  >
                    <option value="Haberler">Haberler</option>
                    <option value="Gaziantep Rehberi">Gaziantep Rehberi</option>
                    <option value="Araç Kiralama İpuçları">
                      Araç Kiralama İpuçları
                    </option>
                    <option value="Duyuru">Duyuru</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-zinc-600">Tarih</label>
                  <input
                    type="date"
                    value={post.publishedAt}
                    onChange={(e) =>
                      patchPost(post.id, { publishedAt: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-zinc-200 px-2 py-2 text-xs"
                  />
                </div>
              </div>
            </div>

            <input
              type="text"
              value={post.excerpt}
              onChange={(e) => patchPost(post.id, { excerpt: e.target.value })}
              placeholder="Kısa özet"
              className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs"
            />

            <textarea
              rows={5}
              value={post.content}
              onChange={(e) => patchPost(post.id, { content: e.target.value })}
              className="w-full rounded-xl border border-zinc-200 p-3 text-xs leading-relaxed"
            />

            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <div>
                <label className="text-xs font-bold text-zinc-600">
                  URL Slug
                </label>
                <input
                  type="text"
                  value={post.slug}
                  onChange={(e) =>
                    patchPost(post.id, {
                      slug: slugifyTr(e.target.value),
                    })
                  }
                  placeholder="ornek-yazi-url"
                  className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs font-mono"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-zinc-600">
                  SEO Başlığı (Google Title)
                </label>
                <input
                  type="text"
                  value={post.seoTitle}
                  onChange={(e) =>
                    patchPost(post.id, { seoTitle: e.target.value })
                  }
                  placeholder="Boş bırakılırsa yazı başlığı kullanılır"
                  className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-zinc-600">
                  SEO Açıklaması (Meta Description)
                </label>
                <input
                  type="text"
                  value={post.seoDescription}
                  onChange={(e) =>
                    patchPost(post.id, { seoDescription: e.target.value })
                  }
                  placeholder="Boş bırakılırsa kısa özet kullanılır"
                  className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs"
                />
              </div>
            </div>

            <ImageUploadField
              label="Kapak Fotoğrafı"
              value={post.coverImage}
              preset="banner"
              onChange={(url) => patchPost(post.id, { coverImage: url })}
            />

            <div className="flex items-center justify-between border-t border-zinc-100 pt-3">
              <label className="inline-flex items-center gap-2 text-xs font-bold">
                <input
                  type="checkbox"
                  checked={post.isPublished}
                  onChange={(e) =>
                    patchPost(post.id, { isPublished: e.target.checked })
                  }
                  className="accent-[#FF5F00]"
                />
                <span>Yayında</span>
              </label>
              <button
                type="button"
                onClick={() => onChange(posts.filter((p) => p.id !== post.id))}
                className="text-xs font-bold text-red-600"
              >
                Sil
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

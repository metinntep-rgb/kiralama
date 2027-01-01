import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isAdminAuthenticated } from "@/lib/auth";
import { getStoreFresh, saveCollection } from "@/lib/db";
import { getSiteUrl } from "@/lib/seo";
import { boostExistingArticle } from "@/lib/seo-engine/generator";
import { pingIndexNow } from "@/lib/seo-engine/dispatchers";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request: Request) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 401 });
  }

  try {
    const body = (await request.json()) as { postId?: string };
    if (!body.postId) {
      return NextResponse.json({ error: "postId gerekli." }, { status: 400 });
    }

    const store = await getStoreFresh();
    const target = store.posts.find((p) => p.id === body.postId);
    if (!target) {
      return NextResponse.json({ error: "Makale bulunamadı." }, { status: 404 });
    }

    const { post: upgraded, scoreReport } = await boostExistingArticle(
      store,
      target
    );
    const nextPosts = store.posts.map((p) =>
      p.id === upgraded.id ? upgraded : p
    );

    await saveCollection("posts", nextPosts);

    revalidatePath("/blog");
    revalidatePath(`/blog/${upgraded.slug}`);
    revalidatePath("/sitemap.xml");
    revalidatePath("/llms.txt");

    let indexNowDetail: string | undefined;
    if (
      upgraded.isPublished &&
      store.seoAutopilot.config.enableIndexNow &&
      store.seoAutopilot.config.indexNowKey?.trim()
    ) {
      const siteUrl = getSiteUrl();
      const idx = await pingIndexNow({
        siteUrl,
        key: store.seoAutopilot.config.indexNowKey,
        urls: [`${siteUrl}/blog/${upgraded.slug}`],
      });
      indexNowDetail = idx.ok ? "IndexNow bildirildi." : undefined;
    }

    return NextResponse.json({
      ok: true,
      post: upgraded,
      scoreReport,
      posts: nextPosts,
      indexNowDetail,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Makale iyileştirilirken hata oluştu.",
      },
      { status: 500 }
    );
  }
}

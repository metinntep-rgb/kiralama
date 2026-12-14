import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isAdminAuthenticated } from "@/lib/auth";
import {
  getStore,
  isPostgresActive,
  isVercelWithoutDatabase,
  saveCollection,
} from "@/lib/db";
import type { CollectionKey, SiteStore } from "@/lib/types";

const ALLOWED_KEYS = new Set<CollectionKey>([
  "vehicles",
  "locations",
  "transfers",
  "campaigns",
  "posts",
  "announcements",
  "welcomePopup",
  "reviews",
  "faqs",
  "pages",
  "legalPages",
  "analytics",
  "settings",
]);

export async function GET() {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 401 });
  }
  const store = await getStore();
  return NextResponse.json({
    store,
    meta: {
      storageMode: isPostgresActive() ? "postgres" : "local-json",
      vercelWithoutDb: isVercelWithoutDatabase(),
      blobActive: Boolean(process.env.BLOB_READ_WRITE_TOKEN?.trim()),
      envGeminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      envGooglePlacesConfigured: Boolean(
        process.env.GOOGLE_PLACES_API_KEY?.trim() &&
          process.env.GOOGLE_PLACE_ID?.trim()
      ),
    },
  });
}

export async function PUT(request: Request) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      collection?: CollectionKey;
      payload?: SiteStore[CollectionKey];
    };

    if (!body.collection || !ALLOWED_KEYS.has(body.collection) || !body.payload) {
      return NextResponse.json(
        { error: "Geçersiz koleksiyon veya veri." },
        { status: 400 }
      );
    }

    if (isVercelWithoutDatabase()) {
      await saveCollection(body.collection, body.payload);
      return NextResponse.json({
        ok: true,
        vercelWithoutDb: true,
      });
    }

    await saveCollection(body.collection, body.payload);

    revalidatePath("/", "layout");
    revalidatePath("/arac-filosu");
    revalidatePath("/transfer");
    revalidatePath("/kampanyalar");
    revalidatePath("/blog");
    revalidatePath("/gaziantep-havalimani-arac-kiralama");
    revalidatePath("/hakkimizda");
    revalidatePath("/iletisim");
    revalidatePath("/kvkk-aydinlatma-metni");
    revalidatePath("/gizlilik-politikasi");
    revalidatePath("/cerez-politikasi");
    revalidatePath("/kiralama-kosullari");
    revalidatePath("/iptal-ve-iade-kosullari");
    revalidatePath("/sigorta-ve-kasko-kosullari");
    revalidatePath("/on-bilgilendirme-ve-sozlesme");
    revalidatePath("/sitemap.xml");
    revalidatePath("/llms.txt");

    return NextResponse.json({ ok: true, vercelWithoutDb: false });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Veri kaydedilirken hata oluştu.",
      },
      { status: 500 }
    );
  }
}

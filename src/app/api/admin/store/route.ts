import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isAdminAuthenticated } from "@/lib/auth";
import {
  getStoreFresh,
  isPostgresActive,
  isVercelWithoutDatabase,
  saveCollection,
} from "@/lib/db";
import type { CollectionKey, SiteStore } from "@/lib/types";

export const dynamic = "force-dynamic";

const ARRAY_COLLECTIONS = new Set<CollectionKey>([
  "vehicles",
  "locations",
  "transfers",
  "campaigns",
  "posts",
  "announcements",
  "reviews",
  "faqs",
]);

const OBJECT_COLLECTIONS = new Set<CollectionKey>([
  "welcomePopup",
  "pages",
  "legalPages",
  "analytics",
  "seoAutopilot",
  "settings",
]);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isValidCollectionPayload(
  collection: CollectionKey,
  payload: unknown
): boolean {
  if (ARRAY_COLLECTIONS.has(collection)) {
    return Array.isArray(payload) && payload.every((item) => isPlainObject(item));
  }
  if (OBJECT_COLLECTIONS.has(collection)) {
    if (!isPlainObject(payload)) return false;
    if (collection === "settings") {
      return (
        typeof payload.companyName === "string" &&
        typeof payload.phoneRaw === "string" &&
        typeof payload.whatsappNumber === "string"
      );
    }
    if (collection === "analytics") {
      return (
        typeof payload.totalPageViews === "number" &&
        typeof payload.totalCtaClicks === "number" &&
        Array.isArray(payload.sessions)
      );
    }
    return true;
  }
  return false;
}

export async function GET() {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 401 });
  }
  const store = await getStoreFresh();
  return NextResponse.json(
    {
      store,
      meta: {
        storageMode: isPostgresActive() ? "postgres" : "local-json",
        vercelWithoutDb: isVercelWithoutDatabase(),
        blobActive: Boolean(process.env.BLOB_READ_WRITE_TOKEN?.trim()),
        envGeminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
        envSerperConfigured: Boolean(process.env.SERPER_API_KEY?.trim()),
        envGooglePlacesConfigured: Boolean(
          process.env.GOOGLE_PLACES_API_KEY?.trim() &&
            process.env.GOOGLE_PLACE_ID?.trim()
        ),
      },
    },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    }
  );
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

    const collection = body.collection;
    if (
      !collection ||
      (!ARRAY_COLLECTIONS.has(collection) && !OBJECT_COLLECTIONS.has(collection)) ||
      !isValidCollectionPayload(collection, body.payload)
    ) {
      return NextResponse.json(
        { error: "Geçersiz koleksiyon veya bozuk veri biçimi." },
        { status: 400 }
      );
    }

    const payload = body.payload as SiteStore[CollectionKey];

    if (isVercelWithoutDatabase()) {
      await saveCollection(collection, payload);
      return NextResponse.json({
        ok: true,
        vercelWithoutDb: true,
      });
    }

    await saveCollection(collection, payload);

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

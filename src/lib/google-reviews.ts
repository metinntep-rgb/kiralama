import { revalidatePath } from "next/cache";
import { getStore, saveCollection } from "@/lib/db";
import type { Review } from "@/lib/types";

interface GoogleNewApiReview {
  name?: string;
  rating?: number;
  relativePublishTimeDescription?: string;
  publishTime?: string;
  text?: { text?: string };
  originalText?: { text?: string };
  authorAttribution?: { displayName?: string };
}

interface GoogleNewPlaceResponse {
  rating?: number;
  userRatingCount?: number;
  reviews?: GoogleNewApiReview[];
  error?: { message?: string };
}

export async function syncGoogleReviewsFromApi() {
  const store = await getStore();
  const apiKey =
    store.settings.googlePlacesApiKey?.trim() ||
    process.env.GOOGLE_PLACES_API_KEY?.trim();
  const placeId =
    store.settings.googlePlaceId?.trim() || process.env.GOOGLE_PLACE_ID?.trim();

  if (!apiKey || !placeId) {
    throw new Error(
      "Google Places API Key ve Place ID tanımlı değil. Panel > Ayarlar bölümünden girerek otomatik çekimi başlatabilir veya yorumları manuel ekleyebilirsiniz."
    );
  }

  const endpoint = `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}?languageCode=tr`;
  const res = await fetch(endpoint, {
    headers: {
      "X-Goog-Api-Key": apiKey,
      "X-Goog-FieldMask": "rating,userRatingCount,reviews",
    },
    cache: "no-store",
  });

  const data = (await res.json()) as GoogleNewPlaceResponse;
  if (!res.ok || data.error) {
    throw new Error(
      data.error?.message || `Google Places API hatası (HTTP ${res.status}).`
    );
  }

  const syncedReviews: Review[] = (data.reviews ?? [])
    .filter((r) => Boolean(r.text?.text || r.originalText?.text))
    .map((r, index) => ({
      id: `gmaps-${r.name || index}`,
      authorName: r.authorAttribution?.displayName || "Google Kullanıcısı",
      rating: r.rating ?? 5,
      comment: r.text?.text || r.originalText?.text || "",
      relativeTime: r.relativePublishTimeDescription || "Güncel",
      publishedAt: (r.publishTime || new Date().toISOString()).slice(0, 10),
      locationTag: "Google Haritalar",
      source: "google_sync",
      isFeatured: true,
    }));

  const manualReviews = store.reviews.filter((r) => r.source !== "google_sync");
  const mergedReviews = [...syncedReviews, ...manualReviews];

  await saveCollection("reviews", mergedReviews);
  await saveCollection("settings", {
    ...store.settings,
    googleRating: data.rating ?? store.settings.googleRating,
    googleReviewCount: data.userRatingCount ?? store.settings.googleReviewCount,
    lastReviewsSyncAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  revalidatePath("/", "layout");
  return {
    syncedCount: syncedReviews.length,
    totalCount: mergedReviews.length,
    rating: data.rating ?? store.settings.googleRating,
  };
}

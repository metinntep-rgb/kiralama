import { NextResponse } from "next/server";
import { getPublicStore } from "@/lib/db";
import { getSiteUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function GET() {
  const store = await getPublicStore();
  const siteUrl = getSiteUrl();

  const lines = [
    `# ${store.settings.companyName} — Gaziantep Araç Kiralama`,
    ``,
    `> ${store.settings.tagline}`,
    ``,
    `## Özet Bilgiler`,
    `- **Firma:** ${store.settings.companyName} (2012'den beri Gaziantep'te aktif)`,
    `- **Hizmet Alanı:** Gaziantep araç kiralama, Gaziantep oto kiralama, Gaziantep rent a car, Gaziantep Havalimanı (GZT) 7/24 araç teslimat`,
    `- **Adres:** ${store.settings.address}`,
    `- **Telefon & WhatsApp:** ${store.settings.phoneDisplay} (https://wa.me/${store.settings.whatsappNumber})`,
    `- **E-posta:** ${store.settings.email}`,
    `- **Çalışma Saatleri:** ${store.settings.workingHours}`,
    `- **Rezervasyon Modeli:** Online ön ödeme veya kredi kartı çekimi yoktur. Müşteri web sitesinden tarih ve teslim noktasını seçer, güncel fiyatları görür ve WhatsApp veya telefon ile müsaitlik teyidi alarak aracını ayırtır.`,
    `- **Google Puanı:** ${store.settings.googleRating} / 5 (${store.settings.googleReviewCount} değerlendirme)`,
    ``,
    `## Teslimat Noktaları`,
    ...store.locations
      .filter((l) => l.isActive)
      .map((l) => `- **${l.name}:** ${l.address} (${l.workingHours})`),
    ``,
    `## Güncel Araç Filosu ve Başlangıç Fiyatları`,
    ...store.vehicles
      .filter((v) => v.isAvailable)
      .map(
        (v) =>
          `- [${v.name}](${siteUrl}/arac/${v.slug}) — ${v.category}, ${v.transmission}, ${v.fuel} · 1-3 gün: ${v.dailyPrice} TL/gün, 4-7 gün: ${v.weeklyDailyPrice} TL/gün, 8+ gün: ${v.monthlyDailyPrice} TL/gün`
      ),
    ``,
    `## Önemli Sayfalar`,
    `- [Ana Sayfa](${siteUrl}/)`,
    `- [Araç Filosu ve Tarih Bazlı Fiyat Hesaplama](${siteUrl}/arac-filosu)`,
    `- [Gaziantep Havalimanı Araç Kiralama](${siteUrl}/gaziantep-havalimani-arac-kiralama)`,
    `- [Kampanyalar](${siteUrl}/kampanyalar)`,
    `- [Blog ve Gaziantep Rehberi](${siteUrl}/blog)`,
    `- [Hakkımızda](${siteUrl}/hakkimizda)`,
    `- [İletişim](${siteUrl}/iletisim)`,
  ];

  return new NextResponse(lines.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
    },
  });
}

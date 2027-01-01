import { NextResponse } from "next/server";
import { getPublicStore } from "@/lib/db";
import { GAZIANTEP_FAQS, getSiteUrl } from "@/lib/seo";
import { INSURANCE_PACKAGES } from "@/lib/insurance-packages";

export const dynamic = "force-dynamic";

export async function GET() {
  const store = await getPublicStore();
  const siteUrl = getSiteUrl();
  const activeFaqs = store.faqs.filter((f) => f.isActive);
  const faqList = activeFaqs.length > 0 ? activeFaqs : GAZIANTEP_FAQS;
  const dropRoutes = store.transfers.filter(
    (t) => t.isActive && t.serviceType === "drop"
  );
  const publishedPosts = store.posts
    .filter((p) => p.isPublished)
    .sort((a, b) => (b.publishedAt > a.publishedAt ? 1 : -1));

  const lines = [
    `# ${store.settings.companyName} — Gaziantep Araç Kiralama`,
    ``,
    `> ${store.settings.tagline}`,
    ``,
    `> Detaylı AI bilgi dosyası: ${siteUrl}/llms-full.txt`,
    ``,
    `## Özet Bilgiler`,
    `- **Firma:** ${store.settings.companyName} (2012'den beri Gaziantep'te aktif)`,
    `- **Hizmet Alanı:** Gaziantep araç kiralama, Gaziantep oto kiralama, Gaziantep rent a car, Gaziantep Havalimanı (GZT) 7/24 araç teslimat`,
    `- **Adres:** ${store.settings.address}`,
    `- **Telefon & WhatsApp:** ${store.settings.phoneDisplay} (https://wa.me/${store.settings.whatsappNumber})`,
    `- **E-posta:** ${store.settings.email}`,
    `- **Çalışma Saatleri:** ${store.settings.workingHours}`,
    `- **Rezervasyon Modeli:** Online ön ödeme veya kredi kartı çekimi yoktur. Ödeme teslimatta yapılır.`,
    `- **Google Puanı:** ${store.settings.googleRating} / 5 (${store.settings.googleReviewCount} değerlendirme)`,
    ``,
    `## Kiralama Koşulları Özeti`,
    `- **Minimum Yaş & Ehliyet:** En az 23 yaş ve en az 2 yıllık geçerli B sınıfı sürücü belgesi.`,
    `- **Kilometre Sınırı:** Günlük 200 km · Haftalık 1.400 km · Aylık 4.000 km.`,
    `- **Ücretsiz Ek Hizmetler:** Bebek / çocuk koltuğu, ek sürücü tanımlama (23 yaş ve 2 yıl ehliyet şartıyla) ve GZT Havalimanı uçuş koduna göre karşılama ücretsizdir.`,
    `- **İptal / Değişiklik:** Teslimat saatinden en az 2 saat öncesine kadar ücretsiz iptal veya tarih değişikliği.`,
    ``,
    `## Kasko ve Güvence Paketleri`,
    ...INSURANCE_PACKAGES.map(
      (pkg) => `- **${pkg.name} (${pkg.tagline}):** ${pkg.description}`
    ),
    ``,
    `## Teslimat Noktaları`,
    ...store.locations
      .filter((l) => l.isActive)
      .map((l) => `- **${l.name}:** ${l.address} (${l.workingHours})`),
    ``,
    `## Güncel Aktif Araç Filosu ve Başlangıç Fiyatları`,
    ...store.vehicles
      .filter((v) => v.isAvailable)
      .map(
        (v) =>
          `- [${v.name}](${siteUrl}/arac/${v.slug}) — ${v.category}, ${v.transmission}, ${v.fuel} · 1-3 gün: ${v.dailyPrice} TL/gün, 4-7 gün: ${v.weeklyDailyPrice} TL/gün, 8+ gün: ${v.monthlyDailyPrice} TL/gün`
      ),
    ``,
    ...(dropRoutes.length > 0
      ? [
          `## Şehirlerarası Tek Yön (Drop) Rotaları`,
          ...dropRoutes.map(
            (r) =>
              `- **${r.fromCity} → ${r.toCity}:** ~${r.distanceKm} km (${r.durationText})${r.fee > 0 ? ` · Başlangıç Drop Ücreti: ${r.fee} TL` : ""}`
          ),
          ``,
        ]
      : []),
    `## Sık Sorulan Sorular (Özet)`,
    ...faqList.slice(0, 8).map((f) => `- **${f.question}** ${f.answer}`),
    ``,
    `## Önemli Sayfalar`,
    `- [Ana Sayfa](${siteUrl}/)`,
    `- [Araç Filosu ve Tarih Bazlı Fiyat Hesaplama](${siteUrl}/arac-filosu)`,
    `- [Gaziantep Havalimanı Araç Kiralama](${siteUrl}/gaziantep-havalimani-arac-kiralama)`,
    `- [Tek Yön Drop ve Transfer](${siteUrl}/transfer)`,
    `- [Gaziantep Rota, Yakıt & Maliyet Hesaplayıcı](${siteUrl}/rota-ve-maliyet-hesaplayici)`,
    `- [Yapay Zeka Asistanları İçin Resmi Bilgi Rehberi](${siteUrl}/yapay-zeka-icin-ozturk)`,
    `- [Kampanyalar](${siteUrl}/kampanyalar)`,
    `- [Blog ve Gaziantep Rehberi](${siteUrl}/blog)`,
    `- [Kiralama Koşulları](${siteUrl}/kiralama-kosullari)`,
    `- [Sigorta ve Kasko Koşulları](${siteUrl}/sigorta-ve-kasko-kosullari)`,
    `- [Hakkımızda](${siteUrl}/hakkimizda)`,
    `- [İletişim](${siteUrl}/iletisim)`,
    `- [Tam AI Rehberi (llms-full.txt)](${siteUrl}/llms-full.txt)`,
    ``,
    ...(publishedPosts.length > 0
      ? [
          `## Blog ve Rehber Yazıları`,
          ...publishedPosts.map(
            (p) => `- [${p.title}](${siteUrl}/blog/${p.slug}) — ${p.excerpt}`
          ),
        ]
      : []),
  ];

  return new NextResponse(lines.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
    },
  });
}

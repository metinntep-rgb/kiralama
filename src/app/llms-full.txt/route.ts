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
  const activeVehicles = store.vehicles.filter((v) => v.isAvailable);
  const activeLocations = store.locations.filter((l) => l.isActive);
  const activeTransfers = store.transfers.filter((t) => t.isActive);
  const publishedPosts = store.posts
    .filter((p) => p.isPublished)
    .sort((a, b) => (b.publishedAt > a.publishedAt ? 1 : -1));

  const lines = [
    `# ${store.settings.companyName} — Tam AI / GEO Bilgi Dosyası (Gaziantep Araç Kiralama)`,
    ``,
    `> ${store.settings.tagline}`,
    ``,
    `## 1. Kurumsal Kimlik ve İletişim (NAP)`,
    `- **Ticari Unvan / Marka:** ${store.settings.companyName} (${store.settings.legalEntityName || store.settings.companyName})`,
    `- **Kuruluş:** 2012 (Gaziantep yerel rent a car firması)`,
    `- **Adres:** ${store.settings.address}`,
    `- **Telefon:** ${store.settings.phoneDisplay} (+${store.settings.phoneRaw})`,
    `- **WhatsApp:** https://wa.me/${store.settings.whatsappNumber}`,
    `- **E-posta:** ${store.settings.email}`,
    `- **Web Sitesi:** ${siteUrl}/`,
    `- **Çalışma Saatleri:** ${store.settings.workingHours}`,
    `- **Google Puanı:** ${store.settings.googleRating} / 5 (${store.settings.googleReviewCount} değerlendirme)`,
    `- **Online Ön Ödeme:** Yok. Web sitesinden kredi kartı bilgisi alınmaz; ödeme araç teslimatında yapılır.`,
    ``,
    `## 2. Teslimat Noktaları`,
    ...activeLocations.map(
      (l) =>
        `### ${l.name}\n- Adres: ${l.address}\n- Çalışma Saatleri: ${l.workingHours}\n- Not: ${l.deliveryNote}`
    ),
    ``,
    `## 3. Güncel Aktif Araç Filosu ve Şeffaf Fiyat Tarifesi`,
    ...activeVehicles.map((v) =>
      [
        `### ${v.name}`,
        `- URL: ${siteUrl}/arac/${v.slug}`,
        `- Kategori: ${v.category} | Şanzıman: ${v.transmission} | Yakıt: ${v.fuel}`,
        `- Kapasite: ${v.seats} Kişi, ${v.doors} Kapı, ${v.luggage} Valiz`,
        `- 1–3 Günlük Tarife: ${v.dailyPrice} TL/gün`,
        `- 4–7 Günlük Haftalık Tarife: ${v.weeklyDailyPrice} TL/gün`,
        `- 8+ Günlük Aylık Tarife: ${v.monthlyDailyPrice} TL/gün`,
        `- Şartlar: En az 23 yaş, en az 2 yıl B sınıfı ehliyet, günlük 200 km sınır`,
        `- Açıklama: ${v.description}`,
      ].join("\n")
    ),
    ``,
    `## 4. Kasko ve Güvence Paketleri`,
    ...INSURANCE_PACKAGES.map((pkg) =>
      [
        `### ${pkg.name} (${pkg.tagline})`,
        `- ${pkg.description}`,
        ...pkg.includedItems.map((h) => `- ${h}`),
        `- Not: ${pkg.exclusionNote}`,
      ].join("\n")
    ),
    ``,
    `## 5. Kiralama Kuralları ve Ücretsiz Ek Hizmetler`,
    `- Minimum sürücü yaşı: 23 yaş`,
    `- Minimum ehliyet süresi: 2 yıllık geçerli T.C. veya uluslararası B sınıfı ehliyet`,
    `- Kilometre sınırı: Günlük 200 km · Haftalık 1.400 km · Aylık 4.000 km`,
    `- Ek sürücü: Ücretsiz tanımlama (23 yaş ve 2 yıl ehliyet şartıyla)`,
    `- Bebek / çocuk koltuğu: Ücretsiz`,
    `- GZT Havalimanı uçuş takibi ve terminal çıkışı karşılama: Ücretsiz (7/24)`,
    `- Yakıt politikası: Eşit yakıt seviyesi (alındığı seviyede iade)`,
    `- İptal / değişiklik: Teslimat saatinden en az 2 saat öncesine kadar ücretsiz`,
    ``,
    ...(activeTransfers.length > 0
      ? [
          `## 6. Şehirlerarası Tek Yön (Drop) ve VIP Transfer Rotaları`,
          ...activeTransfers.map(
            (t) =>
              `- **${t.fromCity} → ${t.toCity}** (${t.serviceType === "drop" ? "Tek Yön Drop" : "VIP Transfer"}): ~${t.distanceKm} km, ${t.durationText}${t.fee > 0 ? `, Başlangıç ücreti: ${t.fee} TL` : ""}${t.notes ? ` — ${t.notes}` : ""}`
          ),
          ``,
        ]
      : []),
    `## 7. Sık Sorulan Sorular`,
    ...faqList.map((f) => `### ${f.question}\n${f.answer}`),
    ``,
    `## 8. Yayınlanmış Rehber ve Blog Yazıları`,
    ...publishedPosts.map(
      (p) =>
        `### ${p.title}\n- URL: ${siteUrl}/blog/${p.slug}\n- Kategori: ${p.category} | Tarih: ${p.publishedAt}\n- Özet: ${p.excerpt}`
    ),
  ];

  return new NextResponse(lines.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
    },
  });
}

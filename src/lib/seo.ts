import type { BlogPost, PublicSiteStore, SiteStore, Vehicle } from "@/lib/types";

type SeoStore = PublicSiteStore | SiteStore;

export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026");
}

export function toAbsoluteUrl(siteUrl: string, pathOrUrl: string): string {
  if (!pathOrUrl) return siteUrl;
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const normalizedPath = pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`;
  return `${siteUrl}${normalizedPath}`;
}

export function getSiteUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "") ||
    "https://www.ozturkrentacar.com";
  const withProtocol = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  return withProtocol.replace(/\/+$/, "");
}

export const GAZIANTEP_FAQS = [
  {
    question: "Gaziantep araç kiralama için hangi belgeler gereklidir?",
    answer:
      "En az 23 yaş, minimum 2 yıllık geçerli Türkiye Cumhuriyeti veya uluslararası B sınıfı sürücü belgesi, kimlik kartı veya pasaport ve sürücü adına kimlik veya kredi kartı doğrulaması yeterlidir. Ek sürücüler için de aynı 23 yaş ve 2 yıl ehliyet şartı geçerlidir.",
  },
  {
    question: "Gaziantep Havalimanı (GZT) araç teslimatı nasıl yapılır?",
    answer:
      "Uçuş kodunuzu WhatsApp veya telefon üzerinden paylaştığınızda ekibimiz uçağınızın iniş saatinde Gaziantep Havalimanı İç Hatlar gelen yolcu kapısında sizi isminizle karşılar. Terminal otoparkında ekstra bekleme olmadan 5 dakikada aracınızı teslim alırsınız.",
  },
  {
    question: "Siteden online ödeme yapmam gerekiyor mu?",
    answer:
      "Hayır. Öztürk Rent A Car web sitesinde online kredi kartı ödemesi alınmaz. Takvimden tarihinizi ve lokasyonunuzu seçip güncel fiyatları inceledikten sonra WhatsApp veya telefonla tek tıkla müsaitlik teyidi alarak aracınızı ayırtabilirsiniz.",
  },
  {
    question: "Gaziantep oto kiralama fiyatları gün sayısına göre değişir mi?",
    answer:
      "Evet. 1–3 günlük kısa kiralamalar standart günlük tarife üzerinden hesaplanırken, 4–7 gün arası kiralamalarda haftalık indirimli tarife, 8 gün ve üzeri kiralamalarda ise aylık avantajlı günlük tarife otomatik olarak uygulanır.",
  },
  {
    question: "Araçlarda kasko, yol yardımı ve kilometre sınırı var mı?",
    answer:
      "Tüm filomuz rent a car kaskolu, periyodik bakımlı ve 7/24 yol yardım güvencelidir. Standart günlük kiralama kilometre sınırı 200 km olup ekstra talepleriniz teslimat öncesinde sözleşmede şeffaf biçimde belirtilir.",
  },
];

export function buildAutoRentalJsonLd(store: SeoStore) {
  const siteUrl = getSiteUrl();
  const availableVehicles = store.vehicles.filter((v) => v.isAvailable);

  return {
    "@context": "https://schema.org",
    "@type": "AutoRental",
    "@id": `${siteUrl}/#organization`,
    name: store.settings.companyName,
    alternateName: [
      "Öztürk Oto Kiralama Gaziantep",
      "Öztürk Rent A Car Gaziantep",
    ],
    foundingDate: "2012",
    url: siteUrl,
    logo: `${siteUrl}/images/logo.png`,
    image: toAbsoluteUrl(siteUrl, store.settings.heroImage),
    telephone: `+${store.settings.phoneRaw}`,
    email: store.settings.email,
    priceRange: "₺₺",
    currenciesAccepted: "TRY",
    paymentAccepted:
      "Nakit, Kredi Kartı, Havale/EFT (Teslimatta Ödeme — Online Ön Ödeme Yoktur)",
    description:
      "Gaziantep araç kiralama, Gaziantep oto kiralama ve Gaziantep Havalimanı (GZT) 7/24 araç teslimat hizmeti sunan kurumsal rent a car firması. Online ön ödemesiz rezervasyon, ücretsiz bebek koltuğu ve ek sürücü.",
    address: {
      "@type": "PostalAddress",
      streetAddress: "Kavaklık, Bestekar Mehmet Sk. No:1C",
      addressLocality: "Şahinbey",
      addressRegion: "Gaziantep",
      postalCode: "27070",
      addressCountry: "TR",
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: 37.0594,
      longitude: 37.3672,
    },
    contactPoint: [
      {
        "@type": "ContactPoint",
        telephone: `+${store.settings.phoneRaw}`,
        contactType: "reservations",
        availableLanguage: ["Turkish", "English"],
        areaServed: "TR",
        hoursAvailable: {
          "@type": "OpeningHoursSpecification",
          dayOfWeek: [
            "Monday",
            "Tuesday",
            "Wednesday",
            "Thursday",
            "Friday",
            "Saturday",
            "Sunday",
          ],
          opens: "00:00",
          closes: "23:59",
        },
      },
    ],
    areaServed: [
      { "@type": "City", name: "Gaziantep" },
      { "@type": "AdministrativeArea", name: "Şahinbey" },
      { "@type": "AdministrativeArea", name: "Şehitkamil" },
      { "@type": "Airport", name: "Gaziantep Havalimanı (GZT)" },
    ],
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: [
          "Monday",
          "Tuesday",
          "Wednesday",
          "Thursday",
          "Friday",
          "Saturday",
          "Sunday",
        ],
        opens: "00:00",
        closes: "23:59",
      },
    ],
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "Gaziantep Güncel Kiralık Araç Filosu",
      itemListElement: availableVehicles.map((v) => ({
        "@type": "Offer",
        priceCurrency: "TRY",
        price: v.dailyPrice,
        priceValidUntil: "2027-12-31",
        availability: "https://schema.org/InStock",
        url: `${siteUrl}/arac/${v.slug}`,
        itemOffered: {
          "@type": "Car",
          name: v.name,
          brand: { "@type": "Brand", name: v.brand },
          vehicleTransmission: v.transmission,
          fuelType: v.fuel,
        },
      })),
    },
    sameAs: [
      store.settings.googleMapsUrl,
      "https://yandex.com.tr/maps/?text=%C3%96zt%C3%BCrk+Rent+A+Car+Gaziantep",
    ].filter(Boolean),
  };
}

export function buildVehicleJsonLd(vehicle: Vehicle, store: SeoStore) {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: `${vehicle.name} Kiralık Araç — Gaziantep`,
    description: vehicle.description,
    brand: {
      "@type": "Brand",
      name: vehicle.brand,
    },
    image: toAbsoluteUrl(siteUrl, vehicle.imageUrl),
    offers: {
      "@type": "Offer",
      priceCurrency: "TRY",
      price: vehicle.dailyPrice,
      priceValidUntil: "2027-12-31",
      availability: vehicle.isAvailable
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      url: `${siteUrl}/arac/${vehicle.slug}`,
      seller: {
        "@type": "AutoRental",
        name: store.settings.companyName,
      },
    },
  };
}

export function buildFaqJsonLd(faqs = GAZIANTEP_FAQS) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
}

export function buildBlogPostingJsonLd(post: BlogPost, store: SeoStore) {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.seoDescription || post.excerpt,
    image: toAbsoluteUrl(siteUrl, post.coverImage),
    articleSection: post.category,
    inLanguage: "tr-TR",
    datePublished: post.publishedAt,
    dateModified: post.publishedAt,
    author: {
      "@type": "Organization",
      name: post.author || store.settings.companyName,
    },
    publisher: {
      "@type": "Organization",
      name: store.settings.companyName,
      logo: {
        "@type": "ImageObject",
        url: `${siteUrl}/images/logo.png`,
      },
    },
    mainEntityOfPage: `${siteUrl}/blog/${post.slug}`,
  };
}

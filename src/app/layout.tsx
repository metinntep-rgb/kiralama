import type { Metadata, Viewport } from "next";
import "./globals.css";
import { getPublicStore } from "@/lib/db";
import { buildAutoRentalJsonLd, getSiteUrl, serializeJsonLd } from "@/lib/seo";
import { AnalyticsTracker } from "@/components/AnalyticsTracker";
import {
  DEFAULT_GOOGLE_ADS_ID,
  DEFAULT_GOOGLE_ADS_PHONE_SEND_TO,
  DEFAULT_GOOGLE_ADS_WHATSAPP_SEND_TO,
} from "@/lib/analytics-tags";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#111317",
};

export async function generateMetadata(): Promise<Metadata> {
  const siteUrl = getSiteUrl();
  const store = await getPublicStore();
  const gscCode =
    store.settings.googleSiteVerification?.trim() ||
    process.env.NEXT_PUBLIC_GSC_VERIFICATION?.trim();

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default:
        "Gaziantep Araç Kiralama (₺1.390'dan) | Ön Ödemesiz 7/24 GZT — Öztürk Rent A Car",
      template: "%s | Öztürk Rent A Car Gaziantep",
    },
    description:
      "Gaziantep araç kiralama ve Gaziantep Havalimanı (GZT) 7/24 teslimat. Online ön ödeme yok, ücretsiz bebek koltuğu ve ek sürücü, günlük 200 km, kaskolu güncel filo ile hemen rezervasyon yapın.",
    keywords: [
      "gaziantep araç kiralama",
      "gaziantep oto kiralama",
      "gaziantep rent a car",
      "gaziantep havalimanı araç kiralama",
      "gaziantep havalimanı rent a car",
      "şahinbey araç kiralama",
      "şehitkamil oto kiralama",
      "öztürk rent a car",
    ],
    alternates: {
      canonical: "/",
    },
    verification: {
      ...(gscCode ? { google: gscCode } : {}),
      other: {
        "msvalidate.01": "7E4DA7C0CF6910E3E5B6DF8337B7D7D9",
      },
    },
    openGraph: {
      type: "website",
      locale: "tr_TR",
      url: siteUrl,
      siteName: store.settings.companyName,
      title: "Gaziantep Araç Kiralama | Öztürk Rent A Car",
      description: store.settings.tagline,
      images: [
        {
          url: store.settings.heroImage,
          width: 1600,
          height: 900,
          alt: "Öztürk Rent A Car Gaziantep Araç Filosu",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: "Gaziantep Araç Kiralama | Öztürk Rent A Car",
      description: store.settings.tagline,
    },
    robots: {
      index: true,
      follow: true,
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const store = await getPublicStore();
  const jsonLd = buildAutoRentalJsonLd(store);
  const ga4Id =
    store.settings.ga4MeasurementId?.trim() ||
    process.env.NEXT_PUBLIC_GA_ID?.trim();
  const googleAdsId =
    store.settings.googleAdsId?.trim() ||
    process.env.NEXT_PUBLIC_GOOGLE_ADS_ID?.trim() ||
    DEFAULT_GOOGLE_ADS_ID;
  const googleAdsWhatsappSendTo =
    store.settings.googleAdsWhatsappSendTo?.trim() ||
    process.env.NEXT_PUBLIC_GOOGLE_ADS_WHATSAPP_SEND_TO?.trim() ||
    DEFAULT_GOOGLE_ADS_WHATSAPP_SEND_TO;
  const googleAdsPhoneSendTo =
    store.settings.googleAdsPhoneSendTo?.trim() ||
    process.env.NEXT_PUBLIC_GOOGLE_ADS_PHONE_SEND_TO?.trim() ||
    DEFAULT_GOOGLE_ADS_PHONE_SEND_TO;

  return (
    <html lang="tr">
      <body className="min-h-screen bg-white text-[#111317] antialiased selection:bg-[#FF5F00]/15 selection:text-[#111317]">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
        />
        <AnalyticsTracker
          ga4MeasurementId={ga4Id}
          googleAdsId={googleAdsId}
          googleAdsWhatsappSendTo={googleAdsWhatsappSendTo}
          googleAdsPhoneSendTo={googleAdsPhoneSendTo}
        />
        {children}
      </body>
    </html>
  );
}

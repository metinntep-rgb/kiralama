import type { Metadata } from "next";
import { getPublicStore } from "@/lib/db";
import { LegalPageView } from "@/components/LegalPageView";

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const store = await getPublicStore();
  const page = store.legalPages.gizlilik;
  return {
    title: page.seoTitle,
    description: page.seoDescription,
    alternates: { canonical: `/${page.slug}` },
  };
}

export default function PrivacyPage() {
  return <LegalPageView pageKey="gizlilik" />;
}

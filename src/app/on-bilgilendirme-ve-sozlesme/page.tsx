import type { Metadata } from "next";
import { getStore } from "@/lib/db";
import { LegalPageView } from "@/components/LegalPageView";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const store = await getStore();
  const page = store.legalPages["on-bilgilendirme"];
  return {
    title: page.seoTitle,
    description: page.seoDescription,
    alternates: { canonical: `/${page.slug}` },
  };
}

export default function PreInfoContractPage() {
  return <LegalPageView pageKey="on-bilgilendirme" />;
}

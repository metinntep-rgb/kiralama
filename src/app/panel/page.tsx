import type { Metadata } from "next";
import { isAdminAuthenticated } from "@/lib/auth";
import {
  getStoreFresh,
  isPostgresActive,
  isVercelWithoutDatabase,
} from "@/lib/db";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Yönetici Paneli | Öztürk Rent A Car",
  robots: { index: false, follow: false },
};

export default async function PanelPage() {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return <AdminLoginForm />;
  }

  const store = await getStoreFresh();
  return (
    <AdminDashboardClient
      initialStore={store}
      storageMeta={{
        storageMode: isPostgresActive() ? "postgres" : "local-json",
        vercelWithoutDb: isVercelWithoutDatabase(),
        blobActive: Boolean(process.env.BLOB_READ_WRITE_TOKEN?.trim()),
        cronSecretConfigured: Boolean(process.env.CRON_SECRET?.trim()),
        envGeminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
        envSerperConfigured: Boolean(process.env.SERPER_API_KEY?.trim()),
      }}
    />
  );
}

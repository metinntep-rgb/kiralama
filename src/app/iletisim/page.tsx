import type { Metadata } from "next";
import { MapPin, Phone, Mail, Clock, MessageCircle, ExternalLink } from "lucide-react";
import { getStore } from "@/lib/db";
import { buildWhatsAppGeneralUrl } from "@/lib/pricing";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { FloatingContactBar } from "@/components/FloatingContactBar";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "İletişim & Şahinbey Merkez Ofis Konumu",
  description:
    "Öztürk Rent A Car Gaziantep iletişim bilgileri, WhatsApp rezervasyon hattı, telefon ve Şahinbey Kavaklık merkez ofis adresi.",
  alternates: { canonical: "/iletisim" },
};

export default async function ContactPage() {
  const store = await getStore();
  const { settings, locations, announcements } = store;
  const topAnnouncement = announcements.find(
    (a) => a.isActive && a.placement === "top-bar"
  );
  const waUrl = buildWhatsAppGeneralUrl(settings.whatsappNumber);

  return (
    <div className="min-h-screen bg-[#F6F7F9]">
      <SiteHeader settings={settings} topAnnouncement={topAnnouncement} />

      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-extrabold tracking-wider text-[#FF5F00] uppercase">
            7/24 İletişim
          </p>
          <h1 className="mt-1.5 text-3xl font-extrabold text-[#111317] sm:text-4xl">
            Bize Ulaşın &amp; Hızlı Rezervasyon
          </h1>
          <p className="mt-2 text-sm text-zinc-600 sm:text-base">
            Müsaitlik sorgulama, havalimanı uçuş saati bildirimi veya kurumsal
            teklifler için telefon ve WhatsApp hatlarımız kesintisiz açıktır.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <Phone className="mt-1 h-5 w-5 text-[#FF5F00]" />
                  <div>
                    <p className="text-xs font-bold text-zinc-500 uppercase">
                      Telefon &amp; 7/24 Destek
                    </p>
                    <a
                      href={`tel:+${settings.phoneRaw}`}
                      className="text-lg font-extrabold text-[#111317] hover:text-[#FF5F00]"
                    >
                      {settings.phoneDisplay}
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MessageCircle className="mt-1 h-5 w-5 text-[#16A34A]" />
                  <div>
                    <p className="text-xs font-bold text-zinc-500 uppercase">
                      WhatsApp Hızlı Rezervasyon
                    </p>
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-sm font-bold text-[#16A34A] hover:underline"
                    >
                      <span>WhatsApp Sohbeti Başlat</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Mail className="mt-1 h-5 w-5 text-[#FF5F00]" />
                  <div>
                    <p className="text-xs font-bold text-zinc-500 uppercase">
                      E-posta
                    </p>
                    <a
                      href={`mailto:${settings.email}`}
                      className="text-sm font-bold text-[#111317]"
                    >
                      {settings.email}
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Clock className="mt-1 h-5 w-5 text-[#FF5F00]" />
                  <div>
                    <p className="text-xs font-bold text-zinc-500 uppercase">
                      Çalışma Saatleri
                    </p>
                    <p className="text-sm font-semibold text-zinc-700">
                      {settings.workingHours}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MapPin className="mt-1 h-5 w-5 text-[#FF5F00]" />
                  <div>
                    <p className="text-xs font-bold text-zinc-500 uppercase">
                      Merkez Ofis Adresi
                    </p>
                    <p className="text-sm font-semibold text-zinc-700">
                      {settings.address}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
              <h2 className="text-base font-extrabold text-[#111317]">
                Aktif Teslimat Noktalarımız
              </h2>
              <ul className="mt-3 space-y-2.5 text-sm">
                {locations
                  .filter((l) => l.isActive)
                  .map((loc) => (
                    <li
                      key={loc.id}
                      className="rounded-xl bg-zinc-50 px-3.5 py-2.5"
                    >
                      <p className="font-bold text-[#111317]">{loc.name}</p>
                      <p className="text-xs text-zinc-500">{loc.workingHours}</p>
                    </li>
                  ))}
              </ul>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm lg:col-span-7">
            <iframe
              title="Öztürk Rent A Car Gaziantep Konum Haritası"
              src="https://www.google.com/maps?q=Kavaklık,+Bestekar+Mehmet+Sk.+No:1C,+Şahinbey,+Gaziantep&output=embed"
              className="h-[420px] w-full border-0 lg:h-full lg:min-h-[500px]"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
      </main>

      <SiteFooter settings={settings} locations={locations} />
      <FloatingContactBar settings={settings} />
    </div>
  );
}

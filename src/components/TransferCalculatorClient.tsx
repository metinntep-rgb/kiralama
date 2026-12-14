"use client";

import { useMemo, useState } from "react";
import { ArrowRight, Car, Clock, MapPin, Navigation, Phone, Search } from "lucide-react";
import type { PublicSiteSettings, TransferRoute } from "@/lib/types";
import { buildWhatsAppGeneralUrl, formatTRY } from "@/lib/pricing";

interface TransferCalculatorClientProps {
  routes: TransferRoute[];
  settings: PublicSiteSettings;
}

function WhatsAppIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.766.461 3.492 1.336 5.016L2 22l5.156-1.352a9.93 9.93 0 0 0 4.875 1.266h.004c5.516 0 9.969-4.453 9.969-9.969S17.547 2 12.031 2zm5.805 14.18c-.246.691-1.43 1.32-1.977 1.402-.508.074-1.152.105-1.859-.117-.43-.137-.98-.32-1.688-.625-2.969-1.281-4.906-4.27-5.055-4.469-.148-.199-1.207-1.605-1.207-3.063 0-1.457.766-2.172 1.035-2.469.27-.297.59-.371.785-.371.195 0 .391.004.563.012.18.008.422-.07.66.504.246.594.836 2.043.91 2.191.074.148.121.32.023.52-.098.199-.148.32-.297.496-.148.172-.312.387-.445.52-.148.148-.305.309-.133.605.172.297.766 1.266 1.645 2.047 1.129 1.004 2.082 1.316 2.379 1.465.297.148.469.125.641-.074.172-.199.738-.859.938-1.156.199-.297.395-.246.664-.148.27.098 1.719.812 2.016.961.297.148.496.223.566.344.07.121.07.707-.176 1.398z" />
    </svg>
  );
}

export function TransferCalculatorClient({
  routes,
  settings,
}: TransferCalculatorClientProps) {
  const [serviceTab, setServiceTab] = useState<"drop" | "vip-transfer">("drop");
  const [search, setSearch] = useState("");

  const activeRoutes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return routes
      .filter((r) => r.isActive && r.serviceType === serviceTab)
      .filter(
        (r) =>
          !q ||
          r.toCity.toLowerCase().includes(q) ||
          r.fromCity.toLowerCase().includes(q)
      )
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }, [routes, serviceTab, search]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Mode Switcher & Search */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:p-5">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setServiceTab("drop")}
            className={`rounded-xl px-4 py-2.5 text-xs font-extrabold transition sm:text-sm ${
              serviceTab === "drop"
                ? "bg-[#111317] text-white"
                : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
            }`}
          >
            Tek Yön Şehirlerarası Drop (Fiyat Sorunuz)
          </button>
          <button
            type="button"
            onClick={() => setServiceTab("vip-transfer")}
            className={`rounded-xl px-4 py-2.5 text-xs font-extrabold transition sm:text-sm ${
              serviceTab === "vip-transfer"
                ? "bg-[#111317] text-white"
                : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
            }`}
          >
            Şoförlü VIP &amp; Havalimanı Transfer
          </button>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Diyarbakır, Mardin, Şanlıurfa..."
            className="w-full rounded-xl border border-zinc-200 bg-zinc-50 py-2.5 pl-9 pr-3 text-sm focus:border-[#FF5F00] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Info Banner */}
      <div className="mt-6 rounded-2xl border border-orange-200/80 bg-orange-50/70 p-4 text-xs leading-relaxed text-zinc-700 sm:p-5 sm:text-sm">
        {serviceTab === "drop" ? (
          <p>
            <strong className="text-[#111317]">Tek Yön Şehirlerarası Drop:</strong>{" "}
            Gaziantep&apos;ten (Havalimanı veya Şahinbey Merkez) kiraladığınız
            aracı Diyarbakır, Mardin, Şanlıurfa, Kahramanmaraş, Adana gibi çevre
            illerde ve havalimanlarında teslim edebilirsiniz. Drop ücreti araç
            segmentine, tarihe ve kiralama süresine göre değiştiği için{" "}
            <strong>anında net fiyat almak üzere bizi arayın veya WhatsApp&apos;tan yazın.</strong>
          </p>
        ) : (
          <p>
            <strong className="text-[#111317]">7/24 Şoförlü VIP Transfer:</strong>{" "}
            Gaziantep Havalimanı (GZT) uçuş takibi, isimle karşılama ve otoyol
            geçişleri dahil güncel özel sedan/VIP minibüs transfer tarifelerimiz.
          </p>
        )}
      </div>

      {/* Route Cards */}
      <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {activeRoutes.map((route) => {
          const waMessage =
            route.serviceType === "drop"
              ? `Merhaba Öztürk Rent A Car, "${route.fromCity} → ${route.toCity}" Tek Yön Drop hizmeti için güncel fiyat ve müsaitlik bilgisi almak istiyorum.`
              : `Merhaba Öztürk Rent A Car, "${route.fromCity} → ${route.toCity}" VIP Transfer (${formatTRY(route.fee)}) için rezervasyon yapmak istiyorum.`;

          return (
            <article
              key={route.id}
              className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm transition hover:border-[#FF5F00]/60 hover:shadow-md"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-md bg-orange-50 px-2.5 py-1 text-[11px] font-extrabold text-[#FF5F00]">
                    {route.serviceType === "drop"
                      ? "Tek Yön Drop"
                      : "Şoförlü VIP Transfer"}
                  </span>
                  <span className="text-xs font-bold text-zinc-400">
                    ~{route.distanceKm} km
                  </span>
                </div>

                <div className="mt-4 flex items-center gap-2 text-base font-extrabold text-[#111317]">
                  <MapPin className="h-4 w-4 shrink-0 text-[#FF5F00]" />
                  <span>{route.fromCity}</span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-zinc-400" />
                  <span>{route.toCity}</span>
                </div>

                <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-zinc-500">
                  <Clock className="h-3.5 w-3.5 text-[#FF5F00]" />
                  <span>Ortalama Süre: {route.durationText}</span>
                </p>

                <p className="mt-3 text-xs leading-relaxed text-zinc-600">
                  {route.notes}
                </p>
              </div>

              <div className="mt-5 border-t border-zinc-100 pt-4">
                {route.serviceType === "drop" ? (
                  <div className="rounded-xl bg-zinc-50 px-3.5 py-2.5 text-xs font-bold text-zinc-700">
                    Araç ve tarihe göre özel fiyat —{" "}
                    <span className="text-[#FF5F00]">7/24 Anında Teklif</span>
                  </div>
                ) : (
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs font-semibold text-zinc-500">
                      Başlangıç Transfer Ücreti
                    </span>
                    <span className="text-2xl font-extrabold text-[#111317]">
                      {formatTRY(route.fee)}
                    </span>
                  </div>
                )}

                <div className="mt-4 grid grid-cols-5 gap-2">
                  <a
                    href={buildWhatsAppGeneralUrl(settings.whatsappNumber, waMessage)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="col-span-3 flex h-11 items-center justify-center gap-1.5 rounded-xl bg-[#16A34A] px-3 text-xs font-extrabold text-white transition hover:bg-[#15803D]"
                  >
                    <WhatsAppIcon className="h-4 w-4" />
                    <span>
                      {route.serviceType === "drop"
                        ? "WhatsApp Fiyat Al"
                        : "Rezervasyon Yap"}
                    </span>
                  </a>
                  <a
                    href={`tel:+${settings.phoneRaw}`}
                    className="col-span-2 flex h-11 items-center justify-center gap-1.5 rounded-xl bg-[#2563EB] px-2 text-xs font-extrabold text-white transition hover:bg-[#1D4ED8]"
                  >
                    <Phone className="h-3.5 w-3.5" />
                    <span>Hemen Ara</span>
                  </a>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {activeRoutes.length === 0 && (
        <div className="mt-6 rounded-2xl border border-dashed border-zinc-300 bg-white p-10 text-center">
          <Navigation className="mx-auto h-8 w-8 text-zinc-400" />
          <p className="mt-3 text-sm font-bold text-[#111317]">
            Aradığınız şehir için özel drop veya VIP transfer fiyatı almak ister misiniz?
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            <a
              href={buildWhatsAppGeneralUrl(
                settings.whatsappNumber,
                `Merhaba, "${search || "farklı şehir"}" için Tek Yön Drop / VIP Transfer fiyatı almak istiyorum.`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-[#16A34A] px-5 py-2.5 text-xs font-extrabold text-white"
            >
              <Car className="h-4 w-4" />
              <span>WhatsApp&apos;tan Fiyat Al</span>
            </a>
            <a
              href={`tel:+${settings.phoneRaw}`}
              className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-5 py-2.5 text-xs font-extrabold text-white"
            >
              <Phone className="h-4 w-4" />
              <span>7/24 Ara: {settings.phoneDisplay}</span>
            </a>
          </div>
        </div>
      )}
    </div>
  );
}

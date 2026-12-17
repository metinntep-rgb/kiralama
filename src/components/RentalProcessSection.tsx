import Link from "next/link";
import { CalendarSearch, CheckCircle2, KeyRound, MapPin } from "lucide-react";

interface RentalProcessSectionProps {
  variant?: "home" | "airport";
}

const LOCAL_SERVICE_AREAS = [
  { label: "Gaziantep Havalimanı (GZT)", href: "/gaziantep-havalimani-arac-kiralama" },
  { label: "Şahinbey · Kavaklık Ofis", href: "/iletisim" },
  { label: "Ordu Caddesi & Merkez", href: "/arac-filosu?alis=%C5%9Eahinbey%20Merkez%20Ofis" },
  { label: "Şehitkamil & Oteller", href: "/arac-filosu" },
  { label: "Gaziantep OSB (1–5. Bölge)", href: "/arac-filosu" },
  { label: "Gaziantep Otogar", href: "/arac-filosu?alis=Gaziantep%20Otogar" },
  { label: "Çevre İllere Tek Yön Drop", href: "/transfer" },
];

export function RentalProcessSection({
  variant = "home",
}: RentalProcessSectionProps) {
  const isAirport = variant === "airport";

  const steps = isAirport
    ? [
        {
          num: "01",
          icon: CalendarSearch,
          title: "Araç & Uçuş Bilgisini Seçin",
          desc: "GZT teslimatlı aracınızı seçin; ücretsiz bebek koltuğu, ek sürücü ve uçuş kodunuzu tek dokunuşla belirtin.",
        },
        {
          num: "02",
          icon: CheckCircle2,
          title: "Ön Ödemesiz Hızlı Onay",
          desc: "Online kredi kartı ön ödemesi yapmadan WhatsApp veya telefonla dakikalar içinde aracınızı adınıza ayırtın.",
        },
        {
          num: "03",
          icon: KeyRound,
          title: "Terminal Çıkışında 5 Dk Teslim",
          desc: "Uçağınız rötar yapsa bile ekibimiz gelen yolcu kapısında sizi karşılar; 5 dakikada yola çıkarsınız.",
        },
      ]
    : [
        {
          num: "01",
          icon: CalendarSearch,
          title: "Araç & Tarih Seçin",
          desc: "Günlük, haftalık ve aylık şeffaf fiyatları anında görün; ücretsiz bebek koltuğu ve ek sürücü talebinizi ekleyin.",
        },
        {
          num: "02",
          icon: CheckCircle2,
          title: "Ön Ödemesiz Anında Onay",
          desc: "Üyelik veya online kredi kartı blokesi olmadan WhatsApp ya da telefonla birkaç dakikada rezervasyonunuzu kesinleştirin.",
        },
        {
          num: "03",
          icon: KeyRound,
          title: "5 Dakikada Teslim Alın",
          desc: "Gaziantep Havalimanı (GZT), Şahinbey Kavaklık / Ordu Caddesi çevresi veya Otogar'da aracınızı hemen teslim alın.",
        },
      ];

  return (
    <section className="border-t border-zinc-200 bg-[#F4F5F7] py-14 sm:py-18">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-extrabold tracking-wider text-[#C44200] uppercase">
            {isAirport ? "GZT Hızlı Teslim Süreci" : "Nasıl Kiralanır?"}
          </p>
          <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#111317] sm:text-3xl">
            {isAirport
              ? "Gaziantep Havalimanı'nda 3 Adımda Araç Teslimi"
              : "3 Adımda Zahmetsiz Gaziantep Araç Kiralama"}
          </h2>
          <p className="mt-2 text-sm text-zinc-600 sm:text-base">
            Üyelik formu ve online ön ödeme olmadan, tamamen şeffaf fiyat ve
            ücretsiz bebek koltuğu / ek sürücü avantajıyla hızlı kiralama.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.num}
                className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-50 text-[#C44200]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="text-2xl font-black tracking-tight text-zinc-200">
                    {step.num}
                  </span>
                </div>
                <h3 className="mt-4 text-base font-extrabold text-[#111317]">
                  {step.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 sm:text-sm">
                  {step.desc}
                </p>
              </div>
            );
          })}
        </div>

        <div className="mt-8 rounded-2xl border border-zinc-200 bg-white p-5">
          <p className="flex items-center gap-1.5 text-xs font-extrabold tracking-wider text-[#111317] uppercase">
            <MapPin className="h-4 w-4 text-[#FF5F00]" aria-hidden="true" />
            <span>Gaziantep Aktif Hizmet &amp; Teslimat Bölgelerimiz</span>
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {LOCAL_SERVICE_AREAS.map((area) => (
              <Link
                key={area.label}
                href={area.href}
                className="inline-flex items-center rounded-full border border-zinc-200 bg-zinc-50 px-3.5 py-1.5 text-xs font-bold text-zinc-800 transition hover:border-[#C44200] hover:bg-orange-50 hover:text-[#C44200]"
              >
                {area.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

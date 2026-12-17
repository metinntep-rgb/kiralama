"use client";

import Link from "next/link";
import {
  Check,
  Info,
  Shield,
  ShieldCheck,
  ShieldPlus,
} from "lucide-react";
import {
  INSURANCE_PACKAGES,
  type InsurancePackage,
  type InsurancePackageId,
} from "@/lib/insurance-packages";

interface InsurancePackageSelectorProps {
  value: InsurancePackageId;
  onChange: (next: InsurancePackageId) => void;
  variant?: "cards" | "compact";
  showDetailsLink?: boolean;
}

function PackageIcon({
  id,
  selected,
}: {
  id: InsurancePackageId;
  selected: boolean;
}) {
  const cls = `h-4 w-4 shrink-0 ${
    selected
      ? "text-[#C44200]"
      : id === "temel"
      ? "text-zinc-600"
      : "text-[#111317]"
  }`;
  if (id === "full") return <ShieldPlus className={cls} aria-hidden="true" />;
  if (id === "standart")
    return <ShieldCheck className={cls} aria-hidden="true" />;
  return <Shield className={cls} aria-hidden="true" />;
}

function getBadgeClasses(tone: InsurancePackage["badgeTone"]) {
  if (tone === "included") {
    return "bg-emerald-50 text-[#15803D] ring-1 ring-emerald-200";
  }
  if (tone === "recommended") {
    return "bg-[#111317] text-white";
  }
  return "bg-orange-50 text-[#C44200] ring-1 ring-orange-200";
}

export function InsurancePackageSelector({
  value,
  onChange,
  variant = "cards",
  showDetailsLink = true,
}: InsurancePackageSelectorProps) {
  if (variant === "compact") {
    return (
      <div>
        <div className="flex items-center justify-between gap-2">
          <p
            id="modal-insurance-label"
            className="flex items-center gap-1.5 text-xs font-bold text-zinc-700"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-[#FF5F00]" />
            <span>Kasko &amp; Güvence Paketi</span>
          </p>
          {showDetailsLink && (
            <Link
              href="/sigorta-ve-kasko-kosullari"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] font-bold text-[#C44200] hover:underline"
            >
              Koşullar →
            </Link>
          )}
        </div>

        <div
          role="radiogroup"
          aria-labelledby="modal-insurance-label"
          className="mt-1.5 grid grid-cols-1 gap-2"
        >
          {INSURANCE_PACKAGES.map((pkg) => {
            const selected = value === pkg.id;
            return (
              <button
                key={pkg.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => onChange(pkg.id)}
                className={`group flex w-full items-start gap-3 rounded-xl border p-3 text-left transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C44200] ${
                  selected
                    ? "border-[#C44200] bg-orange-50/45 shadow-xs ring-1 ring-[#C44200]/25"
                    : "border-zinc-200 bg-white hover:border-zinc-300 hover:bg-zinc-50/60"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition ${
                    selected
                      ? "border-[#C44200] bg-[#C44200]"
                      : "border-zinc-300 bg-white group-hover:border-zinc-400"
                  }`}
                >
                  {selected && (
                    <span className="h-1.5 w-1.5 rounded-full bg-white" />
                  )}
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-extrabold text-[#111317]">
                        {pkg.name}
                      </span>
                      <span
                        className={`rounded-md px-1.5 py-0.5 text-[10px] font-extrabold ${getBadgeClasses(
                          pkg.badgeTone
                        )}`}
                      >
                        {pkg.badge}
                      </span>
                    </div>
                    <span
                      className={`text-[11px] font-extrabold ${
                        pkg.id === "temel"
                          ? "text-[#15803D]"
                          : "text-[#C44200]"
                      }`}
                    >
                      {pkg.compactPriceNote}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] leading-snug text-zinc-600">
                    {pkg.description}
                  </p>
                  {pkg.id === "full" && (
                    <p className="mt-1 text-[10px] font-semibold text-zinc-500">
                      Not: {pkg.exclusionNote}
                    </p>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-zinc-200 bg-[#F8F9FA] p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p
            id="detail-insurance-heading"
            className="flex items-center gap-2 text-xs font-extrabold tracking-wider text-[#111317] uppercase"
          >
            <ShieldCheck className="h-4 w-4 text-[#FF5F00]" />
            <span>Kasko ve Güvence Paketi Seçimi</span>
          </p>
          <p className="mt-1 text-xs leading-relaxed text-zinc-600">
            İhtiyacınıza uygun güvence kapsamını seçin; tercihiniz rezervasyon
            talebinize otomatik yansır.
          </p>
        </div>

        {showDetailsLink && (
          <Link
            href="/sigorta-ve-kasko-kosullari"
            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-extrabold text-[#C44200] transition hover:border-[#C44200]"
          >
            <span>Sigorta Detayları →</span>
          </Link>
        )}
      </div>

      <div
        role="radiogroup"
        aria-labelledby="detail-insurance-heading"
        className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3"
      >
        {INSURANCE_PACKAGES.map((pkg) => {
          const selected = value === pkg.id;
          return (
            <button
              key={pkg.id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(pkg.id)}
              className={`group flex h-full flex-col justify-between rounded-2xl border p-4 text-left transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C44200] ${
                selected
                  ? "border-[#C44200] bg-white shadow-md ring-2 ring-[#C44200]/20"
                  : "border-zinc-200 bg-white/95 hover:border-zinc-300 hover:bg-white hover:shadow-xs"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`rounded-md px-2 py-0.5 text-[10px] font-extrabold tracking-wide uppercase ${getBadgeClasses(
                      pkg.badgeTone
                    )}`}
                  >
                    {pkg.badge}
                  </span>

                  <span
                    aria-hidden="true"
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition ${
                      selected
                        ? "border-[#C44200] bg-[#C44200] text-white"
                        : "border-zinc-300 bg-white group-hover:border-zinc-400"
                    }`}
                  >
                    {selected && <Check className="h-3 w-3 stroke-[3]" />}
                  </span>
                </div>

                <div className="mt-3 flex items-center gap-2">
                  <PackageIcon id={pkg.id} selected={selected} />
                  <h3 className="text-sm font-extrabold text-[#111317]">
                    {pkg.name}
                  </h3>
                </div>

                <p className="mt-1 text-[11px] font-bold text-zinc-500">
                  {pkg.tagline}
                </p>

                <p className="mt-2.5 text-xs leading-relaxed text-zinc-600">
                  {pkg.description}
                </p>

                <ul className="mt-3 space-y-1.5 border-t border-zinc-100 pt-3">
                  {pkg.includedItems.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-1.5 text-[11px] font-semibold text-zinc-700"
                    >
                      <Check
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#15803D]"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-3.5 space-y-2 border-t border-zinc-100 pt-3">
                <p className="flex items-start gap-1.5 text-[11px] leading-snug text-zinc-600">
                  <Info
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-400"
                    aria-hidden="true"
                  />
                  <span>{pkg.exclusionNote}</span>
                </p>

                <div
                  className={`rounded-lg px-2.5 py-1.5 text-[11px] font-extrabold ${
                    pkg.id === "temel"
                      ? "bg-emerald-50 text-[#15803D]"
                      : selected
                      ? "bg-[#C44200] text-white"
                      : "bg-orange-50 text-[#C44200]"
                  }`}
                >
                  {pkg.id === "temel"
                    ? "Ek ücret yok"
                    : selected
                    ? "Seçili · WhatsApp'ta netleşir"
                    : "Opsiyonel · WhatsApp'ta netleşir"}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

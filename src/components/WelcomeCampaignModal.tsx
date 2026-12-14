"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Sparkles, X } from "lucide-react";
import type { WelcomePopup } from "@/lib/types";
import { SafeImage } from "@/components/SafeImage";

export function WelcomeCampaignModal({ popup }: { popup: WelcomePopup }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!popup.isActive) return;
    try {
      const storageKey = `ozturk_welcome_seen_${popup.title.slice(0, 24)}`;
      if (popup.showOncePerSession && sessionStorage.getItem(storageKey)) {
        return;
      }
      const timer = setTimeout(() => setOpen(true), 450);
      return () => clearTimeout(timer);
    } catch {
      setOpen(true);
    }
  }, [popup]);

  function handleClose() {
    setOpen(false);
    try {
      const storageKey = `ozturk_welcome_seen_${popup.title.slice(0, 24)}`;
      sessionStorage.setItem(storageKey, "1");
    } catch {
      // ignore
    }
  }

  if (!popup.isActive || !open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      onClick={handleClose}
    >
      <div
        className="relative w-full max-w-lg overflow-hidden rounded-3xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={handleClose}
          aria-label="Kapat"
          className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-xs transition hover:bg-black/75"
        >
          <X className="h-5 w-5" />
        </button>

        {popup.imageUrl && (
          <div className="relative aspect-[16/9] w-full bg-[#111317]">
            <SafeImage
              src={popup.imageUrl}
              alt={popup.title}
              fill
              sizes="(max-width: 640px) 100vw, 512px"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
            {popup.badgeText && (
              <span className="absolute bottom-3 left-4 inline-flex items-center gap-1.5 rounded-full bg-[#C44200] px-3 py-1 text-xs font-extrabold text-white">
                <Sparkles className="h-3.5 w-3.5" />
                <span>{popup.badgeText}</span>
              </span>
            )}
          </div>
        )}

        <div className="p-6">
          {!popup.imageUrl && popup.badgeText && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1 text-xs font-extrabold text-[#C44200]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>{popup.badgeText}</span>
            </span>
          )}

          <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-[#111317]">
            {popup.title}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-zinc-600">
            {popup.message}
          </p>

          <div className="mt-6 flex flex-wrap gap-2.5">
            {popup.ctaLabel && (
              <Link
                href={popup.ctaHref || "/arac-filosu"}
                onClick={handleClose}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#C44200] px-5 py-3 text-sm font-extrabold text-white transition hover:bg-[#A63600]"
              >
                <span>{popup.ctaLabel}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            )}
            <button
              type="button"
              onClick={handleClose}
              className="rounded-xl border border-zinc-200 px-4 py-3 text-sm font-bold text-zinc-700 hover:bg-zinc-50"
            >
              Kapat
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

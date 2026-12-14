"use client";

import { useState } from "react";
import { SafeImage } from "@/components/SafeImage";
import { ChevronLeft, ChevronRight, Maximize2, X } from "lucide-react";

interface VehicleGalleryClientProps {
  images: string[];
  alt: string;
}

export function VehicleGalleryClient({ images, alt }: VehicleGalleryClientProps) {
  const safeImages = images.length > 0 ? images : ["/images/fleet/egea-sedan.jpg"];
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const current = safeImages[activeIndex] ?? safeImages[0];

  function prev() {
    setActiveIndex((i) => (i - 1 + safeImages.length) % safeImages.length);
  }
  function next() {
    setActiveIndex((i) => (i + 1) % safeImages.length);
  }

  return (
    <div className="space-y-3">
      <div className="group relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-zinc-100 bg-white">
        <SafeImage
          src={current}
          alt={alt}
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 60vw"
          className="object-contain p-3 transition duration-300"
        />

        <button
          type="button"
          onClick={() => setLightboxOpen(true)}
          aria-label="Fotoğrafı Büyüt"
          className="absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-200 bg-white/90 text-zinc-700 shadow-xs transition hover:border-[#FF5F00] hover:text-[#FF5F00]"
        >
          <Maximize2 className="h-4 w-4" />
        </button>

        {safeImages.length > 1 && (
          <>
            <button
              type="button"
              onClick={prev}
              aria-label="Önceki Fotoğraf"
              className="absolute left-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-zinc-200 bg-white/90 text-zinc-800 shadow-sm hover:border-[#FF5F00]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Sonraki Fotoğraf"
              className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-zinc-200 bg-white/90 text-zinc-800 shadow-sm hover:border-[#FF5F00]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </>
        )}
      </div>

      {safeImages.length > 1 && (
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
          {safeImages.map((src, idx) => (
            <button
              key={`${src}-${idx}`}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={`relative h-16 w-24 shrink-0 overflow-hidden rounded-xl border bg-white transition ${
                activeIndex === idx
                  ? "border-[#FF5F00] ring-2 ring-[#FF5F00]/25"
                  : "border-zinc-200 opacity-75 hover:opacity-100"
              }`}
            >
              <SafeImage
                src={src}
                alt={`${alt} - Görsel ${idx + 1}`}
                fill
                sizes="96px"
                className="object-contain p-1"
              />
            </button>
          ))}
        </div>
      )}

      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-xs"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            className="absolute right-5 top-5 rounded-full bg-white/15 p-2 text-white hover:bg-white/25"
            aria-label="Kapat"
          >
            <X className="h-6 w-6" />
          </button>
          <div
            className="relative aspect-[16/10] w-full max-w-5xl rounded-2xl bg-white p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <SafeImage
              src={current}
              alt={alt}
              fill
              sizes="100vw"
              className="object-contain p-4"
            />
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { Upload, Loader2, Image as ImageIcon, Wand2, X, Check } from "lucide-react";
import {
  DEFAULT_BANNER_STUDIO_OPTIONS,
  DEFAULT_VEHICLE_STUDIO_OPTIONS,
  renderStudioCanvas,
  type StudioProcessOptions,
} from "@/lib/image-processor";

interface ImageUploadFieldProps {
  label: string;
  value: string;
  onChange: (url: string) => void;
  preset?: "vehicle" | "banner";
}

export function ImageUploadField({
  label,
  value,
  onChange,
  preset = "vehicle",
}: ImageUploadFieldProps) {
  const [uploading, setUploading] = useState(false);
  const [autoStudio, setAutoStudio] = useState(true);
  const [justUploaded, setJustUploaded] = useState(false);
  const [error, setError] = useState("");
  const [studioOpen, setStudioOpen] = useState(false);
  const [studioSrc, setStudioSrc] = useState("");
  const [studioPreview, setStudioPreview] = useState("");
  const [studioOpts, setStudioOpts] = useState<StudioProcessOptions>(
    preset === "vehicle"
      ? DEFAULT_VEHICLE_STUDIO_OPTIONS
      : DEFAULT_BANNER_STUDIO_OPTIONS
  );

  useEffect(() => {
    if (!studioOpen || !studioSrc) return;
    let active = true;
    renderStudioCanvas(studioSrc, studioOpts)
      .then((blob) => {
        if (!active) return;
        const url = URL.createObjectURL(blob);
        setStudioPreview((prev) => {
          if (prev.startsWith("blob:")) URL.revokeObjectURL(prev);
          return url;
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [studioOpen, studioSrc, studioOpts]);

  async function uploadBlobToServer(blob: Blob, originalName: string) {
    const file = new File(
      [blob],
      originalName.replace(/\.[^.]+$/, "") + ".webp",
      { type: "image/webp" }
    );
    const formData = new FormData();
    formData.append("file", file);
    const res = await fetch("/api/admin/upload", {
      method: "POST",
      body: formData,
    });
    const data = (await res.json()) as { url?: string; error?: string };
    if (!res.ok || !data.url) {
      throw new Error(data.error || "Yükleme başarısız.");
    }
    onChange(data.url);
    setJustUploaded(true);
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setJustUploaded(false);
    setError("");
    try {
      if (autoStudio) {
        const objectUrl = URL.createObjectURL(file);
        try {
          const defaults =
            preset === "vehicle"
              ? DEFAULT_VEHICLE_STUDIO_OPTIONS
              : DEFAULT_BANNER_STUDIO_OPTIONS;
          const processedBlob = await renderStudioCanvas(objectUrl, defaults);
          await uploadBlobToServer(processedBlob, file.name);
        } finally {
          URL.revokeObjectURL(objectUrl);
        }
      } else {
        const formData = new FormData();
        formData.append("file", file);
        const res = await fetch("/api/admin/upload", {
          method: "POST",
          body: formData,
        });
        const data = (await res.json()) as { url?: string; error?: string };
        if (!res.ok || !data.url) {
          throw new Error(data.error || "Yükleme başarısız.");
        }
        onChange(data.url);
        setJustUploaded(true);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Görsel yüklenemedi.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  function openStudioModal() {
    if (!value) return;
    setStudioOpts(
      preset === "vehicle"
        ? DEFAULT_VEHICLE_STUDIO_OPTIONS
        : DEFAULT_BANNER_STUDIO_OPTIONS
    );
    setStudioSrc(value);
    setStudioPreview(value);
    setStudioOpen(true);
  }

  async function applyStudioEdit() {
    if (!studioSrc) return;
    setUploading(true);
    setError("");
    try {
      const blob = await renderStudioCanvas(studioSrc, studioOpts);
      await uploadBlobToServer(blob, "studio-photo.webp");
      setStudioOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Stüdyo düzenlemesi kaydedilemedi.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="block text-xs font-bold text-zinc-700">{label}</label>
        <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-bold text-zinc-600 select-none">
          <input
            type="checkbox"
            checked={autoStudio}
            onChange={(e) => setAutoStudio(e.target.checked)}
            className="h-3.5 w-3.5 accent-[#FF5F00]"
          />
          <span>Otomatik Stüdyo Oranla (16:10 WebP)</span>
        </label>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex h-20 w-32 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-zinc-200 bg-[#F8FAFC]">
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={value}
              alt="Önizleme"
              className="h-full w-full object-contain p-1"
            />
          ) : (
            <ImageIcon className="h-6 w-6 text-zinc-400" />
          )}
        </div>

        <div className="flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#111317] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#FF5F00]">
              {uploading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Upload className="h-3.5 w-3.5" />
              )}
              <span>{uploading ? "İşleniyor..." : "Fotoğraf Yükle"}</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
                disabled={uploading}
              />
            </label>

            {value && (
              <button
                type="button"
                onClick={openStudioModal}
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs font-bold text-[#111317] transition hover:border-[#FF5F00] hover:text-[#FF5F00]"
              >
                <Wand2 className="h-3.5 w-3.5 text-[#FF5F00]" />
                <span>Fotoğrafı Stüdyoda Düzenle</span>
              </button>
            )}
          </div>

          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="/api/media/... veya https://..."
            className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-800 focus:border-[#FF5F00] focus:outline-none"
          />
          {justUploaded && !error && (
            <p className="text-[11px] font-bold text-[#16A34A]">
              ✓ Fotoğraf yüklendi — siteye yansıması için sağ üstteki &ldquo;Kaydet&rdquo; butonuna basın.
            </p>
          )}
          {error && <p className="text-xs font-semibold text-red-600">{error}</p>}
        </div>
      </div>

      {/* Studio Photo Editor Modal */}
      {studioOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
          <div className="w-full max-w-2xl overflow-hidden rounded-3xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-200 bg-[#111317] px-5 py-4 text-white">
              <div className="flex items-center gap-2">
                <Wand2 className="h-4 w-4 text-[#FF5F00]" />
                <h3 className="text-sm font-extrabold">
                  Araç Fotoğraf Stüdyosu (Otomatik Kart Uyumu)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setStudioOpen(false)}
                className="rounded-lg p-1 text-zinc-400 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-5 p-5 md:grid-cols-12">
              <div className="md:col-span-7">
                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-zinc-200 bg-[#F8FAFC]">
                  {studioPreview && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={studioPreview}
                      alt="Stüdyo Önizleme"
                      className="h-full w-full object-contain"
                    />
                  )}
                </div>
                <p className="mt-2 text-[11px] text-zinc-500">
                  Çıktı otomatik olarak {studioOpts.targetWidth}×
                  {studioOpts.targetHeight}px WebP formatına dönüştürülür; kart
                  düzenini asla bozmaz.
                </p>
              </div>

              <div className="space-y-3 md:col-span-5">
                <div>
                  <label className="text-xs font-bold text-zinc-700">
                    Yerleşim Modu
                  </label>
                  <div className="mt-1 grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setStudioOpts((p) => ({ ...p, fit: "contain" }))
                      }
                      className={`rounded-lg py-1.5 text-xs font-bold ${
                        studioOpts.fit === "contain"
                          ? "bg-[#111317] text-white"
                          : "bg-zinc-100 text-zinc-700"
                      }`}
                    >
                      Kesmeden Sığdır
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setStudioOpts((p) => ({ ...p, fit: "cover" }))
                      }
                      className={`rounded-lg py-1.5 text-xs font-bold ${
                        studioOpts.fit === "cover"
                          ? "bg-[#111317] text-white"
                          : "bg-zinc-100 text-zinc-700"
                      }`}
                    >
                      Tam Doldur
                    </button>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-zinc-700">
                    Stüdyo Arka Planı
                  </label>
                  <div className="mt-1 grid grid-cols-3 gap-1.5">
                    {[
                      { hex: "#F8FAFC", label: "Açık Gri" },
                      { hex: "#FFFFFF", label: "Saf Beyaz" },
                      { hex: "#111317", label: "Koyu" },
                    ].map((bg) => (
                      <button
                        key={bg.hex}
                        type="button"
                        onClick={() =>
                          setStudioOpts((p) => ({ ...p, background: bg.hex }))
                        }
                        className={`rounded-lg border py-1.5 text-[11px] font-bold ${
                          studioOpts.background === bg.hex
                            ? "border-[#FF5F00] bg-orange-50 text-[#FF5F00]"
                            : "border-zinc-200 text-zinc-700"
                        }`}
                      >
                        {bg.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="flex justify-between text-xs font-bold text-zinc-700">
                    <span>Yakınlaştır</span>
                    <span>{Math.round(studioOpts.zoom * 100)}%</span>
                  </label>
                  <input
                    type="range"
                    min="0.7"
                    max="1.6"
                    step="0.05"
                    value={studioOpts.zoom}
                    onChange={(e) =>
                      setStudioOpts((p) => ({
                        ...p,
                        zoom: Number(e.target.value),
                      }))
                    }
                    className="w-full accent-[#FF5F00]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-bold text-zinc-600">
                      Yatay ({studioOpts.offsetX}%)
                    </label>
                    <input
                      type="range"
                      min="-25"
                      max="25"
                      value={studioOpts.offsetX}
                      onChange={(e) =>
                        setStudioOpts((p) => ({
                          ...p,
                          offsetX: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-[#FF5F00]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-zinc-600">
                      Dikey ({studioOpts.offsetY}%)
                    </label>
                    <input
                      type="range"
                      min="-25"
                      max="25"
                      value={studioOpts.offsetY}
                      onChange={(e) =>
                        setStudioOpts((p) => ({
                          ...p,
                          offsetY: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-[#FF5F00]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-bold text-zinc-600">
                      Parlaklık ({studioOpts.brightness}%)
                    </label>
                    <input
                      type="range"
                      min="80"
                      max="130"
                      value={studioOpts.brightness}
                      onChange={(e) =>
                        setStudioOpts((p) => ({
                          ...p,
                          brightness: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-[#FF5F00]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-zinc-600">
                      Kontrast ({studioOpts.contrast}%)
                    </label>
                    <input
                      type="range"
                      min="80"
                      max="130"
                      value={studioOpts.contrast}
                      onChange={(e) =>
                        setStudioOpts((p) => ({
                          ...p,
                          contrast: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-[#FF5F00]"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  disabled={uploading}
                  onClick={applyStudioEdit}
                  className="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#FF5F00] text-xs font-extrabold text-white hover:bg-[#E55300] disabled:opacity-50"
                >
                  {uploading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Check className="h-4 w-4" />
                  )}
                  <span>Düzenlenmiş Fotoğrafı Uygula</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

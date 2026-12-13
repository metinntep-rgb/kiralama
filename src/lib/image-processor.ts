export interface StudioProcessOptions {
  targetWidth: number;
  targetHeight: number;
  fit: "contain" | "cover";
  background: string;
  zoom: number;
  offsetX: number;
  offsetY: number;
  brightness: number;
  contrast: number;
}

export const DEFAULT_VEHICLE_STUDIO_OPTIONS: StudioProcessOptions = {
  targetWidth: 1200,
  targetHeight: 750,
  fit: "contain",
  background: "#FFFFFF",
  zoom: 1,
  offsetX: 0,
  offsetY: 0,
  brightness: 102,
  contrast: 104,
};

export const DEFAULT_BANNER_STUDIO_OPTIONS: StudioProcessOptions = {
  targetWidth: 1280,
  targetHeight: 720,
  fit: "cover",
  background: "#111317",
  zoom: 1,
  offsetX: 0,
  offsetY: 0,
  brightness: 100,
  contrast: 103,
};

export function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Görsel stüdyo için yüklenemedi."));
    img.src = src;
  });
}

export async function renderStudioCanvas(
  sourceUrl: string,
  opts: StudioProcessOptions
): Promise<Blob> {
  const img = await loadImageElement(sourceUrl);
  const canvas = document.createElement("canvas");
  canvas.width = opts.targetWidth;
  canvas.height = opts.targetHeight;

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas context başlatılamadı.");

  // Studio background fill
  ctx.fillStyle = opts.background;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle studio floor shadow for vehicle contain mode
  if (opts.fit === "contain") {
    const grad = ctx.createRadialGradient(
      canvas.width / 2,
      canvas.height * 0.78,
      canvas.width * 0.05,
      canvas.width / 2,
      canvas.height * 0.78,
      canvas.width * 0.38
    );
    grad.addColorStop(0, "rgba(15, 23, 42, 0.14)");
    grad.addColorStop(1, "rgba(15, 23, 42, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, canvas.height * 0.5, canvas.width, canvas.height * 0.5);
  }

  const paddingFactor = opts.fit === "contain" ? 0.9 : 1;
  const scaleBase =
    opts.fit === "contain"
      ? Math.min(
          (canvas.width * paddingFactor) / img.width,
          (canvas.height * paddingFactor) / img.height
        )
      : Math.max(canvas.width / img.width, canvas.height / img.height);

  const scale = scaleBase * opts.zoom;
  const drawW = img.width * scale;
  const drawH = img.height * scale;
  const drawX = (canvas.width - drawW) / 2 + (opts.offsetX / 100) * canvas.width;
  const drawY = (canvas.height - drawH) / 2 + (opts.offsetY / 100) * canvas.height;

  ctx.save();
  ctx.filter = `brightness(${opts.brightness}%) contrast(${opts.contrast}%)`;
  ctx.drawImage(img, drawX, drawY, drawW, drawH);
  ctx.restore();

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) reject(new Error("WebP çıktısı oluşturulamadı."));
        else resolve(blob);
      },
      "image/webp",
      0.88
    );
  });
}

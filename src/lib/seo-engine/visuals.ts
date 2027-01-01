import { GoogleGenAI } from "@google/genai";
import { saveGeneratedMedia } from "@/lib/storage";
import type { SeoCoverStyle } from "@/lib/types";
import {
  buildStyledCoverSvg,
  buildSummaryInfographicSvg,
  type InfographicPayload,
} from "@/lib/seo-engine/visual-svg";

export async function generateAndSaveCoverVisual(params: {
  slug: string;
  title: string;
  category: string;
  focusKeyword?: string;
  style: SeoCoverStyle;
  brandName: string;
  apiKey?: string;
}): Promise<{ url: string; method: "ai-image" | "svg-editorial" }> {
  const apiKey = params.apiKey?.trim();
  if (apiKey && (params.style === "Foto" || params.style === "Editoryal")) {
    try {
      const ai = new GoogleGenAI({ apiKey });
      const styleDesc =
        params.style === "Foto"
          ? "photorealistic editorial automotive photography, golden hour lighting, Gaziantep modern cityscape"
          : "premium modern magazine editorial automotive illustration, crisp lighting, clean composition";
      const prompt = `${styleDesc}. Topic: ${params.focusKeyword || params.title}. No text, no watermark, no logos, clean horizontal 16:9 composition.`;

      const imagenModels = ["imagen-4.0-generate-001", "imagen-3.0-generate-002"];
      for (const model of imagenModels) {
        try {
          const timeoutPromise = new Promise<null>((_, reject) =>
            setTimeout(() => reject(new Error("image-timeout")), 8000)
          );
          const res = await Promise.race([
            ai.models.generateImages({
              model,
              prompt,
              config: {
                numberOfImages: 1,
                aspectRatio: "16:9",
              },
            }),
            timeoutPromise,
          ]);
          const b64 = res?.generatedImages?.[0]?.image?.imageBytes;
          if (b64) {
            const buffer = Buffer.from(b64, "base64");
            const saved = await saveGeneratedMedia(
              `cover-${params.slug}`,
              "image/png",
              buffer
            );
            return { url: saved.url, method: "ai-image" };
          }
        } catch {
          // Try next model or fall back to SVG editorial cover
        }
      }
    } catch {
      // Seamless SVG editorial fallback below
    }
  }

  const svg = buildStyledCoverSvg({
    title: params.title,
    category: params.category,
    focusKeyword: params.focusKeyword,
    style: params.style,
    brandName: params.brandName,
  });
  const saved = await saveGeneratedMedia(
    `cover-${params.slug}`,
    "image/svg+xml",
    Buffer.from(svg, "utf8")
  );
  return { url: saved.url, method: "svg-editorial" };
}

export async function generateAndSaveInfographicVisual(params: {
  slug: string;
  data: InfographicPayload;
}): Promise<{ url: string }> {
  const svg = buildSummaryInfographicSvg(params.data);
  const saved = await saveGeneratedMedia(
    `info-${params.slug}`,
    "image/svg+xml",
    Buffer.from(svg, "utf8")
  );
  return { url: saved.url };
}

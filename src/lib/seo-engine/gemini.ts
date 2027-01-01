import { GoogleGenAI } from "@google/genai";

export const GEMINI_TEXT_MODELS = [
  "gemini-3.8-flash",
  "gemini-3.5-flash-lite",
  "gemini-2.5-flash",
  "gemini-2.5-flash-lite",
] as const;

export function extractJsonPayload(raw: string): string {
  const trimmed = raw.trim();
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenceMatch ? fenceMatch[1].trim() : trimmed;
  if (candidate.startsWith("{") && candidate.endsWith("}")) {
    return candidate;
  }
  const firstBrace = candidate.indexOf("{");
  const lastBrace = candidate.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return candidate.slice(firstBrace, lastBrace + 1);
  }
  return candidate;
}

export async function callGeminiJson<T>(
  apiKey: string,
  prompt: string
): Promise<T> {
  const ai = new GoogleGenAI({ apiKey });
  const errors: string[] = [];

  for (const model of GEMINI_TEXT_MODELS) {
    try {
      const res = await ai.models.generateContent({
        model,
        contents: [prompt],
        config: {
          responseMimeType: "application/json",
        },
      });
      const text = (res.text || "").trim();
      if (!text) {
        errors.push(`${model}: boş yanıt`);
        continue;
      }
      return JSON.parse(extractJsonPayload(text)) as T;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      errors.push(`${model}: ${msg.slice(0, 180)}`);
    }
  }

  throw new Error(
    `Hiçbir Gemini modeli yanıt vermedi. Denenen modeller: ${errors.join(" | ")}`
  );
}

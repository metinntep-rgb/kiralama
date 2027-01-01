import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { isAdminAuthenticated } from "@/lib/auth";
import { getStore } from "@/lib/db";

type AiTask = "blog" | "vehicle" | "announcement" | "campaign" | "general";

export async function POST(request: Request) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      task?: AiTask;
      prompt?: string;
    };

    if (!body.prompt?.trim()) {
      return NextResponse.json(
        { error: "Lütfen yapay zekaya ne yazmasını istediğinizi girin." },
        { status: 400 }
      );
    }

    const store = await getStore();
    const apiKey =
      store.settings.geminiApiKey?.trim() || process.env.GEMINI_API_KEY?.trim();

    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            "Gemini API anahtarı tanımlı değil. Google AI Studio (aistudio.google.com) üzerinden alacağınız API anahtarını Ayarlar sekmesine ekleyebilirsiniz.",
        },
        { status: 400 }
      );
    }

    const taskInstructions: Record<AiTask, string> = {
      blog: "Gaziantep araç kiralama, Gaziantep oto kiralama ve Gaziantep Havalimanı (GZT) SEO & GEO anahtar kelimelerine doğal şekilde odaklanan, okunaklı ve kurumsal bir Türkçe blog/haber yazısı üret. Çıktıda Başlık, Özet (1-2 cümle), SEO Açıklaması (max 155 karakter) ve İçerik bölümlerini net başlıklarla ver.",
      vehicle:
        "Verilen araç için Gaziantep araç kiralama müşterilerine güven veren, yakıt/bagaj/konfor vurgulu, 2-3 cümlelik akıcı bir araç açıklaması ve 4 maddelik özellik listesi yaz.",
      announcement:
        "Ana sayfa üst duyuru bandı veya kampanya kutusu için dikkat çekici, kısa (max 110 karakter), harekete geçirici Türkçe duyuru metni öner.",
      campaign:
        "Öztürk Rent A Car Gaziantep için kısa ve ikna edici kampanya başlığı, alt başlık ve 2 cümlelik açıklama yaz (online ödeme yok, WhatsApp/telefon ile rezervasyon vurgusuyla).",
      general:
        "Öztürk Rent A Car Gaziantep yöneticisine içerik düzenleme, SEO/GEO iyileştirme veya müşteri metinleri konusunda yardımcı ol.",
    };

    const ai = new GoogleGenAI({ apiKey });
    const fullPrompt = `Sen Öztürk Rent A Car (Gaziantep, 2012'den beri hizmet veren kurumsal araç kiralama firması) için çalışan SEO ve içerik editörüsün. Sitede online kredi kartı ödemesi alınmaz; rezervasyonlar WhatsApp (0549 826 27 27) ve telefon ile yapılır.\n\nGörev Türü: ${taskInstructions[body.task || "general"]}\n\nKullanıcı İsteği:\n${body.prompt.trim()}`;

    const candidateModels = [
      "gemini-3.8-flash",
      "gemini-3.5-flash-lite",
      "gemini-2.5-flash",
      "gemini-2.5-flash-lite",
    ];
    let responseText = "";
    let lastError: unknown = null;

    for (const model of candidateModels) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: [fullPrompt],
        });
        responseText = response.text || "";
        break;
      } catch (modelErr) {
        lastError = modelErr;
      }
    }

    if (!responseText && lastError) {
      throw lastError;
    }

    return NextResponse.json({
      text: responseText || "Yanıt oluşturulamadı.",
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? `Gemini AI hatası: ${err.message}`
            : "Yapay zeka yanıtı alınamadı.",
      },
      { status: 500 }
    );
  }
}

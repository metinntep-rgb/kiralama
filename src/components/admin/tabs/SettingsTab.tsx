"use client";

import { Save } from "lucide-react";
import type { SiteSettings } from "@/lib/types";
import { ImageUploadField } from "@/components/admin/ImageUploadField";

interface SettingsTabProps {
  settings: SiteSettings;
  saving: boolean;
  onChange: (next: SiteSettings) => void;
  onSave: () => void;
}

const CONTACT_FIELDS: Array<[keyof SiteSettings, string]> = [
  ["companyName", "Firma Adı"],
  ["legalEntityName", "Resmi Ticari Unvan (Yasal Metinler)"],
  ["taxOfficeAndNo", "Vergi Dairesi / No"],
  ["mersisOrTradeNo", "Ticaret Sicil / MERSİS"],
  ["phoneDisplay", "Görünen Telefon"],
  ["phoneRaw", "Telefon (Rakamlar)"],
  ["whatsappNumber", "WhatsApp Numarası"],
  ["email", "E-posta"],
  ["workingHours", "Çalışma Saatleri"],
  ["address", "Açık Adres"],
  ["googleMapsUrl", "Google Maps Profil Linki"],
];

export function SettingsTab({
  settings,
  saving,
  onChange,
  onSave,
}: SettingsTabProps) {
  function patch(partial: Partial<SiteSettings>) {
    onChange({ ...settings, ...partial });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white p-5">
        <div>
          <h2 className="text-lg font-extrabold text-[#111317]">
            Genel Site, İletişim &amp; API Ayarları
          </h2>
        </div>
        <button
          type="button"
          disabled={saving}
          onClick={onSave}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF5F00] px-5 py-2.5 text-xs font-extrabold text-white"
        >
          <Save className="h-4 w-4" />
          <span>Ayarları Kaydet</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs">
          <h3 className="text-base font-extrabold text-[#111317]">
            Kurumsal &amp; İletişim
          </h3>
          {CONTACT_FIELDS.map(([field, label]) => (
            <div key={field}>
              <label className="block text-xs font-bold text-zinc-600">
                {label}
              </label>
              <input
                type="text"
                value={String(settings[field] ?? "")}
                onChange={(e) => patch({ [field]: e.target.value })}
                className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
              />
            </div>
          ))}
        </div>

        <div className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs">
          <h3 className="text-base font-extrabold text-[#111317]">
            Hero &amp; Yapay Zeka / Google API
          </h3>
          <div>
            <label className="block text-xs font-bold text-zinc-600">
              Ana Sayfa Başlık (H1)
            </label>
            <input
              type="text"
              value={settings.heroTitle}
              onChange={(e) => patch({ heroTitle: e.target.value })}
              className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm font-bold"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-zinc-600">
              Ana Sayfa Alt Açıklama
            </label>
            <textarea
              rows={3}
              value={settings.heroSubtitle}
              onChange={(e) => patch({ heroSubtitle: e.target.value })}
              className="mt-1 w-full rounded-xl border border-zinc-200 p-3 text-xs"
            />
          </div>
          <ImageUploadField
            label="Hero Arka Plan Görseli"
            value={settings.heroImage}
            preset="banner"
            onChange={(url) => patch({ heroImage: url })}
          />

          <div className="border-t border-zinc-100 pt-4">
            <label className="block text-xs font-bold text-zinc-700">
              Ön Ödemesiz Rezervasyon Başlığı (Araç Detay Kutusu)
            </label>
            <input
              type="text"
              value={settings.noPrepaymentTitle}
              onChange={(e) => patch({ noPrepaymentTitle: e.target.value })}
              className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs font-bold"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-zinc-700">
              Ön Ödemesiz Rezervasyon Açıklaması (Araç Detay Kutusu)
            </label>
            <textarea
              rows={3}
              value={settings.noPrepaymentText}
              onChange={(e) => patch({ noPrepaymentText: e.target.value })}
              className="mt-1 w-full rounded-xl border border-zinc-200 p-2.5 text-xs"
            />
          </div>

          <div className="border-t border-zinc-100 pt-4">
            <label className="block text-xs font-bold text-zinc-700">
              Google Analytics 4 Ölçüm Kimliği (GA4)
            </label>
            <input
              type="text"
              value={settings.ga4MeasurementId}
              onChange={(e) => patch({ ga4MeasurementId: e.target.value })}
              placeholder="G-XXXXXXXXXX"
              className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-bold text-zinc-700">
                Google Ads Etiket ID
              </label>
              <input
                type="text"
                value={settings.googleAdsId ?? ""}
                onChange={(e) => patch({ googleAdsId: e.target.value })}
                placeholder="AW-11455793874"
                className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-700">
                Ads WhatsApp Dönüşüm
              </label>
              <input
                type="text"
                value={settings.googleAdsWhatsappSendTo ?? ""}
                onChange={(e) =>
                  patch({ googleAdsWhatsappSendTo: e.target.value })
                }
                placeholder="AW-XXXX/LABEL"
                className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-700">
                Ads Telefon Dönüşüm
              </label>
              <input
                type="text"
                value={settings.googleAdsPhoneSendTo ?? ""}
                onChange={(e) =>
                  patch({ googleAdsPhoneSendTo: e.target.value })
                }
                placeholder="AW-XXXX/LABEL"
                className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-zinc-700">
              Google Search Console Doğrulama Kodu
            </label>
            <input
              type="text"
              value={settings.googleSiteVerification}
              onChange={(e) => patch({ googleSiteVerification: e.target.value })}
              placeholder="google-site-verification content kodu"
              className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs"
            />
          </div>

          <div className="border-t border-zinc-100 pt-4">
            <label className="block text-xs font-bold text-zinc-700">
              Gemini API Key (Google AI Studio)
            </label>
            <input
              type="password"
              value={settings.geminiApiKey}
              onChange={(e) => patch({ geminiApiKey: e.target.value })}
              placeholder="AIza..."
              className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-zinc-700">
              Google Places API Key
            </label>
            <input
              type="password"
              value={settings.googlePlacesApiKey}
              onChange={(e) => patch({ googlePlacesApiKey: e.target.value })}
              placeholder="AIza..."
              className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-zinc-700">
              Google Place ID
            </label>
            <input
              type="text"
              value={settings.googlePlaceId}
              onChange={(e) => patch({ googlePlaceId: e.target.value })}
              placeholder="ChIJ..."
              className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs"
            />
          </div>

          <div className="space-y-3 border-t border-zinc-100 pt-4">
            <div>
              <h4 className="text-xs font-extrabold text-[#111317]">
                SEO Otopilot &amp; Harici Sıralama API (Opsiyonel)
              </h4>
              <p className="mt-0.5 text-[11px] text-zinc-500">
                Bu alanlar boş olsa da SEO Otopilot dahili tarayıcı ve Gemini
                API ile hemen çalışır. Canlı Google sıralaması ve Search Console
                senkronizasyonu için isteğe bağlı ekleyebilirsiniz.
              </p>
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-700">
                Serper API Key (serper.dev — Canlı Google Sıralaması)
              </label>
              <input
                type="password"
                value={settings.serperApiKey ?? ""}
                onChange={(e) => patch({ serperApiKey: e.target.value })}
                placeholder="Opsiyonel API anahtarı"
                className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-700">
                Google Search Console Site URL
              </label>
              <input
                type="text"
                value={settings.gscSiteUrl ?? ""}
                onChange={(e) => patch({ gscSiteUrl: e.target.value })}
                placeholder="sc-domain:ozturkrentacar.com veya https://www.ozturkrentacar.com/"
                className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-700">
                Google Search Console Access Token
              </label>
              <input
                type="password"
                value={settings.gscAccessToken ?? ""}
                onChange={(e) => patch({ gscAccessToken: e.target.value })}
                placeholder="Opsiyonel OAuth Bearer Token"
                className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-700">
                Telegram Bot Token (Opsiyonel Otopilot Bildirim)
              </label>
              <input
                type="password"
                value={settings.telegramBotToken ?? ""}
                onChange={(e) => patch({ telegramBotToken: e.target.value })}
                placeholder="123456:ABC-DEF..."
                className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-700">
                SEO Webhook İmza Sırrı / HMAC Secret (Opsiyonel)
              </label>
              <input
                type="password"
                value={settings.seoWebhookSecret ?? ""}
                onChange={(e) => patch({ seoWebhookSecret: e.target.value })}
                placeholder="Harici site / Zapier imza anahtarı"
                className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

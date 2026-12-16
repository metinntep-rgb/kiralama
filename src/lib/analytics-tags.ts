export const DEFAULT_GOOGLE_ADS_ID = "AW-11455793874";
export const DEFAULT_GOOGLE_ADS_WHATSAPP_SEND_TO =
  "AW-11455793874/9fUSCPej4M0dENKVxtYq";
export const DEFAULT_GOOGLE_ADS_PHONE_SEND_TO =
  "AW-11455793874/mJW7CPqj4M0dENKVxtYq";

export function sanitizeGa4Id(value?: string | null): string {
  const trimmed = value?.trim() ?? "";
  return /^G-[A-Z0-9]{4,20}$/i.test(trimmed) ? trimmed : "";
}

export function sanitizeGoogleAdsId(value?: string | null): string {
  const trimmed = value?.trim() ?? "";
  return /^AW-[0-9]{6,15}$/i.test(trimmed) ? trimmed : "";
}

export function sanitizeGoogleAdsSendTo(value?: string | null): string {
  const trimmed = value?.trim() ?? "";
  return /^AW-[0-9]{6,15}\/[A-Za-z0-9_-]{8,40}$/i.test(trimmed) ? trimmed : "";
}

export type LeadLinkType = "whatsapp" | "phone" | null;

export function classifyLeadHref(href?: string | null): LeadLinkType {
  if (!href) return null;
  const normalized = href.trim().toLowerCase();
  if (normalized.startsWith("tel:")) return "phone";
  if (
    normalized.startsWith("https://wa.me/") ||
    normalized.startsWith("https://api.whatsapp.com/") ||
    normalized.startsWith("whatsapp:")
  ) {
    return "whatsapp";
  }
  return null;
}

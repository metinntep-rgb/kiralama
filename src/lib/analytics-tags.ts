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

const EXCLUDED_ANALYTICS_PREFIXES = [
  "/panel",
  "/api",
  "/_next",
  "/tema",
  "/wp-",
  "/cgi-bin",
  "/.well-known",
];

const STATIC_ASSET_EXT_RE =
  /\.(png|jpe?g|webp|gif|svg|ico|css|js|mjs|map|xmlk?|txt|php|pdf|woff2?|ttf|eot|json|zip|rar|gz)$/i;

export function isTrackableAnalyticsPath(path?: string | null): boolean {
  if (!path) return false;
  const trimmed = path.trim();
  if (!trimmed || !trimmed.startsWith("/")) return false;
  const clean = trimmed.split(/[?#]/)[0].toLowerCase();
  if (!clean.startsWith("/")) return false;
  if (EXCLUDED_ANALYTICS_PREFIXES.some((prefix) => clean.startsWith(prefix))) {
    return false;
  }
  if (STATIC_ASSET_EXT_RE.test(clean)) return false;
  return true;
}

export function detectReadableReferrer(
  referrer?: string | null,
  currentHost?: string | null,
  search?: string | null
): string {
  try {
    if (search) {
      const params = new URLSearchParams(
        search.startsWith("?") ? search.slice(1) : search
      );
      if (
        params.has("gclid") ||
        params.has("gbraid") ||
        params.has("wbraid")
      ) {
        return "Google Ads";
      }
      const utmSource = params.get("utm_source")?.toLowerCase() ?? "";
      const utmMedium = params.get("utm_medium")?.toLowerCase() ?? "";
      if (
        utmSource === "google" &&
        (utmMedium === "cpc" || utmMedium === "paid" || utmMedium === "ppc")
      ) {
        return "Google Ads";
      }
    }

    if (!referrer) return "Doğrudan";
    const url = new URL(referrer);
    if (currentHost && url.hostname === currentHost) return "Site İçi";
    if (url.hostname.includes("google.")) return "Google Arama";
    if (url.hostname.includes("instagram.")) return "Instagram";
    if (url.hostname.includes("facebook.")) return "Facebook";
    if (url.hostname.includes("whatsapp.") || url.hostname.includes("wa.me")) {
      return "WhatsApp";
    }
    return url.hostname;
  } catch {
    return "Doğrudan";
  }
}

import type { BlogPost, Vehicle } from "../types.ts";

const IGNORED_PATH_PATTERNS = [
  /\.php(\/|$)/i,
  /\.env(\/|$)/i,
  /wp-admin/i,
  /wp-login/i,
  /wp-content/i,
  /xmlrpc/i,
  /phpmyadmin/i,
  /\.git/i,
  /cgi-bin/i,
  /\/\.well-known\//i,
];

const STATIC_EXT_REGEX =
  /\.(png|jpe?g|webp|avif|gif|svg|ico|css|js|mjs|map|woff2?|ttf|eot|txt|xml|json|pdf|zip)$/i;

export function normalizeRoutePath(raw: string): string {
  const withoutHash = raw.split("#")[0] || "";
  const withoutQuery = withoutHash.split("?")[0] || "";
  let cleaned = withoutQuery.trim().toLowerCase();
  if (!cleaned) return "/";
  if (!cleaned.startsWith("/")) cleaned = `/${cleaned}`;
  cleaned = cleaned.replace(/\/+/g, "/");
  if (cleaned.length > 1 && cleaned.endsWith("/")) {
    cleaned = cleaned.slice(0, -1);
  }
  return cleaned;
}

export function isTrackable404Path(raw: string): boolean {
  const path = normalizeRoutePath(raw);
  if (!path || path === "/") return false;
  if (
    path.startsWith("/api/") ||
    path === "/api" ||
    path.startsWith("/_next/") ||
    path.startsWith("/panel")
  ) {
    return false;
  }
  if (STATIC_EXT_REGEX.test(path)) return false;
  if (IGNORED_PATH_PATTERNS.some((re) => re.test(path))) return false;
  return true;
}

export function validateRedirectRule(
  fromRaw: string,
  toRaw: string
):
  | { ok: true; fromPath: string; toPath: string }
  | { ok: false; error: string } {
  const fromTrim = fromRaw.trim();
  const toTrim = toRaw.trim();

  if (!fromTrim || !toTrim) {
    return {
      ok: false,
      error: "Kaynak ve hedef URL yolları zorunludur.",
    };
  }

  // Prevent open redirects
  if (toTrim.startsWith("//") || /^[a-z][a-z0-9+.-]*:/i.test(toTrim)) {
    return {
      ok: false,
      error:
        "Hedef URL yalnızca site içi göreceli yol olmalıdır (ör. /arac-filosu).",
    };
  }

  const fromPath = normalizeRoutePath(fromTrim);
  const toPath = normalizeRoutePath(toTrim);

  if (
    fromPath === "/" ||
    fromPath === "/panel" ||
    fromPath.startsWith("/panel/") ||
    fromPath.startsWith("/api/") ||
    fromPath.startsWith("/_next/")
  ) {
    return {
      ok: false,
      error: "Ana sayfa, /panel, /api ve /_next yolları yönlendirilemez.",
    };
  }

  if (fromPath === toPath) {
    return {
      ok: false,
      error: "Kaynak ve hedef yol aynı olamaz (sonsuz döngü).",
    };
  }

  return { ok: true, fromPath, toPath };
}

function tokenizePath(p: string): string[] {
  return normalizeRoutePath(p)
    .replace(/\.html?$/i, "")
    .replace(/[^a-z0-9çğıöşü]+/gi, " ")
    .toLowerCase()
    .split(/\s+/)
    .filter((t) => t.length >= 2);
}

export function suggestRedirectTarget(
  missingPath: string,
  vehicles: Array<Pick<Vehicle, "slug" | "name" | "brand">>,
  posts: Array<Pick<BlogPost, "slug" | "title" | "isPublished">>
): string {
  const norm = normalizeRoutePath(missingPath);
  const tokens = tokenizePath(norm);

  if (tokens.some((t) => t.includes("havaliman") || t === "gzt" || t.includes("airport"))) {
    return "/gaziantep-havalimani-arac-kiralama";
  }
  if (tokens.some((t) => t.includes("transfer") || t.includes("drop") || t.includes("vip"))) {
    return "/transfer";
  }
  if (tokens.some((t) => t.includes("hesap") || t.includes("rota") || t.includes("yakit"))) {
    return "/rota-ve-maliyet-hesaplayici";
  }
  if (tokens.some((t) => t.includes("kampanya") || t.includes("firsat") || t.includes("indirim"))) {
    return "/kampanyalar";
  }
  if (tokens.some((t) => t.includes("iletisim") || t.includes("contact") || t.includes("adres"))) {
    return "/iletisim";
  }
  if (tokens.some((t) => t.includes("hakkimizda") || t.includes("kurumsal") || t.includes("about"))) {
    return "/hakkimizda";
  }
  if (tokens.some((t) => t.includes("kosul") || t.includes("sart") || t.includes("ehliyet"))) {
    return "/kiralama-kosullari";
  }
  if (tokens.some((t) => t.includes("kasko") || t.includes("sigorta"))) {
    return "/sigorta-ve-kasko-kosullari";
  }

  // Match against active vehicles
  for (const v of vehicles) {
    const vTokens = tokenizePath(`${v.slug} ${v.name}`);
    const overlap = tokens.filter((t) => vTokens.includes(t)).length;
    if (overlap >= 2 || (v.brand && tokens.includes(v.brand.toLowerCase()) && overlap >= 1)) {
      return `/arac/${v.slug}`;
    }
  }

  // Match against published blog posts
  for (const p of posts.filter((x) => x.isPublished)) {
    const pTokens = tokenizePath(p.slug);
    const overlap = tokens.filter((t) => pTokens.includes(t)).length;
    if (overlap >= 2) {
      return `/blog/${p.slug}`;
    }
  }

  if (tokens.some((t) => t.includes("blog") || t.includes("haber") || t.includes("rehber"))) {
    return "/blog";
  }

  return "/arac-filosu";
}

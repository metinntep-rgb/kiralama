import type { SeoCoverStyle } from "../types.ts";

export function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function wrapSvgLines(
  text: string,
  maxCharsPerLine: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxCharsPerLine) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (lines.length < maxLines && current) {
    lines.push(current);
  }
  if (lines.length === maxLines) {
    const usedWords = lines.join(" ").split(/\s+/).length;
    if (usedWords < words.length) {
      lines[maxLines - 1] = `${lines[maxLines - 1].slice(0, Math.max(4, maxCharsPerLine - 3))}...`;
    }
  }
  return lines;
}

interface CoverPalette {
  bg1: string;
  bg2: string;
  accent: string;
  accent2: string;
  text: string;
  muted: string;
  cardBg: string;
}

const STYLE_PALETTES: Record<SeoCoverStyle, CoverPalette> = {
  Editoryal: {
    bg1: "#0F1115",
    bg2: "#1C1F26",
    accent: "#FF5F00",
    accent2: "#FFA24D",
    text: "#FFFFFF",
    muted: "#A1A1AA",
    cardBg: "rgba(255,255,255,0.06)",
  },
  Foto: {
    bg1: "#14181F",
    bg2: "#263142",
    accent: "#FF5F00",
    accent2: "#38BDF8",
    text: "#FFFFFF",
    muted: "#CBD5E1",
    cardBg: "rgba(255,255,255,0.08)",
  },
  İnfografik: {
    bg1: "#0B192C",
    bg2: "#1E3A5F",
    accent: "#FF6B1A",
    accent2: "#22C55E",
    text: "#FFFFFF",
    muted: "#BFDBFE",
    cardBg: "rgba(255,255,255,0.09)",
  },
  Vektör: {
    bg1: "#18181B",
    bg2: "#3F1E10",
    accent: "#FF5F00",
    accent2: "#FACC15",
    text: "#FFFFFF",
    muted: "#E4E4E7",
    cardBg: "rgba(255,255,255,0.07)",
  },
  Minimal: {
    bg1: "#F8FAFC",
    bg2: "#EEF2F6",
    accent: "#C44200",
    accent2: "#111317",
    text: "#111317",
    muted: "#52525B",
    cardBg: "#FFFFFF",
  },
};

export function buildStyledCoverSvg(params: {
  title: string;
  category: string;
  focusKeyword?: string;
  style: SeoCoverStyle;
  brandName: string;
}): string {
  const palette = STYLE_PALETTES[params.style] || STYLE_PALETTES.Editoryal;
  const titleLines = wrapSvgLines(params.title, 30, 3);
  const badgeText = escapeXml((params.category || "SEO Rehberi").toUpperCase());
  const kwText = params.focusKeyword
    ? escapeXml(params.focusKeyword.slice(0, 44))
    : escapeXml(params.style);
  const brand = escapeXml(params.brandName || "Öztürk Rent A Car");
  const isLight = params.style === "Minimal";

  const titleSvg = titleLines
    .map(
      (line, idx) =>
        `<text x="80" y="${262 + idx * 62}" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="48" font-weight="800" fill="${palette.text}" letter-spacing="-1">${escapeXml(line)}</text>`
    )
    .join("\n  ");

  const decoGraphic = isLight
    ? `
  <rect x="860" y="95" width="260" height="440" rx="28" fill="#111317" />
  <circle cx="990" cy="240" r="78" fill="#FF5F00" opacity="0.92" />
  <rect x="910" y="360" width="160" height="14" rx="7" fill="#FFFFFF" opacity="0.85" />
  <rect x="910" y="392" width="110" height="12" rx="6" fill="#A1A1AA" opacity="0.7" />
  <rect x="910" y="422" width="140" height="12" rx="6" fill="#FF5F00" opacity="0.8" />`
    : `
  <circle cx="1030" cy="180" r="240" fill="${palette.accent}" opacity="0.18" />
  <circle cx="950" cy="480" r="180" fill="${palette.accent2}" opacity="0.12" />
  <path d="M840 430 Q950 280 1120 350 L1180 540 L840 540 Z" fill="${palette.cardBg}" stroke="${palette.accent}" stroke-opacity="0.35" stroke-width="2" />
  <g transform="translate(880, 150)">
    <rect width="230" height="145" rx="22" fill="${palette.cardBg}" stroke="rgba(255,255,255,0.14)" />
    <circle cx="38" cy="42" r="14" fill="${palette.accent}" />
    <rect x="66" y="32" width="120" height="10" rx="5" fill="${palette.text}" opacity="0.85" />
    <rect x="66" y="50" width="84" height="8" rx="4" fill="${palette.muted}" opacity="0.6" />
    <path d="M28 112 L72 90 L118 102 L162 72 L202 82" fill="none" stroke="${palette.accent2}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" />
    <circle cx="162" cy="72" r="6" fill="${palette.accent}" />
  </g>`;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" role="img" aria-label="${escapeXml(params.title)}">
  <defs>
    <linearGradient id="bgGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${palette.bg1}" />
      <stop offset="100%" stop-color="${palette.bg2}" />
    </linearGradient>
    <linearGradient id="accentBar" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${palette.accent}" />
      <stop offset="100%" stop-color="${palette.accent2}" />
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bgGrad)" />
  <rect x="0" y="0" width="1200" height="10" fill="url(#accentBar)" />
  ${decoGraphic}
  <rect x="80" y="135" width="248" height="40" rx="20" fill="${palette.accent}" />
  <text x="204" y="161" text-anchor="middle" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="14" font-weight="800" fill="#FFFFFF" letter-spacing="1.2">${badgeText.slice(0, 22)}</text>
  ${titleSvg}
  <rect x="80" y="485" width="740" height="1" fill="${isLight ? "#CBD5E1" : "rgba(255,255,255,0.16)"}" />
  <text x="80" y="534" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="22" font-weight="800" fill="${palette.text}">${brand}</text>
  <text x="80" y="564" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="16" font-weight="600" fill="${palette.muted}">${kwText} · ${escapeXml(params.style)} Kapak</text>
</svg>`;
}

export interface InfographicPayload {
  headline: string;
  badge?: string;
  stats: Array<{ label: string; value: string }>;
  steps: Array<{ title: string; detail: string }>;
  takeaway: string;
  brandName: string;
  phoneDisplay?: string;
}

export function buildSummaryInfographicSvg(data: InfographicPayload): string {
  const headlineLines = wrapSvgLines(data.headline, 44, 2);
  const badge = escapeXml((data.badge || "ÖZET İNFOGRAFİK").toUpperCase());
  const stats = data.stats.slice(0, 3);
  const steps = data.steps.slice(0, 4);
  const takeawayLines = wrapSvgLines(data.takeaway, 82, 2);
  const brand = escapeXml(data.brandName || "Öztürk Rent A Car");
  const phone = escapeXml(data.phoneDisplay || "0549 826 27 27");

  const headlineSvg = headlineLines
    .map(
      (line, idx) =>
        `<text x="64" y="${122 + idx * 42}" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="33" font-weight="800" fill="#FFFFFF">${escapeXml(line)}</text>`
    )
    .join("\n  ");

  const statWidth = 336;
  const statGap = 32;
  const statsSvg = stats
    .map((st, idx) => {
      const x = 64 + idx * (statWidth + statGap);
      return `
  <g transform="translate(${x}, 212)">
    <rect width="${statWidth}" height="114" rx="18" fill="#FFFFFF" stroke="#E4E4E7" stroke-width="1.5" />
    <rect x="0" y="0" width="8" height="114" rx="4" fill="#FF5F00" />
    <text x="28" y="48" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="30" font-weight="900" fill="#111317">${escapeXml(st.value.slice(0, 18))}</text>
    <text x="28" y="80" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="15" font-weight="600" fill="#52525B">${escapeXml(st.label.slice(0, 32))}</text>
  </g>`;
    })
    .join("\n");

  const stepCardW = 520;
  const stepCardH = 120;
  const stepsSvg = steps
    .map((step, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 64 + col * (stepCardW + 32);
      const y = 358 + row * (stepCardH + 22);
      const detailLines = wrapSvgLines(step.detail, 50, 2);
      return `
  <g transform="translate(${x}, ${y})">
    <rect width="${stepCardW}" height="${stepCardH}" rx="18" fill="#FFFFFF" stroke="#E4E4E7" stroke-width="1.5" />
    <circle cx="42" cy="60" r="22" fill="#FFF7ED" stroke="#FF5F00" stroke-width="2" />
    <text x="42" y="67" text-anchor="middle" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="18" font-weight="900" fill="#C44200">${idx + 1}</text>
    <text x="82" y="44" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="18" font-weight="800" fill="#111317">${escapeXml(step.title.slice(0, 42))}</text>
    ${detailLines
      .map(
        (dl, lIdx) =>
          `<text x="82" y="${72 + lIdx * 22}" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="14" font-weight="500" fill="#52525B">${escapeXml(dl)}</text>`
      )
      .join("\n    ")}
  </g>`;
    })
    .join("\n");

  const takeawaySvg = takeawayLines
    .map(
      (line, idx) =>
        `<text x="90" y="${668 + idx * 24}" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="16" font-weight="700" fill="#111317">${escapeXml(line)}</text>`
    )
    .join("\n  ");

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="780" viewBox="0 0 1200 780" role="img" aria-label="${escapeXml(data.headline)}">
  <rect width="1200" height="780" fill="#F6F7F9" />
  <rect width="1200" height="190" fill="#111317" />
  <rect width="1200" height="8" fill="#FF5F00" />
  <rect x="64" y="34" width="210" height="32" rx="16" fill="#FF5F00" />
  <text x="169" y="55" text-anchor="middle" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="13" font-weight="800" fill="#FFFFFF" letter-spacing="1.1">${badge.slice(0, 22)}</text>
  ${headlineSvg}
  ${statsSvg}
  ${stepsSvg}
  <rect x="64" y="632" width="1072" height="82" rx="18" fill="#FFF7ED" stroke="#FDBA74" stroke-width="1.5" />
  <rect x="64" y="632" width="8" height="82" rx="4" fill="#FF5F00" />
  ${takeawaySvg}
  <text x="64" y="750" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="15" font-weight="800" fill="#111317">${brand}</text>
  <text x="1136" y="750" text-anchor="end" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="15" font-weight="700" fill="#C44200">WhatsApp &amp; Destek: ${phone}</text>
</svg>`;
}

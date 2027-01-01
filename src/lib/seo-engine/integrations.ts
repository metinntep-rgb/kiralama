import type { SeoGscQueryRow, SeoGscSnapshot } from "@/lib/types";

export interface SerperRankResult {
  position: number | null;
  topCompetitor?: string;
  peopleAlsoAsk: string[];
  topResults: Array<{ title: string; link: string; position: number }>;
}

export async function checkKeywordRankWithSerper(params: {
  keyword: string;
  targetDomain: string;
  apiKey: string;
  language?: string;
}): Promise<SerperRankResult> {
  const gl = params.language === "en" ? "us" : params.language === "de" ? "de" : "tr";
  const hl = params.language || "tr";

  const res = await fetch("https://google.serper.dev/search", {
    method: "POST",
    headers: {
      "X-API-KEY": params.apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      q: params.keyword,
      gl,
      hl,
      num: 30,
    }),
    signal: AbortSignal.timeout(10000),
  });

  if (!res.ok) {
    throw new Error(`Serper API hatası (${res.status}). API anahtarınızı kontrol edin.`);
  }

  const data = (await res.json()) as {
    organic?: Array<{ title?: string; link?: string; position?: number }>;
    peopleAlsoAsk?: Array<{ question?: string }>;
  };

  const normalizedDomain = params.targetDomain
    .replace(/^https?:\/\//i, "")
    .replace(/^www\./i, "")
    .replace(/\/.*$/, "")
    .toLowerCase();

  const organic = data.organic || [];
  let foundPos: number | null = null;
  let topCompetitor: string | undefined;

  const topResults = organic.slice(0, 10).map((item, idx) => ({
    title: item.title || "",
    link: item.link || "",
    position: item.position || idx + 1,
  }));

  for (let i = 0; i < organic.length; i++) {
    const item = organic[i];
    const link = (item.link || "").toLowerCase();
    const pos = item.position || i + 1;
    if (link.includes(normalizedDomain)) {
      if (foundPos === null) foundPos = pos;
    } else if (!topCompetitor) {
      try {
        topCompetitor = new URL(item.link || "").hostname.replace(/^www\./i, "");
      } catch {
        // ignore invalid link
      }
    }
  }

  const peopleAlsoAsk = (data.peopleAlsoAsk || [])
    .map((p) => (p.question || "").trim())
    .filter(Boolean)
    .slice(0, 6);

  return {
    position: foundPos,
    topCompetitor,
    peopleAlsoAsk,
    topResults,
  };
}

export async function syncGoogleSearchConsole(params: {
  siteUrl: string;
  accessToken: string;
}): Promise<SeoGscSnapshot> {
  const endDate = new Date();
  endDate.setDate(endDate.getDate() - 2);
  const startDate = new Date(endDate);
  startDate.setDate(startDate.getDate() - 27);

  const fmt = (d: Date) => d.toISOString().slice(0, 10);
  const startStr = fmt(startDate);
  const endStr = fmt(endDate);

  const endpoint = `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(params.siteUrl.trim())}/searchAnalytics/query`;

  const [totalsRes, queriesRes] = await Promise.all([
    fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${params.accessToken.trim()}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        startDate: startStr,
        endDate: endStr,
      }),
      signal: AbortSignal.timeout(10000),
    }),
    fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${params.accessToken.trim()}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        startDate: startStr,
        endDate: endStr,
        dimensions: ["query"],
        rowLimit: 15,
      }),
      signal: AbortSignal.timeout(10000),
    }),
  ]);

  if (!totalsRes.ok) {
    throw new Error(
      `Google Search Console API hatası (${totalsRes.status}). Site URL ve Access Token bilgilerini kontrol edin.`
    );
  }

  const totalsData = (await totalsRes.json()) as {
    rows?: Array<{
      clicks?: number;
      impressions?: number;
      ctr?: number;
      position?: number;
    }>;
  };
  const queriesData = queriesRes.ok
    ? ((await queriesRes.json()) as {
        rows?: Array<{
          keys?: string[];
          clicks?: number;
          impressions?: number;
          ctr?: number;
          position?: number;
        }>;
      })
    : { rows: [] };

  const totalRow = totalsData.rows?.[0] || {};
  const topQueries: SeoGscQueryRow[] = (queriesData.rows || []).map((r) => ({
    query: r.keys?.[0] || "",
    clicks: Math.round(r.clicks || 0),
    impressions: Math.round(r.impressions || 0),
    ctr: Number(((r.ctr || 0) * 100).toFixed(2)),
    position: Number((r.position || 0).toFixed(1)),
  }));

  return {
    syncedAt: new Date().toISOString(),
    dateRangeLabel: `${startStr} – ${endStr}`,
    clicks: Math.round(totalRow.clicks || 0),
    impressions: Math.round(totalRow.impressions || 0),
    ctr: Number(((totalRow.ctr || 0) * 100).toFixed(2)),
    position: Number((totalRow.position || 0).toFixed(1)),
    topQueries,
  };
}

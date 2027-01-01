import crypto from "node:crypto";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { cache } from "react";
import postgres from "postgres";
import { INITIAL_STORE } from "@/lib/db/seed";
import { toPublicSettings } from "@/lib/security-helpers";
export { toPublicSettings };
import type {
  AnalyticsStore,
  CollectionKey,
  LegalPageKey,
  PageKey,
  PublicSiteStore,
  SeoAutopilotStore,
  SiteSettings,
  SiteStore,
} from "@/lib/types";

const IS_VERCEL = Boolean(process.env.VERCEL);
const DATA_DIR = IS_VERCEL
  ? path.join(os.tmpdir(), "ozturk-data")
  : path.join(process.cwd(), "data");
const STORE_PATH = path.join(DATA_DIR, "runtime-store.json");

let sqlClient: postgres.Sql | null = null;
let pgInitialized = false;
let memoryStore: SiteStore | null = null;
let localWriteChain: Promise<void> = Promise.resolve();

function getSql(): postgres.Sql | null {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) return null;
  if (!sqlClient) {
    sqlClient = postgres(url, {
      ssl: url.includes("localhost") || url.includes("127.0.0.1") ? false : "require",
      prepare: false,
      max: 5,
      idle_timeout: 20,
    });
  }
  return sqlClient;
}

async function ensurePgTable(sql: postgres.Sql): Promise<void> {
  if (pgInitialized) return;

  const check = await sql<{ t1: string | null; t2: string | null }[]>`
    SELECT to_regclass('public.cms_collections')::text AS t1,
           to_regclass('public.cms_media')::text AS t2
  `;
  if (check[0]?.t1 && check[0]?.t2) {
    pgInitialized = true;
    return;
  }

  await sql`SELECT pg_advisory_lock(84729101)`;
  try {
    await sql`
      CREATE TABLE IF NOT EXISTS cms_collections (
        key TEXT PRIMARY KEY,
        payload JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS cms_media (
        id TEXT PRIMARY KEY,
        mime TEXT NOT NULL,
        data BYTEA NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `;

    const existing = await sql<{ key: string }[]>`SELECT key FROM cms_collections`;
    const existingKeys = new Set(existing.map((r) => r.key));
    const keys = Object.keys(INITIAL_STORE) as CollectionKey[];

    for (const key of keys) {
      if (!existingKeys.has(key)) {
        await sql`
          INSERT INTO cms_collections (key, payload, updated_at)
          VALUES (${key}, ${sql.json(INITIAL_STORE[key] as never)}, NOW())
          ON CONFLICT (key) DO NOTHING;
        `;
      }
    }
    pgInitialized = true;
  } finally {
    await sql`SELECT pg_advisory_unlock(84729101)`;
  }
}

function mergePages(
  incoming?: Partial<Record<PageKey, SiteStore["pages"][PageKey]>>
): SiteStore["pages"] {
  const result = structuredClone(INITIAL_STORE.pages);
  if (!incoming) return result;
  for (const key of Object.keys(result) as PageKey[]) {
    if (incoming[key]) {
      result[key] = { ...result[key], ...incoming[key] };
    }
  }
  return result;
}

function mergeLegalPages(
  incoming?: Partial<Record<LegalPageKey, SiteStore["legalPages"][LegalPageKey]>>
): SiteStore["legalPages"] {
  const result = structuredClone(INITIAL_STORE.legalPages);
  if (!incoming) return result;
  for (const key of Object.keys(result) as LegalPageKey[]) {
    if (incoming[key]) {
      result[key] = { ...result[key], ...incoming[key] };
    }
  }
  return result;
}

function parseJsonPayload<T>(raw: unknown): T | undefined {
  if (typeof raw === "string") {
    try {
      return JSON.parse(raw) as T;
    } catch {
      return undefined;
    }
  }
  return raw as T | undefined;
}

function normalizeAnalytics(incoming?: unknown): AnalyticsStore {
  const obj = parseJsonPayload<Partial<AnalyticsStore>>(incoming);
  return {
    totalPageViews:
      typeof obj?.totalPageViews === "number" ? obj.totalPageViews : 0,
    totalCtaClicks:
      typeof obj?.totalCtaClicks === "number" ? obj.totalCtaClicks : 0,
    sessions: Array.isArray(obj?.sessions) ? obj.sessions : [],
  };
}

function normalizeSeoAutopilot(incoming?: unknown): SeoAutopilotStore {
  const base = structuredClone(INITIAL_STORE.seoAutopilot);
  const obj = parseJsonPayload<Partial<SeoAutopilotStore>>(incoming);
  if (!obj) return base;
  return {
    config: {
      ...base.config,
      ...(obj.config ?? {}),
      enabledLanguages: Array.isArray(obj.config?.enabledLanguages)
        ? obj.config.enabledLanguages
        : base.config.enabledLanguages,
      autoRefillQueue:
        typeof obj.config?.autoRefillQueue === "boolean"
          ? obj.config.autoRefillQueue
          : base.config.autoRefillQueue,
      minQueueThreshold:
        typeof obj.config?.minQueueThreshold === "number"
          ? obj.config.minQueueThreshold
          : base.config.minQueueThreshold,
      autoSchedulePool:
        typeof obj.config?.autoSchedulePool === "boolean"
          ? obj.config.autoSchedulePool
          : base.config.autoSchedulePool,
      enableInternalLinking:
        typeof obj.config?.enableInternalLinking === "boolean"
          ? obj.config.enableInternalLinking
          : base.config.enableInternalLinking,
      enableIndexNow:
        typeof obj.config?.enableIndexNow === "boolean"
          ? obj.config.enableIndexNow
          : base.config.enableIndexNow,
      indexNowKey:
        typeof obj.config?.indexNowKey === "string" &&
        obj.config.indexNowKey.trim()
          ? obj.config.indexNowKey
          : base.config.indexNowKey,
      enableWebhookPublish:
        typeof obj.config?.enableWebhookPublish === "boolean"
          ? obj.config.enableWebhookPublish
          : base.config.enableWebhookPublish,
      enableTelegramNotify:
        typeof obj.config?.enableTelegramNotify === "boolean"
          ? obj.config.enableTelegramNotify
          : base.config.enableTelegramNotify,
    },
    topics: Array.isArray(obj.topics) ? obj.topics : base.topics,
    audits: Array.isArray(obj.audits) ? obj.audits : base.audits,
    rankHistory: Array.isArray(obj.rankHistory)
      ? obj.rankHistory
      : base.rankHistory,
    gscSnapshot: obj.gscSnapshot ?? null,
    cronLogs: Array.isArray(obj.cronLogs) ? obj.cronLogs : base.cronLogs,
    contentGaps: Array.isArray(obj.contentGaps)
      ? obj.contentGaps
      : base.contentGaps,
    notFoundLogs: Array.isArray(obj.notFoundLogs)
      ? obj.notFoundLogs
      : base.notFoundLogs,
    redirects: Array.isArray(obj.redirects) ? obj.redirects : base.redirects,
  };
}

function mergeWithInitial(parsed: Partial<SiteStore>): SiteStore {
  return {
    vehicles: parsed.vehicles ?? INITIAL_STORE.vehicles,
    locations: parsed.locations ?? INITIAL_STORE.locations,
    transfers: parsed.transfers ?? INITIAL_STORE.transfers,
    campaigns: parsed.campaigns ?? INITIAL_STORE.campaigns,
    posts: parsed.posts ?? INITIAL_STORE.posts,
    announcements: parsed.announcements ?? INITIAL_STORE.announcements,
    welcomePopup: {
      ...INITIAL_STORE.welcomePopup,
      ...(parsed.welcomePopup ?? {}),
    },
    reviews: parsed.reviews ?? INITIAL_STORE.reviews,
    faqs: parsed.faqs ?? INITIAL_STORE.faqs,
    pages: mergePages(parsed.pages),
    legalPages: mergeLegalPages(parsed.legalPages),
    analytics: normalizeAnalytics(parsed.analytics),
    seoAutopilot: normalizeSeoAutopilot(parsed.seoAutopilot),
    settings: {
      ...INITIAL_STORE.settings,
      ...(parsed.settings ?? {}),
    },
  };
}

function mergeSingleCollection<K extends CollectionKey>(
  key: K,
  value: unknown
): SiteStore[K] {
  if (value === undefined || value === null) {
    return structuredClone(INITIAL_STORE[key]);
  }
  if (key === "welcomePopup") {
    return {
      ...INITIAL_STORE.welcomePopup,
      ...(value as Partial<SiteStore["welcomePopup"]>),
    } as SiteStore[K];
  }
  if (key === "pages") {
    return mergePages(value as Partial<SiteStore["pages"]>) as SiteStore[K];
  }
  if (key === "legalPages") {
    return mergeLegalPages(
      value as Partial<SiteStore["legalPages"]>
    ) as SiteStore[K];
  }
  if (key === "analytics") {
    return normalizeAnalytics(value as Partial<AnalyticsStore>) as SiteStore[K];
  }
  if (key === "seoAutopilot") {
    return normalizeSeoAutopilot(
      value as Partial<SeoAutopilotStore>
    ) as SiteStore[K];
  }
  if (key === "settings") {
    return {
      ...INITIAL_STORE.settings,
      ...(value as Partial<SiteSettings>),
    } as SiteStore[K];
  }
  return value as SiteStore[K];
}

async function readLocalStore(): Promise<SiteStore> {
  try {
    const raw = await fs.readFile(STORE_PATH, "utf8");
    return mergeWithInitial(JSON.parse(raw) as Partial<SiteStore>);
  } catch {
    const fallback = memoryStore
      ? structuredClone(memoryStore)
      : structuredClone(INITIAL_STORE);
    try {
      await writeLocalStore(fallback);
    } catch {
      // Read-only environment fallback
    }
    return fallback;
  }
}

async function writeLocalStore(store: SiteStore): Promise<void> {
  memoryStore = structuredClone(store);
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmpPath = `${STORE_PATH}.${crypto.randomUUID()}.tmp`;
  await fs.writeFile(tmpPath, JSON.stringify(store, null, 2), "utf8");
  await fs.rename(tmpPath, STORE_PATH);
}

async function fetchStoreUncached(): Promise<SiteStore> {
  if (process.env.NEXT_PHASE === "phase-production-build") {
    return structuredClone(INITIAL_STORE);
  }
  const sql = getSql();
  if (sql) {
    await ensurePgTable(sql);
    const rows = await sql<{ key: CollectionKey; payload: unknown }[]>`
      SELECT key, payload FROM cms_collections
    `;
    const partial: Partial<SiteStore> = {};
    for (const row of rows) {
      if (row.key in INITIAL_STORE) {
        (partial as Record<string, unknown>)[row.key] = row.payload;
      }
    }
    return mergeWithInitial(partial);
  }
  return readLocalStore();
}

export const getStore = cache(fetchStoreUncached);

export async function getStoreFresh(): Promise<SiteStore> {
  return fetchStoreUncached();
}

export const getPublicStore = cache(async (): Promise<PublicSiteStore> => {
  const store = await getStore();
  return {
    ...store,
    settings: toPublicSettings(store.settings),
  };
});

export async function getCollection<K extends CollectionKey>(
  key: K
): Promise<SiteStore[K]> {
  if (process.env.NEXT_PHASE === "phase-production-build") {
    return structuredClone(INITIAL_STORE[key]);
  }
  const sql = getSql();
  if (sql) {
    await ensurePgTable(sql);
    const rows = await sql<{ payload: unknown }[]>`
      SELECT payload FROM cms_collections WHERE key = ${key} LIMIT 1
    `;
    return mergeSingleCollection(key, rows[0]?.payload);
  }
  const store = await readLocalStore();
  return store[key];
}

export async function saveCollection<K extends CollectionKey>(
  key: K,
  value: SiteStore[K]
): Promise<void> {
  const sql = getSql();
  if (sql) {
    await ensurePgTable(sql);
    await sql`
      INSERT INTO cms_collections (key, payload, updated_at)
      VALUES (${key}, ${sql.json(value as never)}, NOW())
      ON CONFLICT (key) DO UPDATE
      SET payload = EXCLUDED.payload, updated_at = NOW();
    `;
    return;
  }
  const store = await readLocalStore();
  store[key] = value;
  await writeLocalStore(store);
}

export async function updateAnalyticsAtomically(
  updater: (current: AnalyticsStore) => AnalyticsStore
): Promise<void> {
  const sql = getSql();
  if (sql) {
    await ensurePgTable(sql);
    try {
      await sql.begin(async (tx) => {
        const txSql = tx as unknown as postgres.Sql;
        const rows = await txSql<{ payload: unknown }[]>`
          SELECT payload FROM cms_collections WHERE key = ${"analytics"} FOR UPDATE
        `;
        const current = normalizeAnalytics(rows[0]?.payload);
        const next = updater(current);
        await txSql`
          INSERT INTO cms_collections (key, payload, updated_at)
          VALUES (${"analytics"}, ${txSql.json(next as never)}, NOW())
          ON CONFLICT (key) DO UPDATE
          SET payload = EXCLUDED.payload, updated_at = NOW()
        `;
      });
    } catch (txErr) {
      console.error(
        "[db] updateAnalyticsAtomically transaction failed, using direct save fallback:",
        txErr
      );
      const current = await getCollection("analytics");
      const next = updater(normalizeAnalytics(current));
      await saveCollection("analytics", next);
    }
    return;
  }

  localWriteChain = localWriteChain
    .catch(() => undefined)
    .then(async () => {
      const store = await readLocalStore();
      store.analytics = updater(normalizeAnalytics(store.analytics));
      await writeLocalStore(store);
    });
  await localWriteChain;
}

export async function saveMediaToPg(
  id: string,
  mime: string,
  buffer: Buffer
): Promise<boolean> {
  const sql = getSql();
  if (!sql) return false;
  await ensurePgTable(sql);
  await sql`
    INSERT INTO cms_media (id, mime, data)
    VALUES (${id}, ${mime}, ${buffer})
    ON CONFLICT (id) DO UPDATE SET mime = EXCLUDED.mime, data = EXCLUDED.data;
  `;
  return true;
}

export async function getMediaFromPg(
  id: string
): Promise<{ mime: string; data: Buffer } | null> {
  const sql = getSql();
  if (!sql) return null;
  await ensurePgTable(sql);
  const rows = await sql<{ mime: string; data: Buffer }[]>`
    SELECT mime, data FROM cms_media WHERE id = ${id} LIMIT 1
  `;
  return rows[0] ?? null;
}

export function isPostgresActive(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

export function isVercelWithoutDatabase(): boolean {
  return IS_VERCEL && !isPostgresActive();
}

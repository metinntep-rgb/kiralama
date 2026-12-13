import { promises as fs } from "node:fs";
import path from "node:path";
import postgres from "postgres";
import { INITIAL_STORE } from "@/lib/db/seed";
import type { CollectionKey, SiteStore } from "@/lib/types";

const DATA_DIR = path.join(process.cwd(), "data");
const STORE_PATH = path.join(DATA_DIR, "runtime-store.json");

let sqlClient: postgres.Sql | null = null;
let pgInitialized = false;

function getSql(): postgres.Sql | null {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) return null;
  if (!sqlClient) {
    sqlClient = postgres(url, {
      ssl: url.includes("localhost") || url.includes("127.0.0.1") ? false : "require",
      max: 5,
      idle_timeout: 20,
    });
  }
  return sqlClient;
}

async function ensurePgTable(sql: postgres.Sql): Promise<void> {
  if (pgInitialized) return;
  await sql`
    CREATE TABLE IF NOT EXISTS cms_collections (
      key TEXT PRIMARY KEY,
      payload JSONB NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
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
}

async function readLocalStore(): Promise<SiteStore> {
  try {
    const raw = await fs.readFile(STORE_PATH, "utf8");
    const parsed = JSON.parse(raw) as Partial<SiteStore>;
    return {
      vehicles: parsed.vehicles ?? INITIAL_STORE.vehicles,
      locations: parsed.locations ?? INITIAL_STORE.locations,
      campaigns: parsed.campaigns ?? INITIAL_STORE.campaigns,
      posts: parsed.posts ?? INITIAL_STORE.posts,
      announcements: parsed.announcements ?? INITIAL_STORE.announcements,
      reviews: parsed.reviews ?? INITIAL_STORE.reviews,
      settings: {
        ...INITIAL_STORE.settings,
        ...(parsed.settings ?? {}),
      },
    };
  } catch {
    await writeLocalStore(INITIAL_STORE);
    return structuredClone(INITIAL_STORE);
  }
}

async function writeLocalStore(store: SiteStore): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmpPath = `${STORE_PATH}.tmp`;
  await fs.writeFile(tmpPath, JSON.stringify(store, null, 2), "utf8");
  await fs.rename(tmpPath, STORE_PATH);
}

export async function getStore(): Promise<SiteStore> {
  const sql = getSql();
  if (sql) {
    await ensurePgTable(sql);
    const rows = await sql<{ key: CollectionKey; payload: unknown }[]>`
      SELECT key, payload FROM cms_collections
    `;
    const merged = structuredClone(INITIAL_STORE);
    for (const row of rows) {
      if (row.key in merged) {
        (merged as unknown as Record<string, unknown>)[row.key] = row.payload;
      }
    }
    merged.settings = {
      ...INITIAL_STORE.settings,
      ...merged.settings,
    };
    return merged;
  }
  return readLocalStore();
}

export async function getCollection<K extends CollectionKey>(
  key: K
): Promise<SiteStore[K]> {
  const sql = getSql();
  if (sql) {
    await ensurePgTable(sql);
    const rows = await sql<{ payload: SiteStore[K] }[]>`
      SELECT payload FROM cms_collections WHERE key = ${key} LIMIT 1
    `;
    if (rows[0]) {
      if (key === "settings") {
        return {
          ...INITIAL_STORE.settings,
          ...(rows[0].payload as SiteStore["settings"]),
        } as SiteStore[K];
      }
      return rows[0].payload;
    }
    return structuredClone(INITIAL_STORE[key]);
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

export function isPostgresActive(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

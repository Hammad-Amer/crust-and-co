import { mkdirSync } from "node:fs";
import path from "node:path";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "./schema";

/** Driver-agnostic database handle: PGlite locally and in tests, Neon (HTTP) in production. */
export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

const MIGRATIONS = path.join(process.cwd(), "drizzle");

async function openPglite(dataDir?: string): Promise<Db> {
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  if (dataDir) mkdirSync(dataDir, { recursive: true });
  const db = drizzle({ client: new PGlite(dataDir), schema });
  await migrate(db, { migrationsFolder: MIGRATIONS });
  return db;
}

async function openNeon(url: string): Promise<Db> {
  const { neon } = await import("@neondatabase/serverless");
  const { drizzle } = await import("drizzle-orm/neon-http");
  const { migrate } = await import("drizzle-orm/neon-http/migrator");
  const db = drizzle({ client: neon(url), schema });
  await migrate(db, { migrationsFolder: MIGRATIONS });
  return db;
}

// One connection (and one migration run) per process. Kept on globalThis so Next dev HMR
// re-evaluating this module doesn't open PGlite twice (it holds a lock on its data dir).
const cache = globalThis as unknown as { __crustDb?: Promise<Db> };

export function getDb(): Promise<Db> {
  if (!cache.__crustDb) {
    const url = process.env.DATABASE_URL;
    cache.__crustDb = (url ? openNeon(url) : openPglite(path.join(process.cwd(), ".data", "pglite"))).catch(
      (err: unknown) => {
        cache.__crustDb = undefined; // let the next request retry instead of caching the failure
        throw err;
      },
    );
  }
  return cache.__crustDb;
}

/** Fresh in-memory PGlite with migrations applied. For tests. */
export function createTestDb(): Promise<Db> {
  return openPglite();
}

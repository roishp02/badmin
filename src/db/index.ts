import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

const globalForDb = globalThis as unknown as {
  pool: Pool | undefined;
};

function normalizeConnectionString(raw: string): string {
  // If password contains an unencoded '#' before '@', URL parser treats it as fragment.
  const schemeIdx = raw.indexOf("://");
  const atIdx = raw.lastIndexOf("@");
  if (schemeIdx !== -1 && atIdx > schemeIdx) {
    const authPart = raw.slice(schemeIdx + 3, atIdx);
    if (authPart.includes("#")) {
      const fixedAuth = authPart.replaceAll("#", "%23");
      return raw.slice(0, schemeIdx + 3) + fixedAuth + raw.slice(atIdx);
    }
  }
  return raw;
}

const rawConnectionString =
  process.env.DATABASE_URL ??
  process.env.POSTGRES_URL ??
  process.env.POSTGRES_PRISMA_URL ??
  process.env.POSTGRES_URL_NON_POOLING ??
  "postgresql://postgres:postgres@localhost:5432/badmin_mabar";

const connectionString = normalizeConnectionString(rawConnectionString.trim());

const useSsl =
  connectionString.includes("supabase.com") ||
  connectionString.includes("sslmode=require");

export const pool =
  globalForDb.pool ??
  new Pool({
    connectionString,
    ...(useSsl ? { ssl: { rejectUnauthorized: false } } : {}),
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.pool = pool;
}

export const db = drizzle(pool, { schema });

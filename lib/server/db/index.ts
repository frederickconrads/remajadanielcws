import { attachDatabasePool } from '@vercel/functions'
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import * as schema from './schema'

export type Db = NodePgDatabase<typeof schema>
/** Transaction handle passed to `getDb().transaction(async (tx) => ...)`. */
export type Tx = Parameters<Parameters<Db['transaction']>[0]>[0]
/** Either the root client or a transaction — for helpers that work in both. */
export type DbOrTx = Db | Tx

const globalForDb = globalThis as unknown as { __remdaDb?: Db }

/**
 * Lazily created Drizzle client over a pg Pool, cached on globalThis (one pool per server instance,
 * and dev hot-reloads don't leak pools). Lazy so `next build` works without DATABASE_URL.
 * Prefers DATABASE_URL_POOLED when a pooled connection string is provided (e.g. on Vercel).
 */
export function getDb(): Db {
  if (!globalForDb.__remdaDb) {
    const connectionString = process.env.DATABASE_URL_POOLED || process.env.DATABASE_URL
    if (!connectionString) throw new Error('DATABASE_URL is not set (see .env.example)')
    const pool = new Pool({ connectionString, max: 10 })
    // Closes idle connections before a Vercel Fluid instance suspends; no-op elsewhere.
    attachDatabasePool(pool)
    globalForDb.__remdaDb = drizzle({ client: pool, schema })
  }
  return globalForDb.__remdaDb
}

export { schema }

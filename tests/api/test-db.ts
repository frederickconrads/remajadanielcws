import { drizzle } from 'drizzle-orm/node-postgres'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import { Client, Pool } from 'pg'
import * as schema from '../../lib/server/db/schema'
import { insertSeedData, truncateAll } from '../../scripts/seed'

/**
 * The database the API suite runs against. Precedence: TEST_DATABASE_URL, else DATABASE_URL (from the
 * environment or .env.local) with "_test" appended to the database name (remda → remda_test).
 * Refuses any database whose name doesn't end in "_test": the suite truncates every table.
 */
export function resolveTestDatabaseUrl(): string {
  if (!process.env.TEST_DATABASE_URL && !process.env.DATABASE_URL) {
    try { process.loadEnvFile('.env.local') } catch { /* no .env.local: fall through to the error below */ }
  }
  let raw = process.env.TEST_DATABASE_URL
  if (!raw && process.env.DATABASE_URL) {
    const u = new URL(process.env.DATABASE_URL)
    const name = decodeURIComponent(u.pathname.replace(/^\//, ''))
    u.pathname = `/${name.endsWith('_test') ? name : `${name}_test`}`
    raw = u.toString()
  }
  if (!raw) throw new Error('Set TEST_DATABASE_URL (or DATABASE_URL in .env.local) to run the API tests')
  const dbName = decodeURIComponent(new URL(raw).pathname.replace(/^\//, ''))
  if (!/^[a-zA-Z0-9_]+_test$/.test(dbName)) {
    throw new Error(`Refusing to run API tests against database "${dbName}": its name must end with "_test"`)
  }
  return raw
}

export async function createDatabaseIfMissing(url: string) {
  const u = new URL(url)
  const dbName = decodeURIComponent(u.pathname.replace(/^\//, ''))
  u.pathname = '/postgres'
  const client = new Client({ connectionString: u.toString() })
  await client.connect()
  try {
    const { rowCount } = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [dbName])
    if (!rowCount) await client.query(`CREATE DATABASE "${dbName}"`)
  } finally {
    await client.end()
  }
}

export async function migrateDatabase(url: string) {
  const pool = new Pool({ connectionString: url })
  try {
    await migrate(drizzle({ client: pool }), { migrationsFolder: 'drizzle' })
  } finally {
    await pool.end()
  }
}

/** Wipes all tables and inserts the demo dataset (password remda123, PIN 2026). */
export async function resetDatabase(url: string) {
  const pool = new Pool({ connectionString: url, max: 2 })
  try {
    const db = drizzle({ client: pool, schema })
    await truncateAll(db)
    await insertSeedData(db)
  } finally {
    await pool.end()
  }
}

/**
 * Creates the database named in DATABASE_URL if it does not exist yet (local development helper).
 * Usage: pnpm db:create
 */
import { Client } from 'pg'

async function main() {
  const raw = process.env.DATABASE_URL
  if (!raw) throw new Error('DATABASE_URL is not set (check .env.local)')
  const url = new URL(raw)
  const dbName = decodeURIComponent(url.pathname.replace(/^\//, ''))
  if (!/^[a-zA-Z0-9_]+$/.test(dbName)) throw new Error(`Unsupported database name: ${dbName}`)

  url.pathname = '/postgres'
  const client = new Client({ connectionString: url.toString() })
  await client.connect()
  try {
    const { rowCount } = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [dbName])
    if (rowCount) {
      console.log(`Database "${dbName}" already exists`)
    } else {
      await client.query(`CREATE DATABASE "${dbName}"`)
      console.log(`Created database "${dbName}"`)
    }
  } finally {
    await client.end()
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e)
  process.exit(1)
})

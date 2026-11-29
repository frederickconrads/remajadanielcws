/**
 * Seeds demo data. Safe by default: does nothing if members already exist.
 *   pnpm db:seed           seed an empty database
 *   pnpm db:reset          TRUNCATE every table, then seed (destroys all data!)
 * Run `pnpm db:migrate` first.
 */
import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import { EVENTS, MEMBERS, PRAYERS, SONGS } from '../lib/data'
import * as s from '../lib/server/db/schema'
import { countMembers, insertSeedData, truncateAll } from './seed'

const RESET = process.argv.includes('--reset')

async function main() {
  const url = process.env.DATABASE_URL
  if (!url) throw new Error('DATABASE_URL is not set (check .env.local)')
  const pool = new Pool({ connectionString: url })
  const db = drizzle({ client: pool, schema: s })

  try {
    if (RESET) {
      if (process.env.NODE_ENV === 'production' && !process.argv.includes('--force')) {
        throw new Error('Refusing to reset with NODE_ENV=production (add --force if you really mean it)')
      }
      await truncateAll(db)
      console.log('All tables truncated')
    } else {
      const count = await countMembers(db)
      if (count > 0) {
        console.log(`Database already has ${count} members — skipping seed (use pnpm db:reset to wipe & reseed)`)
        return
      }
    }

    await insertSeedData(db)

    console.log(`Seeded ${MEMBERS.length} members, ${PRAYERS.length} prayers, ${SONGS.length} songs, ${EVENTS.length} events (password: remda123, PIN: 2026)`)
  } finally {
    await pool.end()
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e)
  process.exit(1)
})

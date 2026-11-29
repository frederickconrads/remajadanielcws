import { spawn } from 'node:child_process'
import fs from 'node:fs'
import type { TestProject } from 'vitest/node'
import { createDatabaseIfMissing, migrateDatabase, resolveTestDatabaseUrl } from './test-db'

/**
 * Boots the real app for the API suite:
 *   1. ensures the *_test database exists and is migrated
 *   2. starts `next start` (needs a prior `pnpm build`; `pnpm test:api` does both) on TEST_PORT (default 3100)
 * Each test file then re-seeds the database in tests/api/setup.ts.
 */
export default async function setup(project: TestProject) {
  const databaseUrl = resolveTestDatabaseUrl()
  await createDatabaseIfMissing(databaseUrl)
  await migrateDatabase(databaseUrl)

  if (!fs.existsSync('.next/BUILD_ID')) {
    throw new Error('No production build found. Run `pnpm build` first (or use `pnpm test:api`, which builds).')
  }

  const port = Number(process.env.TEST_PORT ?? 3100)
  const baseUrl = `http://localhost:${port}`

  // Never test against a server we didn't start (e.g. a stale one left on the port): it would run old code.
  const occupied = await fetch(`${baseUrl}/api/bootstrap`).then(() => true, () => false)
  if (occupied) throw new Error(`Port ${port} is already in use. Stop that process or set TEST_PORT.`)

  const output: string[] = []
  const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', String(port)], {
    env: {
      ...process.env,
      NODE_ENV: 'production',
      DATABASE_URL: databaseUrl,
      DATABASE_URL_POOLED: '',
      ENABLE_DEMO_MODE: 'true',
      SESSION_SECRET: process.env.SESSION_SECRET ?? 'api-test-secret-0123456789abcdef0123456789abcdef',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  server.stdout?.on('data', (d) => output.push(String(d)))
  server.stderr?.on('data', (d) => output.push(String(d)))

  const deadline = Date.now() + 60_000
  let ready = false
  while (Date.now() < deadline && server.exitCode === null) {
    ready = await fetch(`${baseUrl}/api/bootstrap`).then((r) => r.ok, () => false)
    if (ready) break
    await new Promise((r) => setTimeout(r, 300))
  }
  if (!ready) {
    server.kill()
    throw new Error(`Test server did not start on ${baseUrl}:\n${output.join('').slice(-2000)}`)
  }

  project.provide('baseUrl', baseUrl)
  project.provide('databaseUrl', databaseUrl)

  return async () => {
    server.kill()
    await new Promise((r) => (server.exitCode !== null ? r(null) : server.once('exit', r)))
  }
}

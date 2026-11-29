import { beforeAll, inject } from 'vitest'
import { resetDatabase } from './test-db'

// Fresh demo data for every test file, so files never depend on each other's side effects.
beforeAll(async () => {
  await resetDatabase(inject('databaseUrl'))
})

import { defineConfig } from 'drizzle-kit'

// drizzle-kit does not load .env.local itself; the package.json scripts wrap it with dotenv-cli.
export default defineConfig({
  dialect: 'postgresql',
  schema: './lib/server/db/schema.ts',
  out: './drizzle',
  dbCredentials: { url: process.env.DATABASE_URL! },
  strict: true,
  verbose: true,
})

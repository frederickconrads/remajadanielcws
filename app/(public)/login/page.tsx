import type { Metadata } from 'next'
import { LoginPage } from '@/components/pages/auth'

export const metadata: Metadata = { title: 'Masuk' }

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string | string[]; reset?: string | string[] }> }) {
  const { next, reset } = await searchParams
  // Validated again (safeNextPath) before navigating; never trust the raw value.
  return <LoginPage next={typeof next === 'string' ? next : null} resetDone={reset === '1'} />
}

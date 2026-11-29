import type { Metadata } from 'next'
import { ResetPasswordPage } from '@/components/pages/auth'

export const metadata: Metadata = { title: 'Atur ulang password', robots: { index: false }, referrer: 'no-referrer' }

export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string | string[] }> }) {
  const { token } = await searchParams
  return <ResetPasswordPage token={typeof token === 'string' ? token : ''} />
}

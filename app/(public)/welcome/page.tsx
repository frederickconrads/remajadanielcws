import type { Metadata } from 'next'
import { LandingPage } from '@/components/pages/landing'

export const metadata: Metadata = { title: 'Selamat datang' }

export default function Page() {
  return <LandingPage />
}

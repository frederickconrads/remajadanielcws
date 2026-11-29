import type { Metadata } from 'next'
import { RegisterPage } from '@/components/pages/auth'

export const metadata: Metadata = { title: 'Daftar' }

export default function Page() {
  return <RegisterPage />
}

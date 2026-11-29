import type { Metadata } from 'next'
import { GroupPage } from '@/components/pages/group'

export const metadata: Metadata = { title: 'Kelompokku' }

export default function Page() {
  return <GroupPage />
}

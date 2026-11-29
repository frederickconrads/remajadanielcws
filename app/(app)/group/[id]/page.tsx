import type { Metadata } from 'next'
import { GroupPage } from '@/components/pages/group'

export const metadata: Metadata = { title: 'Kelompok kecil' }

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const groupId = Number(id)
  return <GroupPage groupId={Number.isInteger(groupId) && groupId > 0 ? groupId : -1} />
}

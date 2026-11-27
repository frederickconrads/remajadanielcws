import { WorshipPage } from '@/components/pages/worship'

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const songId = Number(id)
  return <WorshipPage songId={Number.isFinite(songId) ? songId : null} />
}

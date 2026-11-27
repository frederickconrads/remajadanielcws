import { EventsPage } from '@/components/pages/events'

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const eventId = Number(id)
  return <EventsPage eventId={Number.isFinite(eventId) ? eventId : null} />
}

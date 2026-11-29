import { describe, expect, it } from 'vitest'
import { ACCOUNTS, signedIn } from './client'

type EventT = { id: number; title: string; place: string; desc: string; startsAt: string; endsAt: string | null; going: number }

const inTwoWeeks = new Date(Date.now() + 14 * 86_400_000)
inTwoWeeks.setUTCHours(10, 0, 0, 0)
const NEW_EVENT = {
  title: 'Malam Pujian',
  place: 'Aula Lantai 2',
  desc: 'Worship night bersama.',
  startsAt: inTwoWeeks.toISOString(),
  endsAt: null,
}

describe('staff event management', () => {
  it('is staff-only', async () => {
    const member = await signedIn(ACCOUNTS.grace)
    expect((await member.post('/api/events', NEW_EVENT)).status).toBe(403)
    expect((await member.patch('/api/events/1', NEW_EVENT)).status).toBe(403)
    expect((await member.delete('/api/events/1')).status).toBe(403)

    const team = await signedIn(ACCOUNTS.kevin)
    expect((await team.post('/api/events', NEW_EVENT)).status).toBe(403)
  })

  it('creates an event that members then see', async () => {
    const admin = await signedIn(ACCOUNTS.admin)
    const res = await admin.post('/api/events', NEW_EVENT)
    expect(res.status).toBe(201)
    const created: EventT = res.json.events.find((e: EventT) => e.title === 'Malam Pujian')
    expect(created).toMatchObject({ place: 'Aula Lantai 2', startsAt: NEW_EVENT.startsAt, endsAt: null, going: 0 })

    const member = await signedIn(ACCOUNTS.grace)
    const seen: EventT[] = (await member.bootstrap()).events
    expect(seen.some((e) => e.id === created.id)).toBe(true)
    // RSVP works on the new event
    expect((await member.post(`/api/events/${created.id}/rsvp`)).json.rsvp).toContain(created.id)
  })

  it('validates input', async () => {
    const mentor = await signedIn(ACCOUNTS.mentor)
    expect((await mentor.post('/api/events', { ...NEW_EVENT, title: '' })).status).toBe(400)
    expect((await mentor.post('/api/events', { ...NEW_EVENT, startsAt: 'besok' })).status).toBe(400)
    const endBefore = await mentor.post('/api/events', { ...NEW_EVENT, endsAt: new Date(inTwoWeeks.getTime() - 3_600_000).toISOString() })
    expect(endBefore.status).toBe(400)
    expect(endBefore.json.error).toMatch(/setelah/)
  })

  it('updates an event (keeping its RSVPs) and can make it multi-day', async () => {
    const member = await signedIn(ACCOUNTS.grace)
    await member.post('/api/events/1/rsvp')

    const admin = await signedIn(ACCOUNTS.admin)
    const before: EventT = (await admin.bootstrap()).events.find((e: EventT) => e.id === 1)
    const endsAt = new Date(Date.parse(before.startsAt) + 2 * 86_400_000).toISOString()
    const res = await admin.patch('/api/events/1', { ...before, title: 'Ibadah Spesial', endsAt })
    expect(res.status).toBe(200)
    const after: EventT = res.json.events.find((e: EventT) => e.id === 1)
    expect(after).toMatchObject({ title: 'Ibadah Spesial', endsAt, going: before.going })

    expect((await admin.patch('/api/events/99999', NEW_EVENT)).status).toBe(404)
    expect((await admin.patch('/api/events/abc', NEW_EVENT)).status).toBe(400)
  })

  it('deletes an event together with its RSVPs', async () => {
    const member = await signedIn(ACCOUNTS.grace)
    expect((await member.post('/api/events/2/rsvp')).json.rsvp).toContain(2)

    const admin = await signedIn(ACCOUNTS.admin)
    const res = await admin.delete('/api/events/2')
    expect(res.status).toBe(200)
    expect(res.json.events.some((e: EventT) => e.id === 2)).toBe(false)

    expect((await member.bootstrap()).rsvp).not.toContain(2)
    expect((await member.post('/api/events/2/rsvp')).status).toBe(404)
    expect((await admin.delete('/api/events/2')).status).toBe(404)
  })
})

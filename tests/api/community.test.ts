import { describe, expect, it } from 'vitest'
import { ACCOUNTS, signedIn } from './client'

type Prayer = { id: number; authorId: string; anon: boolean; text: string; prays: number; prayed: boolean; createdAt: string; comments: unknown[] }
type EventT = { id: number; startsAt: string; endsAt: string | null; going: number }

describe('prayer wall', () => {
  it('creates a prayer that shows up first with a fresh timestamp', async () => {
    const grace = await signedIn(ACCOUNTS.grace)
    const res = await grace.post('/api/prayers', { text: 'Doakan ujian saya', cat: 'school', anon: false })
    expect(res.status).toBe(201)
    const first: Prayer = res.json.prayers[0]
    expect(first).toMatchObject({ text: 'Doakan ujian saya', authorId: 'm3', prays: 0 })
    expect(Date.now() - Date.parse(first.createdAt)).toBeLessThan(60_000)
  })

  it('validates text and category', async () => {
    const grace = await signedIn(ACCOUNTS.grace)
    expect((await grace.post('/api/prayers', { text: '', cat: 'school' })).status).toBe(400)
    expect((await grace.post('/api/prayers', { text: 'x', cat: 'sports' })).status).toBe(400)
    expect((await grace.post('/api/prayers', { text: 'x'.repeat(1001), cat: 'school' })).status).toBe(400)
    expect((await grace.post('/api/prayers/1/comment', { text: 'x'.repeat(501) })).status).toBe(400)
  })

  it('masks the author of anonymous prayers except for the author and staff', async () => {
    const author = await signedIn(ACCOUNTS.dave)
    const created = await author.post('/api/prayers', { text: 'Rahasia', cat: 'personal', anon: true })
    const id: number = created.json.prayers[0].id
    const find = (b: { prayers: Prayer[] }) => b.prayers.find((p) => p.id === id)!

    expect(find(created.json).authorId).toBe('m2')
    expect(find(await (await signedIn(ACCOUNTS.grace)).bootstrap()).authorId).toBe('anon')
    expect(find(await (await signedIn(ACCOUNTS.admin)).bootstrap()).authorId).toBe('m2')
  })

  it('toggles "I am praying"', async () => {
    const grace = await signedIn(ACCOUNTS.grace)
    const before = (await grace.bootstrap()).prayers.find((p: Prayer) => p.id === 2)
    const on = (await grace.post('/api/prayers/2/pray')).json.prayers.find((p: Prayer) => p.id === 2)
    expect(on).toMatchObject({ prayed: true, prays: before.prays + 1 })
    const off = (await grace.post('/api/prayers/2/pray')).json.prayers.find((p: Prayer) => p.id === 2)
    expect(off).toMatchObject({ prayed: false, prays: before.prays })
  })

  it('accepts one report per member per prayer', async () => {
    const grace = await signedIn(ACCOUNTS.grace)
    expect((await grace.post('/api/prayers/2/report', {})).status).toBe(201)
    expect((await grace.post('/api/prayers/2/report', {})).status).toBe(409)
    const admin = await signedIn(ACCOUNTS.admin)
    expect((await admin.bootstrap()).adminOverview.reports.length).toBe(1)
  })

  it('lets only the author or staff delete', async () => {
    const grace = await signedIn(ACCOUNTS.grace)
    expect((await grace.delete('/api/prayers/2')).status).toBe(403) // Dave's prayer
    expect((await grace.delete('/api/prayers/6')).status).toBe(200) // her own
    const admin = await signedIn(ACCOUNTS.admin)
    expect((await admin.delete('/api/prayers/2')).status).toBe(200)
    expect((await admin.delete('/api/prayers/2')).status).toBe(404)
    expect((await admin.delete('/api/prayers/abc')).status).toBe(400)
  })
})

describe('events', () => {
  it('allows RSVP to upcoming events only', async () => {
    const grace = await signedIn(ACCOUNTS.grace)
    const events: EventT[] = (await grace.bootstrap()).events
    const upcoming = events.find((e) => Date.parse(e.startsAt) > Date.now())!
    const past = events.find((e) => Date.parse(e.endsAt ?? e.startsAt) < Date.now() - 86_400_000)!

    const on = await grace.post(`/api/events/${upcoming.id}/rsvp`)
    expect(on.json.rsvp).toContain(upcoming.id)
    expect(on.json.events.find((e: EventT) => e.id === upcoming.id).going).toBe(upcoming.going + 1)
    expect((await grace.post(`/api/events/${upcoming.id}/rsvp`)).json.rsvp).not.toContain(upcoming.id)

    expect((await grace.post(`/api/events/${past.id}/rsvp`)).status).toBe(400)
    expect((await grace.post('/api/events/99999/rsvp')).status).toBe(404)
  })
})

describe('profile, bookmarks & private notes', () => {
  it('validates bookmarks and notes', async () => {
    const erick = await signedIn(ACCOUNTS.erick)
    expect((await erick.post('/api/bookmarks', { verseIdx: 999 })).status).toBe(400)
    const added = await erick.post('/api/bookmarks', { verseIdx: 5 })
    expect(added.json).toMatchObject({ added: true })
    expect(added.json.bootstrap.bookmarks).toContain(5)

    expect((await erick.post('/api/mails', { toId: 'me', text: 'hai' })).status).toBe(400)
    const sent = await erick.post('/api/mails', { toId: 'm4', text: 'Semangat!' })
    expect(sent.status).toBe(201)
    expect(sent.json.sent[0]).toEqual({ to: 'Maria', text: 'Semangat!' })
  })

  it('updates the profile within limits', async () => {
    const erick = await signedIn(ACCOUNTS.erick)
    const ok = await erick.patch('/api/profile', { name: 'Erick R', avatar: 5, bio: 'Halo' })
    expect(ok.json.me).toMatchObject({ name: 'Erick R', avatar: 5, bio: 'Halo' })
    expect((await erick.patch('/api/profile', { name: '' })).status).toBe(400)
  })
})

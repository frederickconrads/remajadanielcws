import { describe, expect, it } from 'vitest'
import { ACCOUNTS, Session, signedIn } from './client'

// Seed: group 1 "KK Daniel" (leader m6 Kak Debora: dave m2, grace m3, maria m4)
//       group 2 "KK Yosua"  (leader m11 Timotius: erick me, samuel m5, natalia m7, ruth m12) + group prayer by natalia
//       no group: kevin m8, admin m9, hana m10
type Group = { id: number; name: string; description: string; leaderId: string | null; meetingDay: number | null; meetingTime: string | null; meetingPlace: string; memberIds: string[]; announcements: { id: number; text: string }[]; meetings: { id: number; heldOn: string; note: string; attendees: string[] }[] }
type Prayer = { id: number; groupId: number | null; text: string }
type Boot = { me: { groupId: number | null }; groups: Group[]; prayers: Prayer[]; members: { id: string; groupId: number | null }[] }

const today = () => new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10)
const groupPrayer = (b: Boot) => b.prayers.find((p) => p.groupId === 2)

describe('visibility', () => {
  it('members only get their own group; staff get all groups', async () => {
    const erick: Boot = await (await signedIn(ACCOUNTS.erick)).bootstrap()
    expect(erick.me.groupId).toBe(2)
    expect(erick.groups.map((g) => g.name)).toEqual(['KK Yosua'])
    expect(erick.groups[0].memberIds.sort()).toEqual(['m11', 'm12', 'm5', 'm7', 'me'])
    expect(erick.groups[0].announcements).toHaveLength(1)
    expect(erick.groups[0].meetings[0].attendees.sort()).toEqual(['m11', 'm5', 'm7'])

    const grace: Boot = await (await signedIn(ACCOUNTS.grace)).bootstrap()
    expect(grace.groups.map((g) => g.name)).toEqual(['KK Daniel'])

    const kevin: Boot = await (await signedIn(ACCOUNTS.kevin)).bootstrap()
    expect(kevin.groups).toEqual([])

    const admin: Boot = await (await signedIn(ACCOUNTS.admin)).bootstrap()
    expect(admin.groups.map((g) => g.name).sort()).toEqual(['KK Daniel', 'KK Yosua'])
  })

  it('group prayers are hidden from everyone outside the group except staff', async () => {
    const erick: Boot = await (await signedIn(ACCOUNTS.erick)).bootstrap()
    const prayer = groupPrayer(erick)!
    expect(prayer).toBeDefined()
    expect((await (await signedIn(ACCOUNTS.grace)).bootstrap() as Boot).prayers.some((p) => p.id === prayer.id)).toBe(false)
    expect((await (await signedIn(ACCOUNTS.kevin)).bootstrap() as Boot).prayers.some((p) => p.id === prayer.id)).toBe(false)
    expect((await (await signedIn(ACCOUNTS.admin)).bootstrap() as Boot).prayers.some((p) => p.id === prayer.id)).toBe(true)

    // Outsiders can't interact with it by guessing the id
    const grace = await signedIn(ACCOUNTS.grace)
    expect((await grace.post(`/api/prayers/${prayer.id}/pray`)).status).toBe(404)
    expect((await grace.post(`/api/prayers/${prayer.id}/comment`, { text: 'amin' })).status).toBe(404)
    expect((await grace.post(`/api/prayers/${prayer.id}/report`, {})).status).toBe(404)
    expect((await (await signedIn(ACCOUNTS.erick)).post(`/api/prayers/${prayer.id}/pray`)).status).toBe(200)
  })

  it('posting to "my group" uses the session’s group and requires having one', async () => {
    const kevin = await signedIn(ACCOUNTS.kevin)
    expect((await kevin.post('/api/prayers', { text: 'x', cat: 'school', scope: 'group' })).status).toBe(400)

    const erick = await signedIn(ACCOUNTS.erick)
    const res = await erick.post('/api/prayers', { text: 'Doa KK Yosua', cat: 'school', scope: 'group', groupId: 1 })
    expect(res.status).toBe(201)
    const mine: Prayer = res.json.prayers.find((p: Prayer) => p.text === 'Doa KK Yosua')
    expect(mine.groupId).toBe(2) // a client-supplied groupId is ignored
  })

  it('guests and non-members cannot touch a group', async () => {
    expect((await new Session().post('/api/groups/2/announcements', { text: 'x' })).status).toBe(401)
    const grace = await signedIn(ACCOUNTS.grace) // member of group 1
    expect((await grace.post('/api/groups/2/announcements', { text: 'x' })).status).toBe(403)
    expect((await grace.patch('/api/groups/2', { description: 'x' })).status).toBe(403)
  })
})

describe('leader powers (KK Yosua, leader is not staff)', () => {
  it('edits details but not the name or other groups', async () => {
    const tim = await signedIn(ACCOUNTS.timotius)
    const res = await tim.patch('/api/groups/2', { name: 'Diganti', description: 'Baru', meetingDay: 4, meetingTime: '19.30', meetingPlace: 'Rumah Ruth' })
    expect(res.status).toBe(200)
    const g: Group = res.json.groups.find((x: Group) => x.id === 2)
    expect(g).toMatchObject({ name: 'KK Yosua', description: 'Baru', meetingDay: 4, meetingTime: '19:30', meetingPlace: 'Rumah Ruth' })
    expect((await tim.patch('/api/groups/1', { description: 'x' })).status).toBe(403)
    expect((await tim.patch('/api/groups/2', { meetingTime: '99:99' })).status).toBe(400)
  })

  it('adds members without a group, removes members, but not themselves', async () => {
    const tim = await signedIn(ACCOUNTS.timotius)
    expect((await tim.post('/api/groups/2/members', { memberId: 'm10' })).status).toBe(201) // hana, no group
    expect((await tim.post('/api/groups/2/members', { memberId: 'm10' })).status).toBe(409)
    const grace = await tim.post('/api/groups/2/members', { memberId: 'm3' }) // in KK Daniel
    expect(grace.status).toBe(400)
    expect(grace.json.error).toMatch(/pengurus/)
    expect((await tim.delete('/api/groups/2/members/m12')).status).toBe(200) // ruth out
    expect((await tim.delete('/api/groups/2/members/m11')).status).toBe(400) // the leader
    expect((await tim.delete('/api/groups/2/members/m3')).status).toBe(404) // not in this group

    const boot: Boot = await tim.bootstrap()
    expect(boot.members.find((m) => m.id === 'm10')!.groupId).toBe(2)
    expect(boot.members.find((m) => m.id === 'm12')!.groupId).toBeNull()
  })

  it('posts and deletes announcements', async () => {
    const tim = await signedIn(ACCOUNTS.timotius)
    const posted = await tim.post('/api/groups/2/announcements', { text: 'Jumat ini libur KK.' })
    expect(posted.status).toBe(201)
    const ann = posted.json.groups.find((g: Group) => g.id === 2).announcements[0]
    expect(ann.text).toBe('Jumat ini libur KK.')
    expect((await tim.post('/api/groups/2/announcements', { text: '  ' })).status).toBe(400)

    // A plain member sees it but cannot post or delete
    const natalia = await signedIn(ACCOUNTS.natalia)
    expect((await natalia.bootstrap() as Boot).groups[0].announcements[0].text).toBe('Jumat ini libur KK.')
    expect((await natalia.post('/api/groups/2/announcements', { text: 'x' })).status).toBe(403)
    expect((await natalia.delete(`/api/groups/2/announcements/${ann.id}`)).status).toBe(403)

    expect((await tim.delete(`/api/groups/2/announcements/${ann.id}`)).status).toBe(200)
    expect((await tim.delete(`/api/groups/2/announcements/${ann.id}`)).status).toBe(404)
  })

  it('records meeting attendance for group members only, one record per day', async () => {
    const tim = await signedIn(ACCOUNTS.timotius)
    const day = today()
    const first = await tim.post('/api/groups/2/meetings', { heldOn: day, note: 'Yosua 2', attendeeIds: ['me', 'm5'] })
    expect(first.status).toBe(201)
    let g: Group = first.json.groups.find((x: Group) => x.id === 2)
    expect(g.meetings[0]).toMatchObject({ heldOn: day, note: 'Yosua 2' })
    expect(g.meetings[0].attendees.sort()).toEqual(['m5', 'me'])

    // Same day again replaces the record
    const again = await tim.post('/api/groups/2/meetings', { heldOn: day, note: 'Yosua 2 (rev)', attendeeIds: ['m7'] })
    expect(again.status).toBe(200)
    g = again.json.groups.find((x: Group) => x.id === 2)
    expect(g.meetings.filter((m) => m.heldOn === day)).toHaveLength(1)
    expect(g.meetings[0].attendees).toEqual(['m7'])

    expect((await tim.post('/api/groups/2/meetings', { heldOn: day, attendeeIds: ['m3'] })).status).toBe(400) // grace isn't in KK Yosua
    expect((await tim.post('/api/groups/2/meetings', { heldOn: '2999-01-01', attendeeIds: [] })).status).toBe(400)

    const erick = await signedIn(ACCOUNTS.erick)
    expect((await erick.post('/api/groups/2/meetings', { heldOn: day, attendeeIds: [] })).status).toBe(403)

    expect((await tim.delete(`/api/groups/2/meetings/${g.meetings[0].id}`)).status).toBe(200)
  })
})

describe('staff management', () => {
  it('creates a group with a leader, who is moved into it', async () => {
    const admin = await signedIn(ACCOUNTS.admin)
    expect((await admin.post('/api/groups', { name: '' })).status).toBe(400)
    const res = await admin.post('/api/groups', { name: 'KK Samuel', leaderId: 'm8', meetingDay: 6, meetingTime: '16:00', meetingPlace: 'Aula' })
    expect(res.status).toBe(201)
    const g: Group = res.json.groups.find((x: Group) => x.name === 'KK Samuel')
    expect(g).toMatchObject({ leaderId: 'm8', meetingDay: 6, memberIds: ['m8'] })

    // Members can't create groups
    expect((await (await signedIn(ACCOUNTS.timotius)).post('/api/groups', { name: 'X' })).status).toBe(403)
  })

  it('moves members between groups; moving a leader out clears their leadership', async () => {
    const admin = await signedIn(ACCOUNTS.admin)
    expect((await admin.post('/api/groups/1/members', { memberId: 'm11' })).status).toBe(201) // Timotius → KK Daniel
    const boot: Boot = await admin.bootstrap()
    expect(boot.members.find((m) => m.id === 'm11')!.groupId).toBe(1)
    expect(boot.groups.find((g) => g.id === 2)!.leaderId).toBeNull()

    // He is no longer allowed to manage KK Yosua
    const tim = await signedIn(ACCOUNTS.timotius)
    expect((await tim.post('/api/groups/2/announcements', { text: 'x' })).status).toBe(403)
  })

  it('reassigns the leader', async () => {
    const admin = await signedIn(ACCOUNTS.admin)
    const res = await admin.patch('/api/groups/2', { name: 'KK Yosua', leaderId: 'm12' })
    expect(res.status).toBe(200)
    expect(res.json.groups.find((g: Group) => g.id === 2).leaderId).toBe('m12')
  })

  it('deleting a group frees its members and deletes its group-only prayers', async () => {
    const admin = await signedIn(ACCOUNTS.admin)
    const before: Boot = await admin.bootstrap()
    const prayer = groupPrayer(before)!
    expect((await admin.delete('/api/groups/2')).status).toBe(200)
    const after: Boot = await admin.bootstrap()
    expect(after.groups.some((g) => g.id === 2)).toBe(false)
    expect(after.members.filter((m) => ['me', 'm5', 'm7'].includes(m.id)).every((m) => m.groupId === null)).toBe(true)
    expect(after.prayers.some((p) => p.id === prayer.id)).toBe(false)
    expect((await admin.delete('/api/groups/2')).status).toBe(404)

    // Former members now see an empty group list
    expect((await (await signedIn(ACCOUNTS.erick)).bootstrap() as Boot).groups).toEqual([])
  })
})

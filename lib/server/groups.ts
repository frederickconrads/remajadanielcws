import { eq } from 'drizzle-orm'
import { isStaffRole, type MemberRow } from './auth'
import { getDb, schema as s, type DbOrTx } from './db'

export type GroupRow = typeof s.smallGroups.$inferSelect

export type GroupAccess = {
  group: GroupRow
  isStaff: boolean
  isLeader: boolean
  isMember: boolean
  /** Staff or the group's leader: edit details, members, announcements, meetings. */
  canManage: boolean
  canView: boolean
}

/** Loads a group and what `member` may do with it; null when the group doesn't exist. */
export async function getGroupAccess(member: MemberRow, groupId: number, db: DbOrTx = getDb()): Promise<GroupAccess | null> {
  const [group] = await db.select().from(s.smallGroups).where(eq(s.smallGroups.id, groupId)).limit(1)
  if (!group) return null
  const isStaff = isStaffRole(member.role)
  const isLeader = group.leaderId === member.id
  const isMember = member.groupId === groupId
  return { group, isStaff, isLeader, isMember, canManage: isStaff || isLeader, canView: isStaff || isMember }
}

/**
 * Who can see (and therefore pray for / comment on / report) a prayer: everyone for community prayers;
 * for group prayers only that group's members, the author, and staff (moderation).
 */
export function canSeePrayer(member: MemberRow, prayer: { authorId: string; groupId: number | null }): boolean {
  if (prayer.groupId === null) return true
  return isStaffRole(member.role) || prayer.authorId === member.id || member.groupId === prayer.groupId
}

/** Loads a prayer only if `member` may see it (group prayers are invisible to outsiders → treat as 404). */
export async function findVisiblePrayer(member: MemberRow, prayerId: number, db: DbOrTx = getDb()) {
  const [row] = await db
    .select({ id: s.prayers.id, authorId: s.prayers.authorId, groupId: s.prayers.groupId })
    .from(s.prayers)
    .where(eq(s.prayers.id, prayerId))
    .limit(1)
  return row && canSeePrayer(member, row) ? row : null
}

/**
 * Moves a member into `groupId` (or out of any group with null). If they were leading another group,
 * that group loses its leader — a leader must belong to the group they lead.
 */
export async function setMemberGroup(tx: DbOrTx, memberId: string, groupId: number | null) {
  const [current] = await tx.select({ groupId: s.members.groupId }).from(s.members).where(eq(s.members.id, memberId)).limit(1)
  if (current?.groupId != null && current.groupId !== groupId) {
    const [old] = await tx.select({ leaderId: s.smallGroups.leaderId }).from(s.smallGroups).where(eq(s.smallGroups.id, current.groupId)).limit(1)
    if (old?.leaderId === memberId) {
      await tx.update(s.smallGroups).set({ leaderId: null }).where(eq(s.smallGroups.id, current.groupId))
    }
  }
  await tx.update(s.members).set({ groupId }).where(eq(s.members.id, memberId))
}

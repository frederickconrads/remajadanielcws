import { NextResponse } from 'next/server'
import { canEditMediaRole, getSessionMember, isStaffRole, type MemberRow } from './auth'

export function jsonOk<T>(data: T, status = 200) {
  return NextResponse.json(data, { status })
}

export function jsonErr(error: string, status = 400) {
  return NextResponse.json({ error }, { status })
}

export async function requireAuth(): Promise<{ member: MemberRow } | { response: NextResponse }> {
  const member = await getSessionMember()
  if (!member) return { response: jsonErr('Unauthorized', 401) }
  return { member }
}

export async function requireStaff(): Promise<{ member: MemberRow } | { response: NextResponse }> {
  const auth = await requireAuth()
  if ('response' in auth) return auth
  if (!isStaffRole(auth.member.role)) return { response: jsonErr('Forbidden', 403) }
  return auth
}

export async function requireMediaEditor(): Promise<{ member: MemberRow } | { response: NextResponse }> {
  const auth = await requireAuth()
  if ('response' in auth) return auth
  if (!canEditMediaRole(auth.member.role)) return { response: jsonErr('Forbidden', 403) }
  return auth
}

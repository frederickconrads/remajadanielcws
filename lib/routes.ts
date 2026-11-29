export type Page =
  | 'home'
  | 'attendance'
  | 'prayer'
  | 'group'
  | 'profile'
  | 'worship'
  | 'media'
  | 'bible'
  | 'games'
  | 'events'
  | 'about'
  | 'admin'

export const PAGE_PATHS: Record<Page, string> = {
  home: '/',
  prayer: '/prayer',
  group: '/group',
  attendance: '/attendance',
  worship: '/worship',
  media: '/media',
  bible: '/bible',
  games: '/games',
  events: '/events',
  about: '/about',
  admin: '/admin',
  profile: '/profile',
}

export function isRouteActive(pathname: string, href: string) {
  if (href === '/') return pathname === '/'
  return pathname === href || pathname.startsWith(`${href}/`)
}

/** Pages reachable without a session. Everything else (except /api, which authorizes per route) needs login. */
export const PUBLIC_PATHS = ['/welcome', '/login', '/register', '/reset-password'] as const
/** Public pages a signed-in user is sent away from (into the app). /reset-password stays reachable for everyone. */
export const GUEST_ONLY_PATHS = ['/welcome', '/login', '/register'] as const

const matches = (list: readonly string[], pathname: string) => list.some((p) => pathname === p || pathname.startsWith(`${p}/`))
export const isPublicPath = (pathname: string) => matches(PUBLIC_PATHS, pathname)
export const isGuestOnlyPath = (pathname: string) => matches(GUEST_ONLY_PATHS, pathname)

/**
 * Validates a post-login redirect target taken from `?next=`. Only same-origin app paths are allowed
 * (prevents open redirects like `//evil.com` or `/\evil.com`); public pages fall back to home.
 */
export function safeNextPath(next: string | null | undefined): string {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return '/'
  const path = next.split(/[?#]/)[0]
  if (isPublicPath(path)) return '/'
  return next
}

export function loginHref(next?: string): string {
  const target = next ? safeNextPath(next) : '/'
  return target === '/' ? '/login' : `/login?next=${encodeURIComponent(target)}`
}

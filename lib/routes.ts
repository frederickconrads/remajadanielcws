export type Page =
  | 'home'
  | 'attendance'
  | 'prayer'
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

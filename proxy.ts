import { NextResponse, type NextRequest } from 'next/server'
import { isGuestOnlyPath, isPublicPath, safeNextPath } from '@/lib/routes'
import { SESSION_COOKIE, verifySessionToken } from '@/lib/server/crypto'

/**
 * Optimistic route protection (cookie signature + expiry only, no DB lookup — see Next.js auth guide).
 * Real authorization still happens in every route handler via requireAuth()/requireStaff().
 *
 * - Guest on an app page  → /welcome (for "/") or /login?next=<page>
 * - Signed-in user on /welcome, /login, /register → into the app (/reset-password is open to everyone)
 */
export function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl
  const token = req.cookies.get(SESSION_COOKIE)?.value
  let signedIn = false
  if (token) {
    try {
      signedIn = verifySessionToken(token) !== null
    } catch (e) {
      // e.g. SESSION_SECRET missing in production: treat as signed out (login will surface the error)
      console.error('[proxy] session verification failed:', e instanceof Error ? e.message : e)
    }
  }

  if (isPublicPath(pathname)) {
    if (signedIn && isGuestOnlyPath(pathname)) {
      const target = pathname === '/login' ? safeNextPath(req.nextUrl.searchParams.get('next')) : '/'
      return NextResponse.redirect(new URL(target, req.url))
    }
    return NextResponse.next()
  }

  if (!signedIn) {
    if (pathname === '/') return NextResponse.redirect(new URL('/welcome', req.url))
    const url = new URL('/login', req.url)
    url.searchParams.set('next', `${pathname}${search}`)
    const res = NextResponse.redirect(url)
    // Drop an expired/invalid cookie so it isn't re-sent on every request
    if (token) res.cookies.delete(SESSION_COOKIE)
    return res
  }

  return NextResponse.next()
}

export const config = {
  // Everything except API routes (they authorize themselves), Next internals and static files.
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|svg|ico|webp|txt|xml)$).*)'],
}

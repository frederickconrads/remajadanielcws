import { describe, expect, it } from 'vitest'
import { isGuestOnlyPath, isPublicPath, isRouteActive, loginHref, safeNextPath } from '@/lib/routes'

describe('safeNextPath (open-redirect guard)', () => {
  it('keeps in-app paths including query strings', () => {
    expect(safeNextPath('/prayer')).toBe('/prayer')
    expect(safeNextPath('/events/2?x=1')).toBe('/events/2?x=1')
  })

  it.each([
    ['//evil.com'],
    ['/\\evil.com'],
    ['\\evil.com'],
    ['https://evil.com'],
    ['javascript:alert(1)'],
    ['prayer'],
    [''],
    [null],
    [undefined],
  ])('rejects %j', (input) => {
    expect(safeNextPath(input)).toBe('/')
  })

  it('never sends a signed-in user back to a public page', () => {
    expect(safeNextPath('/login')).toBe('/')
    expect(safeNextPath('/welcome?x=1')).toBe('/')
    expect(safeNextPath('/reset-password?token=abc')).toBe('/')
  })
})

describe('public / guest-only paths', () => {
  it('classifies paths', () => {
    expect(isPublicPath('/welcome')).toBe(true)
    expect(isPublicPath('/reset-password')).toBe(true)
    expect(isPublicPath('/prayer')).toBe(false)
    expect(isPublicPath('/loginx')).toBe(false)
    expect(isGuestOnlyPath('/login')).toBe(true)
    expect(isGuestOnlyPath('/reset-password')).toBe(false)
  })
})

describe('loginHref', () => {
  it('encodes the return path', () => {
    expect(loginHref('/prayer?a=1')).toBe('/login?next=%2Fprayer%3Fa%3D1')
    expect(loginHref('/')).toBe('/login')
    expect(loginHref('//evil.com')).toBe('/login')
  })
})

describe('isRouteActive', () => {
  it('matches exact and nested routes, home only exactly', () => {
    expect(isRouteActive('/worship/3', '/worship')).toBe(true)
    expect(isRouteActive('/worshipper', '/worship')).toBe(false)
    expect(isRouteActive('/prayer', '/')).toBe(false)
  })
})

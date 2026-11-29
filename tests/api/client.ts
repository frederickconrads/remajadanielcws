import { inject } from 'vitest'

/** Seeded demo accounts (all use password remda123). */
export const ACCOUNTS = {
  erick: 'erick@remda.local', // newcomer, id "me" — in KK Yosua (group 2)
  grace: 'grace@remda.local', // member, id "m3" — in KK Daniel (group 1)
  dave: 'dave@remda.local', // member, id "m2"
  kevin: 'kevin@remda.local', // team, id "m8" — no group
  admin: 'kak.yosia@remda.local', // admin, id "m9"
  mentor: 'kak.debora@remda.local', // mentor, id "m6" — leads KK Daniel (group 1)
  timotius: 'timotius@remda.local', // team (not staff), id "m11" — leads KK Yosua (group 2)
  natalia: 'natalia@remda.local', // member, id "m7" — in KK Yosua
  hana: 'hana@remda.local', // newcomer, id "m10" — no group
} as const
export const PASSWORD = 'remda123'
export const SEED_PIN = '2026'

let ipCounter = 0

export type Res<T = any> = { status: number; json: T; location: string | null; headers: Headers }

/**
 * A browser-like HTTP session: keeps cookies, never follows redirects (so tests can assert them), and sends
 * its own X-Forwarded-For so rate limits of one session don't leak into another.
 */
export class Session {
  readonly cookies = new Map<string, string>()
  readonly ip = `10.0.${Math.floor(++ipCounter / 250)}.${(ipCounter % 250) + 1}`

  constructor(private readonly base = inject('baseUrl')) {}

  async request<T = any>(method: string, path: string, body?: unknown, extraHeaders: Record<string, string> = {}): Promise<Res<T>> {
    const headers: Record<string, string> = { 'x-forwarded-for': this.ip, ...extraHeaders }
    if (body !== undefined) headers['content-type'] = 'application/json'
    if (this.cookies.size) headers.cookie = [...this.cookies].map(([k, v]) => `${k}=${v}`).join('; ')
    const res = await fetch(this.base + path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      redirect: 'manual',
    })
    for (const raw of res.headers.getSetCookie()) {
      const [pair, ...attrs] = raw.split(';')
      const eq = pair.indexOf('=')
      const name = pair.slice(0, eq).trim()
      const value = pair.slice(eq + 1).trim()
      const expired = attrs.some((a) => /max-age=0/i.test(a) || /expires=thu, 01 jan 1970/i.test(a))
      if (!value || expired) this.cookies.delete(name)
      else this.cookies.set(name, value)
    }
    const text = await res.text()
    let json: any = null
    try { json = text ? JSON.parse(text) : null } catch { json = text }
    return { status: res.status, json, location: res.headers.get('location'), headers: res.headers }
  }

  get<T = any>(path: string) { return this.request<T>('GET', path) }
  post<T = any>(path: string, body?: unknown) { return this.request<T>('POST', path, body ?? {}) }
  patch<T = any>(path: string, body?: unknown) { return this.request<T>('PATCH', path, body ?? {}) }
  delete<T = any>(path: string) { return this.request<T>('DELETE', path) }

  /** Logs in and throws if it fails (use `post('/api/auth/login', …)` to assert failures). */
  async login(email: string, password = PASSWORD) {
    const res = await this.post('/api/auth/login', { email, password })
    if (res.status !== 200) throw new Error(`login ${email} failed: ${res.status} ${JSON.stringify(res.json)}`)
    return res.json
  }

  async bootstrap() {
    return (await this.get('/api/bootstrap')).json
  }

  /** Path part of a redirect Location header ("/login?next=…"), or null. */
  redirectPath(res: Res): string | null {
    if (!res.location) return null
    const u = new URL(res.location, this.base)
    return u.pathname + u.search
  }
}

export async function signedIn(email: string, password = PASSWORD) {
  const s = new Session()
  await s.login(email, password)
  return s
}

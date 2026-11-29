/** Client helpers for public auth pages that don't need the bootstrap store. */

export async function checkResetToken(token: string): Promise<{ valid: boolean; name?: string }> {
  try {
    const res = await fetch(`/api/auth/reset-password?token=${encodeURIComponent(token)}`, { cache: 'no-store' })
    return (await res.json()) as { valid: boolean; name?: string }
  } catch {
    return { valid: false }
  }
}

export async function submitPasswordReset(token: string, password: string): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const res = await fetch('/api/auth/reset-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, password }),
    })
    const data = (await res.json().catch(() => ({}))) as { error?: string }
    return res.ok ? { ok: true } : { ok: false, error: data.error || `Request failed (${res.status})` }
  } catch {
    return { ok: false, error: 'Network error' }
  }
}

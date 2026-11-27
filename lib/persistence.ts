const STORAGE_KEY = 'remda_demo_state_v1'

export function readStorage(): Record<string, unknown> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {}
  } catch {
    return {}
  }
}

export function patchStorage(partial: Record<string, unknown>) {
  try {
    const current = readStorage()
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...current, ...partial }))
  } catch {
    // Ignore storage quota or private mode errors
  }
}

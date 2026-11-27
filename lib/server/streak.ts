const DAY_MS = 24 * 60 * 60 * 1000
const WIB_OFFSET_MS = 7 * 60 * 60 * 1000

/**
 * Monday-based week number in WIB (UTC+7).
 * Day 0 of the Unix epoch (1970-01-01) is a Thursday, so +3 aligns weeks to Monday.
 */
export function weekIndexWIB(ms: number): number {
  const day = Math.floor((ms + WIB_OFFSET_MS) / DAY_MS)
  return Math.floor((day + 3) / 7)
}

/**
 * Next attendance streak (in weeks) after a check-in at `nowMs`.
 * - same week as the previous check-in → unchanged (min 1)
 * - the week right after → +1
 * - no recorded check-in yet → current + 1 (new users have 0; keeps seeded demo streaks meaningful)
 * - otherwise (a gap of 2+ weeks) → 1
 */
export function nextStreak(current: number, lastCheckInIso: string | null, nowMs = Date.now()): number {
  if (!lastCheckInIso) return current + 1
  const last = Date.parse(lastCheckInIso)
  if (Number.isNaN(last)) return 1
  const diff = weekIndexWIB(nowMs) - weekIndexWIB(last)
  if (diff <= 0) return Math.max(current, 1)
  if (diff === 1) return current + 1
  return 1
}

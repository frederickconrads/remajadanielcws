'use client'
import { useEffect, useState } from 'react'

/**
 * Current time that re-renders every `intervalMs`, so time-derived UI (countdowns, "upcoming/past" badges)
 * stays correct while a page is left open. Pages render only after bootstrap (client-side), so reading
 * Date.now() during render is hydration-safe here.
 */
export function useNow(intervalMs = 60_000): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs)
    return () => clearInterval(id)
  }, [intervalMs])
  return now
}

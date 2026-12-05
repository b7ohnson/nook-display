import { useState, useEffect, useCallback } from 'react'

const SHOWN_KEY = 'nook_brief_shown' // YYYY-MM-DD of the last day it appeared
const CHECK_MS  = 30 * 1000
// If the display was off or asleep at the brief time, it still shows when it
// comes back within this window, but not in the afternoon.
const LATE_WINDOW_MS = 60 * 60 * 1000

const pad = n => String(n).padStart(2, '0')
const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

function briefMoment(time) {
  const [h, m] = (time || '10:00').split(':').map(Number)
  const d = new Date()
  d.setHours(Number.isFinite(h) ? h : 10, Number.isFinite(m) ? m : 0, 0, 0)
  return d
}

function readShown() {
  try { return localStorage.getItem(SHOWN_KEY) } catch { return null }
}
function writeShown(day) {
  try { localStorage.setItem(SHOWN_KEY, day) } catch { /* private mode */ }
}

/**
 * Opens the daily brief once a day at `time` (local "HH:MM"). The day it was
 * shown is remembered in localStorage, so a reload at 10:05 doesn't bring it
 * back after someone closed it. `show()` opens it any time (Settings).
 */
export function useDailyBrief({ enabled = true, time = '10:00' } = {}) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!enabled) return
    const check = () => {
      const now = new Date()
      const at = briefMoment(time)
      const today = dayKey(now)
      if (readShown() === today) return
      if (now >= at && now - at < LATE_WINDOW_MS) {
        writeShown(today)
        setOpen(true)
      }
    }
    check()
    const t = setInterval(check, CHECK_MS)
    document.addEventListener('visibilitychange', check)
    return () => {
      clearInterval(t)
      document.removeEventListener('visibilitychange', check)
    }
  }, [enabled, time])

  const show  = useCallback(() => setOpen(true), [])
  const close = useCallback(() => setOpen(false), [])

  return { open, show, close }
}

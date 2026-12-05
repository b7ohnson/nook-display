import { useEffect, useMemo } from 'react'
import { useMeals } from '../hooks/useMeals'
import { useTasks } from '../hooks/useTasks'
import { useWeather } from '../hooks/useWeather'
import { useToday } from '../hooks/useToday'
import { eventDates } from '../hooks/useGoogleCalendar'
import { familyMembers } from '../data/mockData'
import { noteFor } from '../data/motivationNotes'
import { WeatherIcon } from './Icons'

// The masthead name is a setting (Settings > Daily brief), not hard-coded,
// so a family can use their own without it landing in this public repo.
export const DEFAULT_TITLE = 'The NooK Daily'

const MEAL_TYPES = ['Breakfast', 'Lunch', 'Dinner']
const MAX_EVENTS = 7
const MAX_CHORES = 4

function fmtTime(t) {
  if (!t) return 'All day'
  const [h, m] = t.split(':').map(Number)
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`
}

function greeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

/**
 * Full-screen summary of the family's day: today's calendar, meals, open
 * chores and the weather. Shown once a day at the time set in Settings, and
 * on demand from Settings. Read-only: tapping anywhere closes it, and it
 * closes itself after a while so the normal view (or the slideshow) returns.
 *
 * Data comes from the same hooks the rest of the display uses; nothing new is
 * stored. Calendar events are passed in from App, which already holds them.
 */
export default function DailyBrief({ events = [], title, onClose, autoCloseMs }) {
  const today = useToday()
  const { meals } = useMeals()
  const { tasks } = useTasks()
  const { weather: w } = useWeather()

  useEffect(() => {
    if (!autoCloseMs) return
    const t = setTimeout(onClose, autoCloseMs)
    return () => clearTimeout(t)
  }, [autoCloseMs, onClose])

  useEffect(() => {
    const onKey = e => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  // Multi-day events count on every day they cover; only their first day has
  // a meaningful start time. Timed events come first, in order, so a pile of
  // all-day items (school due dates, holidays) can't push them off the card.
  const todayEvents = useMemo(() => events
    .filter(e => eventDates(e).includes(today))
    .map(e => (e.date === today ? e : { ...e, time: null }))
    .sort((a, b) => {
      if (!a.time !== !b.time) return a.time ? -1 : 1
      return (a.time || '').localeCompare(b.time || '')
    }),
  [events, today])

  const timed   = todayEvents.filter(e => e.time)
  const untimed = todayEvents.filter(e => !e.time)

  // The front-page headline is the day's first timed event; failing that, the
  // all-day pile; failing that, a quiet day.
  const headline = timed.length
    ? `${timed[0].title} at ${fmtTime(timed[0].time)}`
    : untimed.length
      ? (untimed.length === 1 ? untimed[0].title : `${untimed.length} items on today's calendar`)
      : 'A clear day on the calendar'
  const deck = [
    timed.length   ? `${timed.length} scheduled ${timed.length === 1 ? 'event' : 'events'}` : null,
    untimed.length ? `${untimed.length} all-day ${untimed.length === 1 ? 'item' : 'items'}` : null,
  ].filter(Boolean).join(' · ') || 'Nothing scheduled. Make the most of it.'

  const shownEvents = todayEvents.slice(0, MAX_EVENTS)
  const moreEvents  = todayEvents.length - shownEvents.length

  const todayMeals = meals[today] || {}

  const [y, mo, d] = today.split('-').map(Number)
  const dateLabel = new Date(y, mo - 1, d).toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
  })

  return (
    <div
      className="brief"
      role="dialog"
      aria-modal="true"
      aria-label="Today's brief"
      onClick={onClose}
    >
      <header className="brief-mast">
        <div className="brief-ear">
          <div className="brief-ear__label">{greeting()}</div>
          <div className="brief-ear__text">Morning edition</div>
        </div>
        <div className="brief-title">{title || DEFAULT_TITLE}</div>
        <div className="brief-ear brief-ear--weather">
          {w ? (
            <>
              <WeatherIcon kind={w.kind} night={w.night} size={44} />
              <div>
                <div className="brief-ear__temp">{w.temp}°</div>
                <div className="brief-ear__text">{w.condition}</div>
                <div className="brief-ear__text">High {w.high}° · Low {w.low}°</div>
              </div>
            </>
          ) : (
            <div className="brief-ear__text">Forecast unavailable</div>
          )}
        </div>
      </header>
      <div className="brief-dateline">{dateLabel}</div>

      <div className="brief-lead">
        <h1 className="brief-headline">{headline}</h1>
        <p className="brief-deck">{deck}</p>
      </div>

      <div className="brief-cols">
        <section className="brief-col brief-col--schedule">
          <h2 className="brief-kicker">Today's schedule</h2>
          {shownEvents.length === 0 ? (
            <p className="brief-empty">Nothing on the calendar today</p>
          ) : (
            <ul className="brief-list">
              {shownEvents.map(e => (
                <li key={e.id} className="brief-event">
                  <span className="brief-event__time">{fmtTime(e.time)}</span>
                  <span className="brief-event__dot" style={{ background: e.color }} />
                  <span className="brief-event__title">{e.title}</span>
                </li>
              ))}
              {moreEvents > 0 && <li className="brief-more">+{moreEvents} more on the calendar</li>}
            </ul>
          )}
        </section>

        <section className="brief-col">
          <h2 className="brief-kicker">On the menu</h2>
          <ul className="brief-list">
            {MEAL_TYPES.map(type => {
              const meal = todayMeals[type.toLowerCase()]
              return (
                <li key={type} className="brief-meal">
                  <span className="brief-meal__type">{type}</span>
                  <span className={`brief-meal__name${meal ? '' : ' brief-meal__name--empty'}`}>
                    {meal || 'Not planned'}
                  </span>
                </li>
              )
            })}
          </ul>
        </section>

        <section className="brief-col">
          <h2 className="brief-kicker">Chores report</h2>
          {familyMembers.map(m => {
            const open = (tasks[m.id] || []).filter(t => !t.done)
            return (
              <div key={m.id} className="brief-chores">
                <div className="brief-chores__who">
                  {m.name}
                  <span className="brief-chores__count">
                    {open.length === 0 ? 'all done' : `${open.length} to do`}
                  </span>
                </div>
                {open.length > 0 && (
                  <ul className="brief-list brief-list--tight">
                    {open.slice(0, MAX_CHORES).map(t => (
                      <li key={t.id} className="brief-chore">{t.task}</li>
                    ))}
                    {open.length > MAX_CHORES && (
                      <li className="brief-more">+{open.length - MAX_CHORES} more</li>
                    )}
                  </ul>
                )}
              </div>
            )
          })}
        </section>
      </div>

      <aside className="brief-notes" aria-label="Notes for today">
        {familyMembers.map(m => (
          <div key={m.id} className="brief-note">
            <div className="brief-note__who">A note for {m.name}</div>
            <p className="brief-note__text">{noteFor(m.id, today)}</p>
          </div>
        ))}
      </aside>

      <div className="brief-hint">Tap anywhere to close</div>
    </div>
  )
}

import { useEffect, useMemo } from 'react'
import { useMeals } from '../hooks/useMeals'
import { useTasks } from '../hooks/useTasks'
import { useWeather } from '../hooks/useWeather'
import { useToday } from '../hooks/useToday'
import { eventDates } from '../hooks/useGoogleCalendar'
import { familyMembers } from '../data/mockData'
import { WeatherIcon } from './Icons'

const MEAL_TYPES = ['Breakfast', 'Lunch', 'Dinner']
const MAX_EVENTS = 8
const MAX_CHORES = 5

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
export default function DailyBrief({ events = [], onClose, autoCloseMs }) {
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

  const shownEvents = todayEvents.slice(0, MAX_EVENTS)
  const moreEvents  = todayEvents.length - shownEvents.length

  const todayMeals = meals[today] || {}

  const [y, mo, d] = today.split('-').map(Number)
  const dateLabel = new Date(y, mo - 1, d).toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric',
  })

  return (
    <div
      className="brief"
      role="dialog"
      aria-modal="true"
      aria-label="Today's brief"
      onClick={onClose}
    >
      <header className="brief-head">
        <div>
          <div className="brief-greeting">{greeting()}</div>
          <div className="brief-date">{dateLabel}</div>
        </div>
        {w && (
          <div className="brief-weather">
            <WeatherIcon kind={w.kind} night={w.night} size={64} />
            <div>
              <div className="brief-weather__temp">{w.temp}°</div>
              <div className="brief-weather__cond">{w.condition}</div>
              <div className="brief-weather__range">High {w.high}° · Low {w.low}°</div>
            </div>
          </div>
        )}
      </header>

      <div className="brief-grid">
        <section className="brief-card brief-card--schedule">
          <h2 className="brief-card__title">Today's schedule</h2>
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
              {moreEvents > 0 && <li className="brief-more">+{moreEvents} more</li>}
            </ul>
          )}
        </section>

        <section className="brief-card">
          <h2 className="brief-card__title">Meals</h2>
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

        <section className="brief-card">
          <h2 className="brief-card__title">Chores</h2>
          {familyMembers.map(m => {
            const open = (tasks[m.id] || []).filter(t => !t.done)
            return (
              <div key={m.id} className="brief-chores">
                <div className="brief-chores__who">
                  <span className="brief-event__dot" style={{ background: m.color }} />
                  {m.name}
                </div>
                {open.length === 0 ? (
                  <p className="brief-empty brief-empty--small">All done</p>
                ) : (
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

      <div className="brief-hint">Tap anywhere to close</div>
    </div>
  )
}

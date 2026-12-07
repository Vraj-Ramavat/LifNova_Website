import { VAPID_PUBLIC_KEY } from './config'
import { pad } from './util'

export const KINDS = [
  { id: 'custom', label: 'Custom', icon: '🔔', link: '/app/reminders' },
  { id: 'task', label: 'Task', icon: '☰', link: '/app/planner' },
  { id: 'habit', label: 'Habit', icon: '✓', link: '/app/habits' },
  { id: 'workout', label: 'Workout', icon: '💪', link: '/app/fitness' },
  { id: 'water', label: 'Water', icon: '💧', link: '/app/fitness' },
  { id: 'goal', label: 'Goal', icon: '◎', link: '/app/goals' },
]
export const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] // ISO 1..7

export const browserTz = () => {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata' } catch { return 'Asia/Kolkata' }
}

/** Next time (Date) the reminder fires after `from`, in the browser's local time. */
export function nextOccurrence(r, from = new Date()) {
  if (!r.enabled) return null
  const [h, m] = r.time_of_day.slice(0, 5).split(':').map(Number)
  if (r.repeat === 'once') {
    if (!r.on_date) return null
    const [y, mo, d] = r.on_date.split('-').map(Number)
    const t = new Date(y, mo - 1, d, h, m, 0, 0)
    return t > from ? t : null
  }
  for (let i = 0; i < 9; i++) {
    const t = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i, h, m, 0, 0)
    const iso = ((t.getDay() + 6) % 7) + 1
    if (t > from && (r.repeat === 'daily' || (r.days || []).includes(iso))) return t
  }
  return null
}

export function describeRepeat(r) {
  const time = fmtTime(r.time_of_day)
  if (r.repeat === 'daily') return `Every day · ${time}`
  if (r.repeat === 'days') {
    const ds = [...(r.days || [])].sort()
    if (ds.join() === '1,2,3,4,5') return `Weekdays · ${time}`
    if (ds.join() === '6,7') return `Weekends · ${time}`
    return `${ds.map((d) => DAY_LABELS[d - 1]).join(', ')} · ${time}`
  }
  if (!r.on_date) return time
  const [y, m, d] = r.on_date.split('-').map(Number)
  return `${new Date(y, m - 1, d).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })} · ${time}`
}

export function fmtTime(t) {
  const [h, m] = t.slice(0, 5).split(':').map(Number)
  return new Date(2000, 0, 1, h, m).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })
}

export function fmtNext(d) {
  if (!d) return 'Done'
  const now = new Date()
  const sameDay = d.toDateString() === now.toDateString()
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).toDateString() === d.toDateString()
  const time = d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })
  if (sameDay) return `Today, ${time}`
  if (tomorrow) return `Tomorrow, ${time}`
  return `${d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}, ${time}`
}

/* ------------------------------------------------------------ calendar */
const ICS_DAYS = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU']
const stamp = (d) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`
const utcStamp = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
const rrule = (r) =>
  r.repeat === 'daily' ? 'RRULE:FREQ=DAILY'
    : r.repeat === 'days' ? `RRULE:FREQ=WEEKLY;BYDAY=${[...r.days].sort().map((d) => ICS_DAYS[d - 1]).join(',')}`
      : ''
const firstStart = (r) => nextOccurrence({ ...r, enabled: true }, new Date(Date.now() - 60000)) || new Date()
const esc = (s = '') => s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1')

/** .ics file with a real alarm at the start time — opens in Apple/Google/Outlook calendars */
export function icsFor(r) {
  const start = firstStart(r)
  const end = new Date(start.getTime() + 15 * 60000)
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//LIFNOVA//Reminders//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${r.id || Date.now()}@lifnova`,
    `DTSTAMP:${utcStamp(new Date())}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(end)}`,
    rrule(r),
    `SUMMARY:${esc(r.title)}`,
    `DESCRIPTION:${esc((r.body ? r.body + '\n' : '') + 'From LIFNOVA — ' + window.location.origin + (r.link || '/app'))}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(r.title)}`, 'TRIGGER:PT0M', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR',
  ].filter(Boolean)
  return lines.join('\r\n')
}

export function downloadIcs(r) {
  const blob = new Blob([icsFor(r)], { type: 'text/calendar;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `${(r.title || 'reminder').replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.ics`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 4000)
}

export function googleCalendarUrl(r) {
  const start = firstStart(r)
  const end = new Date(start.getTime() + 15 * 60000)
  const p = new URLSearchParams({
    action: 'TEMPLATE',
    text: r.title,
    dates: `${stamp(start)}/${stamp(end)}`,
    ctz: r.tz || browserTz(),
    details: `${r.body ? r.body + '\n\n' : ''}From LIFNOVA — ${window.location.origin}${r.link || '/app'}`,
  })
  const rr = rrule(r)
  if (rr) p.set('recur', rr)
  return `https://calendar.google.com/calendar/render?${p.toString()}`
}

/* ------------------------------------------------------------ push */
export const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
export const isStandalone = () => window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true
export const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

export function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}))
}

const b64ToBytes = (b64) => {
  const s = (b64 + '='.repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/')
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
}

export async function currentSubscription() {
  if (!pushSupported()) return null
  const reg = await navigator.serviceWorker.getRegistration()
  return reg ? reg.pushManager.getSubscription() : null
}

/** Ask permission and register this device for push. Returns the subscription JSON. */
export async function enablePush(localOnly = false) {
  if (!pushSupported()) throw new Error(isIOS() && !isStandalone()
    ? 'On iPhone, first tap Share → “Add to Home Screen”, open LIFNOVA from there, then enable reminders.'
    : 'This browser doesn’t support notifications.')
  if (!VAPID_PUBLIC_KEY && !localOnly) throw new Error('Push isn’t set up yet: add VITE_VAPID_PUBLIC_KEY in Vercel (see supabase/README-reminders.md).')
  const perm = await Notification.requestPermission()
  if (perm !== 'granted') throw new Error('Notifications are blocked. Allow them for this site in your browser settings, then try again.')
  const reg = await navigator.serviceWorker.register('/sw.js')
  await navigator.serviceWorker.ready
  if (localOnly) return null // local mode: the open app shows notifications itself
  let sub = await reg.pushManager.getSubscription()
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(VAPID_PUBLIC_KEY) })
  return sub.toJSON()
}

export async function disablePush() {
  const sub = await currentSubscription()
  if (!sub) return null
  const endpoint = sub.endpoint
  await sub.unsubscribe()
  return endpoint
}

/** Show a notification right now through the service worker (test button & local mode). */
export async function showLocal(payload) {
  const reg = await navigator.serviceWorker.ready
  if (reg.active) reg.active.postMessage({ type: 'show', payload })
  else await reg.showNotification(payload.title, { body: payload.body, icon: '/icons/icon-192.png' })
}

export const uid = () =>
  Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4)

export const pad = (n) => String(n).padStart(2, '0')

/** Local-date key, e.g. 2026-12-07 */
export const dayKey = (d = new Date()) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export const fromKey = (k) => {
  const [y, m, d] = k.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export const addDays = (d, n) => {
  const x = new Date(d)
  x.setDate(x.getDate() + n)
  return x
}

/** Monday of the week containing d */
export const weekStart = (d = new Date()) => {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  const wd = (x.getDay() + 6) % 7
  return addDays(x, -wd)
}

export const weekDays = (d = new Date()) => {
  const s = weekStart(d)
  return Array.from({ length: 7 }, (_, i) => addDays(s, i))
}

export const isoWeek = (d = new Date()) => {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
  const n = t.getUTCDay() || 7
  t.setUTCDate(t.getUTCDate() + 4 - n)
  const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1))
  return Math.ceil(((t - y0) / 86400000 + 1) / 7)
}

export const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export const longDate = (d = new Date()) =>
  d.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))

export const pct = (n) => `${Math.round(n)}%`

export const greeting = (d = new Date()) => {
  const h = d.getHours()
  if (h < 5) return 'Still up'
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

export const inr = (n) => '₹' + Number(n).toLocaleString('en-IN')

/** Progress (0-100) of a goal: measurable goals use current/target, others milestones */
export function goalProgress(g) {
  if (!g) return 0
  if (g.target && Number(g.target) > 0) return clamp((Number(g.current) || 0) / Number(g.target)) * 100
  const ms = g.milestones || []
  if (!ms.length) return g.done ? 100 : 0
  return (ms.filter((m) => m.done).length / ms.length) * 100
}

export const isGoalDone = (g) => goalProgress(g) >= 100

/** Consecutive active days ending today (or yesterday if today is not active yet) */
export function streakFrom(activity = {}) {
  let d = new Date()
  if (!activity[dayKey(d)]) d = addDays(d, -1)
  let n = 0
  while (activity[dayKey(d)]) {
    n++
    d = addDays(d, -1)
  }
  return n
}

export function longestStreak(activity = {}) {
  const keys = Object.keys(activity).filter((k) => activity[k]).sort()
  let best = 0, cur = 0, prev = null
  for (const k of keys) {
    const d = fromKey(k)
    if (prev && dayKey(addDays(prev, 1)) === k) cur++
    else cur = 1
    best = Math.max(best, cur)
    prev = d
  }
  return best
}

/** Resize an image File to a data URL (max side `max`) */
export function fileToDataUrl(file, max = 900, quality = 0.85) {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onerror = reject
    r.onload = () => {
      const img = new Image()
      img.onload = () => {
        const s = Math.min(1, max / Math.max(img.width, img.height))
        const c = document.createElement('canvas')
        c.width = Math.round(img.width * s)
        c.height = Math.round(img.height * s)
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
        resolve(c.toDataURL('image/jpeg', quality))
      }
      img.onerror = reject
      img.src = r.result
    }
    r.readAsDataURL(file)
  })
}

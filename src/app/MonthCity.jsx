import { useMemo, useState } from 'react'
import { DOW, MONTHS, dayKey, fromKey } from '../lib/util'

/** wins on a day = steps done + habits ticked + workouts (or more, if milestones/progress were logged) */
export function dayStats(doc, k) {
  const tasks = doc.tasks.filter((t) => t.date === k)
  const habits = doc.habits.filter((h) => h.log[k])
  const workouts = doc.fitness.workouts.filter((w) => w.date === k)
  const deadlines = doc.goals.filter((g) => g.deadline === k)
  const counted = tasks.filter((t) => t.done).length + habits.length + workouts.length
  // same number the 365-day heatmap shows (also counts milestones and recorded progress)
  const wins = Math.max(counted, doc.activity?.[k] || 0)
  return { tasks, tasksDone: tasks.filter((t) => t.done).length, habits, workouts, deadlines, wins, other: wins - counted }
}

/**
 * The month as a little glass city: one block per day, taller = more wins.
 * Rotate / tilt / zoom only with the on-screen buttons — scrolling never moves it.
 */
export default function MonthCity({ doc, reminders = [], selected, onSelect }) {
  const sel = fromKey(selected || dayKey())
  const [view, setView] = useState({ y: sel.getFullYear(), m: sel.getMonth() })
  const [spin, setSpin] = useState(-38)
  const [tilt, setTilt] = useState(56)
  const [zoom, setZoom] = useState(1)
  const today = dayKey()

  const cells = useMemo(() => {
    const first = new Date(view.y, view.m, 1)
    const lead = (first.getDay() + 6) % 7
    const n = new Date(view.y, view.m + 1, 0).getDate()
    const out = Array(lead).fill(null)
    for (let d = 1; d <= n; d++) {
      const k = dayKey(new Date(view.y, view.m, d))
      const s = dayStats(doc, k)
      const rem = reminders.filter((r) => r.enabled && r.repeat === 'once' && r.on_date === k)
      out.push({ k, d, ...s, rem })
    }
    while (out.length % 7) out.push(null)
    return out
  }, [doc, reminders, view])

  const max = Math.max(4, ...cells.filter(Boolean).map((c) => c.wins))
  const monthWins = cells.filter(Boolean).reduce((s, c) => s + c.wins, 0)
  const activeDays = cells.filter((c) => c && c.wins > 0).length
  const go = (dir) => setView((v) => { const d = new Date(v.y, v.m + dir, 1); return { y: d.getFullYear(), m: d.getMonth() } })
  const picked = cells.find((c) => c && c.k === selected)

  return (
    <div className="mc">
      <div className="mc-top">
        <div className="row">
          <button className="icon-btn" onClick={() => go(-1)} aria-label="Previous month">‹</button>
          <b className="mc-title">{MONTHS[view.m]} {view.y}</b>
          <button className="icon-btn" onClick={() => go(1)} aria-label="Next month">›</button>
        </div>
        <span className="mono small muted">{monthWins} wins · {activeDays} active days</span>
      </div>

      <div className="mc-wrap">
        <div className="mc-stage" aria-label={`${MONTHS[view.m]} ${view.y} as 3D blocks`}>
          <div className="mc-city" style={{ transform: `scale(${zoom}) rotateX(${tilt}deg) rotateZ(${spin}deg)` }}>
            {DOW.map((d) => <span key={d} className="mc-dow mono">{d.slice(0, 2)}</span>)}
            {cells.map((c, i) => {
              if (!c) return <span key={'e' + i} className="mc-gap" />
              const future = c.k > today
              const h = c.wins ? 8 + (c.wins / max) * 70 : 0
              return (
                <button key={c.k} className={`mc-cell ${c.k === today ? 'today' : ''} ${c.k === selected ? 'sel' : ''} ${future ? 'future' : ''} ${h ? '' : 'flat'}`}
                  style={{ '--h': `${h}px` }} onClick={() => onSelect(c.k)}
                  aria-label={`${fromKey(c.k).toDateString()}: ${c.wins} wins${c.deadlines.length ? ', goal deadline' : ''}${c.rem.length ? ', reminder' : ''}`}>
                  <i className="mc-base" />
                  {h > 0 && <><i className="mc-f mc-s" /><i className="mc-f mc-n" /><i className="mc-f mc-e" /><i className="mc-f mc-w" /></>}
                  <span className="mc-top-face"><b>{c.d}</b>{(c.deadlines.length > 0 || c.rem.length > 0) && <em>{c.deadlines.length ? '🎯' : ''}{c.rem.length ? '🔔' : ''}</em>}</span>
                </button>
              )
            })}
          </div>
        </div>
        <div className="mc-ctl" aria-label="3D view controls">
          <button className="icon-btn" onClick={() => setSpin((s) => s - 20)} aria-label="Rotate left">↺</button>
          <button className="icon-btn" onClick={() => setSpin((s) => s + 20)} aria-label="Rotate right">↻</button>
          <button className="icon-btn" onClick={() => setTilt((t) => (t > 20 ? 0 : 56))} aria-label="Toggle flat or 3D" title="Flat / 3D">{tilt ? '▭' : '◇'}</button>
          <button className="icon-btn" onClick={() => setZoom((z) => Math.min(1.5, +(z + 0.1).toFixed(2)))} aria-label="Zoom in">+</button>
          <button className="icon-btn" onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.1).toFixed(2)))} aria-label="Zoom out">−</button>
          <button className="icon-btn" onClick={() => { setSpin(-38); setTilt(56); setZoom(1) }} aria-label="Reset view">○</button>
        </div>
      </div>

      <div className="mc-legend mono small muted"><span><i className="lg-h" /> taller = more wins</span><span><i className="lg-t" /> today</span><span>🎯 goal deadline</span><span>🔔 reminder</span></div>

      {picked && (
        <div className="mc-detail">
          <div className="row between">
            <b>{fromKey(picked.k).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</b>
            <span className="mono small">{picked.wins} win{picked.wins === 1 ? '' : 's'}</span>
          </div>
          <ul>
            <li>☰ {picked.tasksDone}/{picked.tasks.length} steps done</li>
            <li>✓ {picked.habits.length} habit{picked.habits.length === 1 ? '' : 's'} ticked{picked.habits.length ? ` — ${picked.habits.map((h) => h.name).join(', ')}` : ''}</li>
            <li>💪 {picked.workouts.length ? picked.workouts.map((w) => `${w.type} ${w.min} min`).join(', ') : 'No workout'}</li>
            {picked.other > 0 && <li>✦ {picked.other} other win{picked.other === 1 ? '' : 's'} — milestones and recorded progress</li>}
            {picked.deadlines.map((g) => <li key={g.id}>🎯 Deadline: {g.title}</li>)}
            {picked.rem.map((r) => <li key={r.id}>🔔 {r.title} at {r.time_of_day.slice(0, 5)}</li>)}
          </ul>
        </div>
      )}
    </div>
  )
}

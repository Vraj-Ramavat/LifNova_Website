import MonthCity from '../MonthCity'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../../lib/store'
import { DOW, addDays, dayKey, fromKey, longDate, uid, weekDays } from '../../lib/util'
import { Card, Check, FocusTimer, PageHead, Stat } from '../ui'
import { scheduleAction, suggestedSteps, toggleTask } from '../helpers'

export default function Planner() {
  const { doc, update, bump, reminders } = useStore()
  const [mode, setMode] = useState('week')
  const [ref, setRef] = useState(new Date())
  const [sel, setSel] = useState(dayKey())
  const [title, setTitle] = useState('')
  const [goalId, setGoalId] = useState('')
  const [min, setMin] = useState(20)
  const days = weekDays(ref)
  const tasks = doc.tasks.filter((t) => t.date === sel)
  const weekKeys = days.map(dayKey)
  const weekTasks = doc.tasks.filter((t) => weekKeys.includes(t.date))
  const steps = suggestedSteps(doc)
  const goalById = Object.fromEntries(doc.goals.map((g) => [g.id, g]))

  return (
    <div className="page">
      <PageHead kicker={`${days[0].toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} – ${days[6].toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`} title="Know exactly what to do next">
        <div className="seg" role="tablist" aria-label="Calendar view">
          <button role="tab" aria-selected={mode === 'week'} className={mode === 'week' ? 'on' : ''} onClick={() => setMode('week')}>Week</button>
          <button role="tab" aria-selected={mode === 'month'} className={mode === 'month' ? 'on' : ''} onClick={() => setMode('month')}>Month · 3D</button>
        </div>
        {mode === 'week' && <>
          <button className="icon-btn" onClick={() => setRef(addDays(ref, -7))} aria-label="Previous week">‹</button>
          <button className="btn btn-ghost btn-xs" onClick={() => { setRef(new Date()); setSel(dayKey()) }}>Today</button>
          <button className="icon-btn" onClick={() => setRef(addDays(ref, 7))} aria-label="Next week">›</button>
        </>}
      </PageHead>
      {mode === 'month' && (
        <Card>
          <MonthCity doc={doc} reminders={reminders} selected={sel} onSelect={setSel} />
          <div className="row end"><button className="btn btn-lav btn-sm" onClick={() => { setRef(fromKey(sel)); setMode('week') }}>Plan this day →</button></div>
        </Card>
      )}
      {mode === 'week' && <>
      <div className="week-strip">
        {days.map((d, i) => {
          const k = dayKey(d)
          const n = doc.tasks.filter((t) => t.date === k)
          return (
            <button key={k} className={`day ${sel === k ? 'on' : ''} ${k === dayKey() ? 'today' : ''}`} onClick={() => setSel(k)}>
              <span className="mono">{DOW[i]}</span><b>{d.getDate()}</b>
              <small>{n.length ? `${n.filter((t) => t.done).length}/${n.length}` : '·'}</small>
            </button>
          )
        })}
      </div>
      <div className="home-grid">
        <Card kicker={sel === dayKey() ? 'Today' : 'Day'} title={longDate(new Date(sel))} action={<span className="mono muted">{tasks.filter((t) => !t.done).length} open · {tasks.filter((t) => t.done).length} done</span>}>
          <ul className="tasks">
            {tasks.map((t) => (
              <li key={t.id} className={t.done ? 'done' : ''}>
                <Check on={t.done} onClick={() => update((d) => toggleTask(d, t.id, bump))} label={t.title} />
                <div><b>{t.title}</b><small className="muted">{goalById[t.goalId]?.title || 'Personal'} · {t.min} min</small></div>
                {!t.done && sel >= dayKey() && <Link className="bell" to={`/app/reminders?new=1&kind=task&repeat=once&date=${sel}&link=/app/planner&title=${encodeURIComponent(t.title)}`} title="Remind me" aria-label={`Set a reminder for ${t.title}`}>🔔</Link>}
                <button className="x" onClick={() => update((d) => { d.tasks = d.tasks.filter((x) => x.id !== t.id) })} aria-label="Remove">×</button>
              </li>
            ))}
            {!tasks.length && <li className="muted">No steps yet — add one below, or accept a suggestion.</li>}
          </ul>
          <form className="add-task" onSubmit={(e) => { e.preventDefault(); if (!title.trim()) return; update((d) => d.tasks.push({ id: uid(), title: title.trim(), goalId: goalId || null, min: Number(min) || 15, date: sel, done: false })); setTitle('') }}>
            <input className="input grow" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Add a step for this day" />
            <select className="select" value={goalId} onChange={(e) => setGoalId(e.target.value)} aria-label="Goal"><option value="">Personal</option>{doc.goals.map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}</select>
            <input className="input mins" type="number" min="5" step="5" value={min} onChange={(e) => setMin(e.target.value)} aria-label="Minutes" />
            <button className="btn btn-lav btn-sm">Add</button>
          </form>
          <p className="hand footnote left">three steps, not thirty</p>
        </Card>
        <div className="stack">
          <Card kicker="Suggested next steps" title="From your goals">
            {steps.length ? steps.map((s) => (
              <div key={s.id} className="suggest">
                <div><b>{s.t}</b><small className="muted">{s.min} min · {s.goalTitle}</small></div>
                <div className="row">
                  <button className="btn btn-lav btn-xs" onClick={() => update((d) => scheduleAction(d, s, sel))}>Accept</button>
                  <button className="btn btn-ghost btn-xs" onClick={() => update((d) => d.dismissed.push(s.id))}>Dismiss</button>
                </div>
              </div>
            )) : <p className="muted">All caught up. Add steps to your goals’ action plans for more suggestions.</p>}
          </Card>
          <Card kicker="This week"><div className="stats mini">
            <Stat label="Planned" value={weekTasks.length} /><Stat label="Completed" value={weekTasks.filter((t) => t.done).length} /><Stat label="Open goals" value={doc.goals.length} />
          </div></Card>
          <Card><FocusTimer /></Card>
        </div>
      </div>
      </>}
    </div>
  )
}

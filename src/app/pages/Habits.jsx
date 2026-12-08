import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../../lib/store'
import { DOW, addDays, dayKey, isoWeek, uid, weekDays } from '../../lib/util'
import { Card, PageHead } from '../ui'
import { habitStreak, weekCount } from '../helpers'

export default function Habits() {
  const { doc, update, bump } = useStore()
  const [ref, setRef] = useState(new Date())
  const [name, setName] = useState('')
  const [per, setPer] = useState(7)
  const days = weekDays(ref)
  const today = dayKey()
  const doneToday = doc.habits.filter((h) => h.log[today]).length
  const checkins = doc.habits.reduce((s, h) => s + weekCount(h.log, ref), 0)

  const toggle = (hid, k) => update((d) => {
    const h = d.habits.find((x) => x.id === hid)
    if (h.log[k]) delete h.log[k]; else h.log[k] = true
    if (k === today) bump(d, h.log[k] ? 1 : -1)
  })

  return (
    <div className="page">
      <PageHead kicker={`${doneToday} done today · week ${isoWeek(ref)}`} title="Build it, day by day">
        <button className="icon-btn" onClick={() => setRef(addDays(ref, -7))} aria-label="Previous week">‹</button>
        <button className="btn btn-ghost btn-xs" onClick={() => setRef(new Date())}>This week</button>
        <button className="icon-btn" onClick={() => setRef(addDays(ref, 7))} aria-label="Next week">›</button>
      </PageHead>
      <Card>
        <div className="habit-table" aria-label="Habits this week">
          <div className="ht-row head">
            <span className="mono">Habit</span>
            {days.map((d, i) => <span key={i} className={`mono ${dayKey(d) === today ? 'today' : ''}`}>{DOW[i]}<br />{d.getDate()}</span>)}
            <span className="mono">Week</span><span className="mono">Streak</span><span /><span />
          </div>
          {doc.habits.map((h) => {
            const wc = weekCount(h.log, ref)
            return (
              <div key={h.id} className="ht-row">
                <div className="ht-name"><b>{h.name}</b><small className="mono muted">{h.perWeek}× / week</small></div>
                {days.map((d) => {
                  const k = dayKey(d)
                  const future = k > today
                  return <button key={k} disabled={future} className={`hcell ${h.log[k] ? 'on' : ''}`} onClick={() => toggle(h.id, k)} aria-label={`${h.name} ${k}`}>{h.log[k] ? '✓' : ''}</button>
                })}
                <span className={`mono wk ${wc >= h.perWeek ? 'hit' : ''}`}>{wc}/{h.perWeek}</span>
                <span className="mono">{habitStreak(h)}d</span>
                <Link className="bell" to={`/app/reminders?new=1&kind=habit&repeat=daily&time=08:00&title=${encodeURIComponent(h.name)}`} title={`Remind me: ${h.name}`} aria-label={`Set a reminder for ${h.name}`}>🔔</Link>
                <button className="x" onClick={() => confirm(`Remove “${h.name}”?`) && update((d) => { d.habits = d.habits.filter((x) => x.id !== h.id) })} aria-label="Remove habit">×</button>
              </div>
            )
          })}
        </div>
        <form className="add-task" onSubmit={(e) => { e.preventDefault(); if (!name.trim()) return; update((d) => d.habits.push({ id: uid(), name: name.trim(), perWeek: Number(per) || 7, log: {} })); setName('') }}>
          <input className="input grow" value={name} onChange={(e) => setName(e.target.value)} placeholder="New habit — e.g. 10 minutes of stretching" />
          <select className="select" value={per} onChange={(e) => setPer(e.target.value)} aria-label="Times per week">{[1, 2, 3, 4, 5, 6, 7].map((n) => <option key={n} value={n}>{n}× / week</option>)}</select>
          <button className="btn btn-lav btn-sm">Add habit</button>
        </form>
        <p className="mono small muted">{checkins} check-ins this week · start with habits small enough to do even when you’re tired</p>
      </Card>
      <p className="hand footnote">missed a day? just start again tomorrow</p>
    </div>
  )
}

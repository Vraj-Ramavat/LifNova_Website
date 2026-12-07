import DatePicker from '../DatePicker'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../../lib/store'
import { WORKOUT_TYPES } from '../../lib/defaults'
import { DOW, addDays, dayKey, uid, weekDays, weekStart } from '../../lib/util'
import { Card, Modal, PageHead, Ring, Stat } from '../ui'
import { LineChart } from './Progress'
import { workoutsInWeek } from '../helpers'

const TABS = ['Overview', 'Workouts', 'Weekly plan', 'Body stats', 'Personal bests']

function WorkoutForm({ onSave, onCancel }) {
  const [f, setF] = useState({ date: dayKey(), type: 'Strength', min: 45, distance: '', sets: '', notes: '' })
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  return (
    <form className="form" onSubmit={(e) => { e.preventDefault(); onSave({ ...f, id: uid(), min: Number(f.min) || 0, distance: Number(f.distance) || 0, cheers: [] }) }}>
      <div className="chips">{WORKOUT_TYPES.map((t) => <button type="button" key={t} className={`chip ${f.type === t ? 'on' : ''}`} onClick={() => setF({ ...f, type: t })}>{t}</button>)}</div>
      <div className="grid2">
        <div className="field"><span>Date</span><DatePicker label="Workout date" value={f.date} max={dayKey()} quick={['today']} onChange={(v) => setF({ ...f, date: v })} /></div>
        <label className="field">Duration (min)<input className="input" type="number" min="1" value={f.min} onChange={set('min')} /></label>
      </div>
      <div className="grid2">
        <label className="field">Distance (km, optional)<input className="input" type="number" step="0.1" min="0" value={f.distance} onChange={set('distance')} /></label>
        <label className="field">Sets × reps (optional)<input className="input" value={f.sets} onChange={set('sets')} placeholder="Squat 4×8 @ 60 kg" /></label>
      </div>
      <label className="field">Notes<input className="input" value={f.notes} onChange={set('notes')} placeholder="Felt strong today" /></label>
      <div className="row end"><button type="button" className="btn btn-ghost btn-sm" onClick={onCancel}>Cancel</button><button className="btn btn-lav btn-sm">Save workout</button></div>
    </form>
  )
}

function Counter({ label, value, step = 1, unit, target, onChange, color }) {
  return (
    <div className="counter">
      <Ring value={(value / target) * 100} size={88} color={color}><b>{value}</b></Ring>
      <span className="mono">{label}</span>
      <small className="muted">target {target.toLocaleString('en-IN')} {unit}</small>
      <div className="row center">
        <button className="icon-btn" onClick={() => onChange(Math.max(0, +(value - step).toFixed(1)))} aria-label={`Less ${label}`}>−</button>
        <button className="icon-btn" onClick={() => onChange(+(value + step).toFixed(1))} aria-label={`More ${label}`}>+</button>
      </div>
    </div>
  )
}

export default function Fitness() {
  const { doc, update, bump, pair, shared } = useStore()
  const [tab, setTab] = useState('Overview')
  const [adding, setAdding] = useState(false)
  const [body, setBody] = useState({ weight: '', waist: '' })
  const [pb, setPb] = useState({ name: '', value: '' })
  const fit = doc.fitness
  const today = dayKey()
  const daily = fit.daily[today] || { water: 0, steps: 0, sleep: 0 }
  const week = workoutsInWeek(fit.workouts)
  const weekMin = week.reduce((s, w) => s + (w.min || 0), 0)
  const runs = fit.workouts.filter((w) => w.distance)
  const longest = runs.reduce((m, w) => Math.max(m, w.distance), 0)
  const longestWorkout = fit.workouts.reduce((m, w) => Math.max(m, w.min || 0), 0)

  // workouts per week, last 8 weeks
  const weeks = Array.from({ length: 8 }, (_, i) => {
    const ref = addDays(weekStart(), -(7 - i) * 7)
    return { label: ref.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }), n: workoutsInWeek(fit.workouts, ref).length }
  })
  const maxN = Math.max(4, ...weeks.map((w) => w.n))

  const setDaily = (k, v) => update((d) => { d.fitness.daily[today] = { ...(d.fitness.daily[today] || { water: 0, steps: 0, sleep: 0 }), [k]: v } })
  const addWorkout = (w) => { update((d) => { d.fitness.workouts.push(w); d.fitness.workouts.sort((a, b) => a.date.localeCompare(b.date)); if (w.date === today) bump(d) }); setAdding(false) }

  return (
    <div className="page">
      <PageHead kicker="Fitness · strength, held gently" title="Train like it matters">
        <button className="btn btn-lav btn-sm" onClick={() => setAdding(true)}>+ Log workout</button>
      </PageHead>
      <div className="tabs" role="tablist">{TABS.map((t) => <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{t}</button>)}</div>

      {tab === 'Overview' && (
        <>
          <div className="stats">
            <Stat label="Workouts this week" value={week.length} accent />
            <Stat label="Minutes this week" value={weekMin} />
            <Stat label="Total workouts" value={fit.workouts.length} />
            <Stat label="Longest distance" value={`${longest} km`} />
          </div>
          <div className="two">
            <Card kicker="Today’s basics" title="Water · steps · sleep">
              <div className="counters">
                <Counter label="Water" unit="glasses" value={daily.water || 0} target={fit.targets.water} color="var(--mint)" onChange={(v) => setDaily('water', v)} />
                <Counter label="Steps" unit="steps" step={500} value={daily.steps || 0} target={fit.targets.steps} color="var(--lav)" onChange={(v) => setDaily('steps', v)} />
                <Counter label="Sleep" unit="hours" step={0.5} value={daily.sleep || 0} target={fit.targets.sleep} color="var(--peach)" onChange={(v) => setDaily('sleep', v)} />
              </div>
            </Card>
            <Card kicker="Last 8 weeks" title="Workouts per week">
              <div className="wbars">{weeks.map((w, i) => (
                <div key={i} className="wbar"><span className="mono">{w.n}</span><i style={{ height: `${(w.n / maxN) * 100}%` }} /><small className="mono">{w.label}</small></div>
              ))}</div>
            </Card>
          </div>
          <Card kicker="This week’s plan" title="What’s next" action={(() => {
            const days = DOW.map((d, i) => (fit.plan[d] && fit.plan[d] !== 'Rest' ? i + 1 : 0)).filter(Boolean).join(',')
            return (
              <div className="row">
                <Link className="btn btn-ghost btn-xs" to={`/app/reminders?new=1&kind=workout&repeat=days&days=${days || '1,3,5'}&time=18:00&title=${encodeURIComponent('Workout time 💪')}`}>🔔 Workout reminder</Link>
                <Link className="btn btn-ghost btn-xs" to={`/app/reminders?new=1&kind=water&repeat=daily&time=11:00&title=${encodeURIComponent('Drink a glass of water 💧')}`}>🔔 Water reminder</Link>
              </div>
            )
          })()}>
            <div className="plan-week">{weekDays().map((d, i) => {
              const k = dayKey(d)
              const did = fit.workouts.some((w) => w.date === k)
              return <div key={k} className={`pw ${k === today ? 'today' : ''} ${did ? 'did' : ''}`}><span className="mono">{DOW[i]}</span><b>{fit.plan[DOW[i]] || 'Rest'}</b><small>{did ? '✓ done' : k < today ? '—' : ''}</small></div>
            })}</div>
          </Card>
        </>
      )}

      {tab === 'Workouts' && (
        <Card kicker={`${fit.workouts.length} logged`} title="Workout log">
          <ul className="wlog">
            {[...fit.workouts].reverse().slice(0, 60).map((w) => (
              <li key={w.id}>
                <span className="wtype">{w.type}</span>
                <div><b>{w.min} min{w.distance ? ` · ${w.distance} km` : ''}</b><small className="muted">{new Date(w.date).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}{w.sets ? ` · ${w.sets}` : ''}{w.notes ? ` · ${w.notes}` : ''}</small></div>
                {pair && shared && (shared.cheers || []).some((c) => c.workoutId === w.id) && <span className="cheer-count" title="Cheers from your partner">👏 {(shared.cheers || []).filter((c) => c.workoutId === w.id).length}</span>}
                <button className="x" onClick={() => update((d) => { d.fitness.workouts = d.fitness.workouts.filter((x) => x.id !== w.id) })} aria-label="Delete workout">×</button>
              </li>
            ))}
            {!fit.workouts.length && <li className="muted">No workouts yet — log your first one.</li>}
          </ul>
        </Card>
      )}

      {tab === 'Weekly plan' && (
        <Card kicker="Repeats every week" title="Your weekly plan">
          <div className="plan-edit">{DOW.map((d) => (
            <label key={d} className="field"><span className="mono">{d}</span>
              <select className="select" value={fit.plan[d] || 'Rest'} onChange={(e) => update((x) => { x.fitness.plan[d] = e.target.value })}>
                {['Rest', ...WORKOUT_TYPES].map((t) => <option key={t}>{t}</option>)}
              </select></label>
          ))}</div>
          <div className="grid2 targets">
            <label className="field">Daily water target (glasses)<input className="input" type="number" min="1" value={fit.targets.water} onChange={(e) => update((x) => { x.fitness.targets.water = Number(e.target.value) || 8 })} /></label>
            <label className="field">Daily steps target<input className="input" type="number" min="1000" step="500" value={fit.targets.steps} onChange={(e) => update((x) => { x.fitness.targets.steps = Number(e.target.value) || 8000 })} /></label>
            <label className="field">Sleep target (hours)<input className="input" type="number" min="4" max="12" step="0.5" value={fit.targets.sleep} onChange={(e) => update((x) => { x.fitness.targets.sleep = Number(e.target.value) || 8 })} /></label>
          </div>
        </Card>
      )}

      {tab === 'Body stats' && (
        <div className="two">
          <Card kicker={doc.privacy.body ? 'Visible to your partner' : 'Private — only you'} title="Weight">
            <LineChart points={fit.body.filter((b) => b.weight).map((b) => ({ label: b.date, v: b.weight }))} unit=" kg" />
            <form className="row" onSubmit={(e) => { e.preventDefault(); if (!body.weight && !body.waist) return; update((d) => { d.fitness.body = d.fitness.body.filter((b) => b.date !== today); d.fitness.body.push({ date: today, weight: Number(body.weight) || null, waist: Number(body.waist) || null }) }); setBody({ weight: '', waist: '' }) }}>
              <input className="input grow" type="number" step="0.1" placeholder="Weight (kg)" value={body.weight} onChange={(e) => setBody({ ...body, weight: e.target.value })} />
              <input className="input grow" type="number" step="0.1" placeholder="Waist (cm)" value={body.waist} onChange={(e) => setBody({ ...body, waist: e.target.value })} />
              <button className="btn btn-lav btn-sm">Save today</button>
            </form>
          </Card>
          <Card kicker="Measurements" title="Waist">
            <LineChart points={fit.body.filter((b) => b.waist).map((b) => ({ label: b.date, v: b.waist }))} unit=" cm" color="var(--peach)" />
            <p className="mono small muted">Body stats are private by default. Change who sees them in Settings.</p>
          </Card>
        </div>
      )}

      {tab === 'Personal bests' && (
        <div className="two">
          <Card kicker="Auto" title="From your log">
            <div className="stats mini">
              <Stat label="Longest distance" value={`${longest} km`} />
              <Stat label="Longest session" value={`${longestWorkout} min`} />
              <Stat label="Best week" value={`${Math.max(0, ...weeks.map((w) => w.n))} workouts`} />
            </div>
          </Card>
          <Card kicker="Celebrate" title="Your PBs">
            <ul className="wlog">
              {fit.pbs.map((p) => <li key={p.id}><span className="wtype">PB</span><div><b>{p.name} — {p.value}</b><small className="muted">{p.date}</small></div><button className="x" onClick={() => update((d) => { d.fitness.pbs = d.fitness.pbs.filter((x) => x.id !== p.id) })} aria-label="Remove">×</button></li>)}
              {!fit.pbs.length && <li className="muted">Your first PB is coming.</li>}
            </ul>
            <form className="row" onSubmit={(e) => { e.preventDefault(); if (!pb.name.trim() || !pb.value.trim()) return; update((d) => d.fitness.pbs.push({ id: uid(), name: pb.name.trim(), value: pb.value.trim(), date: today })); setPb({ name: '', value: '' }) }}>
              <input className="input grow" placeholder="Lift / exercise" value={pb.name} onChange={(e) => setPb({ ...pb, name: e.target.value })} />
              <input className="input grow" placeholder="100 kg, 2 min…" value={pb.value} onChange={(e) => setPb({ ...pb, value: e.target.value })} />
              <button className="btn btn-lav btn-sm">Add PB</button>
            </form>
          </Card>
        </div>
      )}

      <Modal open={adding} onClose={() => setAdding(false)} title="Log a workout"><WorkoutForm onCancel={() => setAdding(false)} onSave={addWorkout} /></Modal>
    </div>
  )
}

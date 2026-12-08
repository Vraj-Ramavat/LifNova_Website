import DatePicker from '../DatePicker'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useStore } from '../../lib/store'
import { FOLDERS } from '../../lib/defaults'
import { dayKey, goalProgress, uid } from '../../lib/util'
import { Bar, Card, Check, Empty, Modal, PageHead, Ring } from '../ui'
import { scheduleAction, syncBingo } from '../helpers'

export function GoalForm({ initial, onSave, onCancel }) {
  const [f, setF] = useState(initial || { title: '', folder: 'health', target: '', current: '', unit: '', deadline: '2027-12-31' })
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  return (
    <form className="form" onSubmit={(e) => { e.preventDefault(); if (f.title.trim()) onSave(f) }}>
      <label className="field">Goal<input className="input" autoFocus value={f.title} onChange={set('title')} placeholder="Run a half marathon" /></label>
      <label className="field">Life File<select className="select" value={f.folder} onChange={set('folder')}>{FOLDERS.map((x) => <option key={x.id} value={x.id}>{x.emoji} {x.name}</option>)}</select></label>
      <div className="grid3">
        <label className="field">Target number (optional)<input className="input" type="number" min="0" value={f.target ?? ''} onChange={set('target')} placeholder="e.g. 100000" /></label>
        <label className="field">Unit<input className="input" value={f.unit} onChange={set('unit')} placeholder="₹, km, books" /></label>
        <label className="field">Already done<input className="input" type="number" min="0" value={f.current ?? ''} onChange={set('current')} placeholder="0" /></label>
      </div>
      <div className="field"><span>Deadline</span><DatePicker label="Deadline" value={f.deadline || ''} min={dayKey()} quick={['endMonth', 'in3m', 'in6m', 'end2027']} onChange={(v) => setF({ ...f, deadline: v })} /></div>
      <p className="mono small muted">Measurable goals track a number. Others track milestones.</p>
      <div className="row end"><button type="button" className="btn btn-ghost btn-sm" onClick={onCancel}>Cancel</button><button className="btn btn-lav btn-sm">Save goal</button></div>
    </form>
  )
}

export function newGoal(f) {
  return { id: uid(), title: f.title.trim(), folder: f.folder, target: f.target ? Number(f.target) : null, current: Number(f.current) || 0, unit: f.unit, deadline: f.deadline, milestones: [], actions: [], log: [] }
}

const fmt = (g, v) => (g.unit === '₹' ? '₹' + Number(v).toLocaleString('en-IN') : `${Number(v).toLocaleString('en-IN')} ${g.unit || ''}`)

function GoalDetail({ g }) {
  const { update, bump } = useStore()
  const nav = useNavigate()
  const [ms, setMs] = useState('')
  const [act, setAct] = useState('')
  const [mins, setMins] = useState(20)
  const [rec, setRec] = useState('')
  const [edit, setEdit] = useState(false)
  const mut = (fn) => update((d) => { const x = d.goals.find((y) => y.id === g.id); fn(x, d); syncBingo(d) })
  const p = goalProgress(g)

  return (
    <div className="goal-detail">
      <Card>
        <div className="gd-head">
          <Ring value={p} size={96} stroke={8} />
          <div>
            <span className="mono kicker">{FOLDERS.find((f) => f.id === g.folder)?.name}</span>
            <h2>{g.title}</h2>
            {g.target ? <p className="muted">{fmt(g, g.current || 0)} of {fmt(g, g.target)}</p> : <p className="muted">{(g.milestones || []).filter((m) => m.done).length} of {(g.milestones || []).length} milestones</p>}
            {g.deadline && <p className="mono small muted">Deadline · {new Date(g.deadline).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</p>}
          </div>
          <div className="row gd-actions">
            <button className="btn btn-ghost btn-xs" onClick={() => setEdit(true)}>Edit</button>
            <button className="btn btn-danger btn-xs" onClick={() => { if (confirm('Delete this goal?')) { update((d) => { d.goals = d.goals.filter((x) => x.id !== g.id); d.bingo.forEach((b) => b.goalId === g.id && (b.goalId = null)) }); nav('/app/goals') } }}>Delete</button>
          </div>
        </div>
        {g.target ? (
          <form className="row record" onSubmit={(e) => { e.preventDefault(); const v = Number(rec); if (!v) return; mut((x, d) => { x.current = Math.max(0, (Number(x.current) || 0) + v); x.log = [...(x.log || []), { date: dayKey(), v }]; bump(d) }); setRec('') }}>
            <input className="input" type="number" value={rec} onChange={(e) => setRec(e.target.value)} placeholder={`Record progress (${g.unit || 'amount'})`} />
            <button className="btn btn-lav btn-sm">Record</button>
          </form>
        ) : null}
        <p className="mono small muted">Use Record to add real progress, like money saved or kilometres run. Finishing a step doesn’t change this number.</p>
      </Card>

      <div className="two">
        <Card kicker="Milestones" title="The road there">
          <ul className="tasks">
            {(g.milestones || []).map((m, i) => (
              <li key={i} className={m.done ? 'done' : ''}>
                <Check on={m.done} onClick={() => mut((x, d) => { x.milestones[i].done = !m.done; bump(d, m.done ? -1 : 1) })} label={m.t} />
                <div><b>{m.t}</b></div>
                <button className="x" onClick={() => mut((x) => x.milestones.splice(i, 1))} aria-label="Remove">×</button>
              </li>
            ))}
          </ul>
          <form className="row" onSubmit={(e) => { e.preventDefault(); if (!ms.trim()) return; mut((x) => x.milestones.push({ t: ms.trim(), done: false })); setMs('') }}>
            <input className="input" value={ms} onChange={(e) => setMs(e.target.value)} placeholder="Add a milestone" /><button className="btn btn-ghost btn-sm">Add</button>
          </form>
        </Card>
        <Card kicker="Action plan" title="Steps you can actually take">
          <ol className="plan">
            {(g.actions || []).map((a) => (
              <li key={a.id}>
                <div><b>{a.t}</b><small className="muted">{a.min} min</small></div>
                <button className="btn btn-ghost btn-xs" onClick={() => update((d) => scheduleAction(d, { ...a, goalId: g.id }))}>+ Today</button>
                <button className="x" onClick={() => mut((x) => { x.actions = x.actions.filter((y) => y.id !== a.id) })} aria-label="Remove">×</button>
              </li>
            ))}
          </ol>
          <form className="row" onSubmit={(e) => { e.preventDefault(); if (!act.trim()) return; mut((x) => x.actions.push({ id: uid(), t: act.trim(), min: Number(mins) || 15 })); setAct('') }}>
            <input className="input grow" value={act} onChange={(e) => setAct(e.target.value)} placeholder="Add a step" />
            <input className="input mins" type="number" min="5" step="5" value={mins} onChange={(e) => setMins(e.target.value)} aria-label="Minutes" />
            <button className="btn btn-ghost btn-sm">Add</button>
          </form>
          <p className="mono small muted">Break the goal into steps that fit your day, then add them to today.</p>
        </Card>
      </div>
      <Modal open={edit} onClose={() => setEdit(false)} title="Edit goal">
        <GoalForm initial={{ ...g, target: g.target ?? '', current: g.current ?? '' }} onCancel={() => setEdit(false)}
          onSave={(f) => { mut((x) => Object.assign(x, { title: f.title, folder: f.folder, unit: f.unit, deadline: f.deadline, target: f.target ? Number(f.target) : null, current: Number(f.current) || 0 })); setEdit(false) }} />
      </Modal>
    </div>
  )
}

export default function Goals() {
  const { doc, update } = useStore()
  const { id } = useParams()
  const nav = useNavigate()
  const [adding, setAdding] = useState(false)
  const sel = doc.goals.find((g) => g.id === id)

  return (
    <div className="page">
      <PageHead kicker={`${doc.goals.length} goals · 2027`} title="Your goals">
        <button className="btn btn-lav btn-sm" onClick={() => setAdding(true)}>+ New goal</button>
      </PageHead>
      {doc.goals.length === 0 ? (
        <Empty icon="◎" title="Your first goal starts here" text="Pick one thing you want 2027 to hold. We’ll break it into steps."><button className="btn btn-lav btn-sm" onClick={() => setAdding(true)}>Create a goal</button></Empty>
      ) : (
        <div className="goals-layout">
          <div className="goal-list">
            {doc.goals.map((g) => (
              <Link key={g.id} to={`/app/goals/${g.id}`} className={`goal-item ${g.id === id ? 'on' : ''}`}>
                <span>{FOLDERS.find((f) => f.id === g.folder)?.emoji}</span>
                <div><b>{g.title}</b><Bar value={goalProgress(g)} /></div>
                <small className="mono">{Math.round(goalProgress(g))}%</small>
              </Link>
            ))}
          </div>
          {sel ? <GoalDetail key={sel.id} g={sel} /> : <Empty icon="←" title="Pick a goal" text="Choose a goal to see its milestones and action plan." />}
        </div>
      )}
      <Modal open={adding} onClose={() => setAdding(false)} title="New goal">
        <GoalForm onCancel={() => setAdding(false)} onSave={(f) => { const g = newGoal(f); update((d) => d.goals.push(g)); setAdding(false); nav(`/app/goals/${g.id}`) }} />
      </Modal>
    </div>
  )
}

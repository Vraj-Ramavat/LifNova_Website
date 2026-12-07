import DatePicker from '../DatePicker'
import { lazyWithReload } from '../../lib/lazy'
import { Suspense, useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../../lib/store'
import { MODE } from '../../lib/api'
import { addDays, dayKey, goalProgress, streakFrom, uid } from '../../lib/util'
import { Bar, Card, Check, Empty, Modal, PageHead, Ring, Stat } from '../ui'
import { overall, workoutsInWeek } from '../helpers'

const FaceFrame3D = lazyWithReload(() => import('../FaceFrame3D'))

function sharedStreak(a = {}, b = {}) {
  let d = new Date()
  if (!(a[dayKey(d)] && b[dayKey(d)])) d = addDays(d, -1)
  let n = 0
  while (a[dayKey(d)] && b[dayKey(d)]) { n++; d = addDays(d, -1) }
  return n
}

function Connect() {
  const { user, api, reload, setError } = useStore()
  const [code, setCode] = useState('')
  const [mine, setMine] = useState('')
  const [busy, setBusy] = useState(false)
  const make = async () => { try { setMine(await api.createInvite(user.id)) } catch (e) { setError(e.message) } }
  const join = async (e) => {
    e.preventDefault()
    setBusy(true)
    try { await api.acceptInvite(user.id, code); await reload() } catch (er) { setError(er.message) } finally { setBusy(false) }
  }
  return (
    <div className="page">
      <PageHead kicker="Partner mode" title="Better together" sub="Link with your partner to see each other’s progress, share goals and keep a streak alive together." />
      <div className="two">
        <Card kicker="Step 1 — one of you" title="Create an invite code">
          <p className="muted">Send the code to your partner. It works once.</p>
          {mine ? (
            <div className="invite-code"><b>{mine}</b><button className="btn btn-ghost btn-xs" onClick={() => navigator.clipboard?.writeText(mine)}>Copy</button></div>
          ) : <button className="btn btn-lav btn-sm" onClick={make}>Create my code</button>}
        </Card>
        <Card kicker="Step 2 — the other" title="Enter your partner’s code">
          <form className="row" onSubmit={join}>
            <input className="input grow" value={code} onChange={(e) => setCode(e.target.value)} placeholder="NOVA-XXXX00" aria-label="Invite code" />
            <button className="btn btn-lav btn-sm" disabled={busy || !code.trim()}>Link us</button>
          </form>
          {MODE === 'local' && <p className="mono small muted">Local mode: both accounts must be on this same browser. Connect Supabase to link across phones.</p>}
        </Card>
      </div>
      <Card kicker="How it works" title="You stay in charge of your own plan">
        <ul className="how">
          <li><b>Joint goals</b> — both of you edit them freely.</li>
          <li><b>Your personal goals</b> — your partner can only <i>suggest</i> a change. You tap Accept or Decline.</li>
          <li><b>Privacy per item</b> — choose what they see in Settings. Body stats are private by default.</li>
          <li><b>Unlink</b> any time. Your own planner stays exactly as it is.</li>
        </ul>
      </Card>
    </div>
  )
}

function SharedGoal({ g, onChange, onDelete }) {
  const [ms, setMs] = useState('')
  const [rec, setRec] = useState('')
  return (
    <div className="sg">
      <div className="sg-h"><Ring value={goalProgress(g)} size={54} stroke={5} /><div><b>{g.title}</b>{g.target ? <small className="muted">{Number(g.current || 0).toLocaleString('en-IN')} / {Number(g.target).toLocaleString('en-IN')} {g.unit}</small> : <small className="muted">{g.milestones.filter((m) => m.done).length}/{g.milestones.length} milestones</small>}</div>
        <button className="x" onClick={onDelete} aria-label="Delete shared goal">×</button></div>
      {g.milestones.map((m, i) => (
        <div key={i} className="sg-m"><Check on={m.done} onClick={() => onChange((x) => { x.milestones[i].done = !m.done })} label={m.t} /><span>{m.t}</span></div>
      ))}
      <div className="row">
        <form className="row grow" onSubmit={(e) => { e.preventDefault(); if (!ms.trim()) return; onChange((x) => x.milestones.push({ t: ms.trim(), done: false })); setMs('') }}>
          <input className="input grow" value={ms} onChange={(e) => setMs(e.target.value)} placeholder="Add a milestone" />
        </form>
        {g.target ? (
          <form className="row" onSubmit={(e) => { e.preventDefault(); const v = Number(rec); if (!v) return; onChange((x) => { x.current = Math.max(0, (Number(x.current) || 0) + v) }); setRec('') }}>
            <input className="input mins" type="number" value={rec} onChange={(e) => setRec(e.target.value)} placeholder="+" aria-label="Record progress" /><button className="btn btn-ghost btn-xs">Record</button>
          </form>
        ) : null}
      </div>
    </div>
  )
}

export default function Partner() {
  const { user, doc, update, pair, partner, shared, updateShared, suggestions, api, reload, setError } = useStore()
  const [suggest, setSuggest] = useState(null)
  const [newShared, setNewShared] = useState({ title: '', target: '', unit: '' })
  const [chal, setChal] = useState(false)

  if (!pair) return <Connect />
  if (!partner || !shared) return <div className="page"><p className="muted">Loading your partner…</p><button className="btn btn-ghost btn-sm" onClick={reload}>Try again</button></div>

  const pName = partner.profile.name
  const myWeek = workoutsInWeek(doc.fitness.workouts).length
  const theirWeek = workoutsInWeek(partner.workouts || []).length
  const target = shared.challenge?.target || 4
  const inbox = suggestions.filter((s) => s.to === user.id && s.status === 'pending')
  const sent = suggestions.filter((s) => s.from === user.id).slice(-5).reverse()
  const cheersFor = (wid) => (shared.cheers || []).filter((c) => c.workoutId === wid)

  const accept = async (s) => {
    update((d) => {
      const g = d.goals.find((x) => x.id === s.goalId)
      if (!g) return
      if (s.changes.title) g.title = s.changes.title
      if (s.changes.target) g.target = Number(s.changes.target)
      if (s.changes.milestone) g.milestones.push({ t: s.changes.milestone, done: false })
      if (s.changes.deadline) g.deadline = s.changes.deadline
    })
    try { await api.setSuggestionStatus(s.id, 'accepted'); await reload() } catch (e) { setError(e.message) }
  }
  const decline = async (s) => { try { await api.setSuggestionStatus(s.id, 'declined'); await reload() } catch (e) { setError(e.message) } }

  const sendSuggestion = async (e) => {
    e.preventDefault()
    const { goal, title, target: t, milestone, deadline, note } = suggest
    const changes = {}
    if (title.trim() && title.trim() !== goal.title) changes.title = title.trim()
    if (t && Number(t) !== Number(goal.target)) changes.target = Number(t)
    if (milestone.trim()) changes.milestone = milestone.trim()
    if (deadline && deadline !== goal.deadline) changes.deadline = deadline
    if (!Object.keys(changes).length) { setError('Change at least one thing to suggest it.'); return }
    try {
      await api.addSuggestion({ pairId: pair.id, from: user.id, to: pair.partnerId, goalId: goal.id, goalTitle: goal.title, changes, note: note.trim() })
      setSuggest(null); await reload()
    } catch (er) { setError(er.message) }
  }

  const unlink = async () => {
    if (!confirm(`Unlink from ${pName}? Shared goals will be removed. Your own planner stays exactly as it is.`)) return
    try { await api.unlink(pair.id); await reload() } catch (e) { setError(e.message) }
  }

  const describe = (c) => [c.title && `rename to “${c.title}”`, c.target && `target → ${Number(c.target).toLocaleString('en-IN')}`, c.milestone && `add milestone “${c.milestone}”`, c.deadline && `deadline → ${c.deadline}`].filter(Boolean).join(' · ')

  return (
    <div className="page">
      <PageHead kicker={`Linked since ${new Date(pair.since).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`} title={`You & ${pName}`} />

      <div className="couple-hero">
        <div className="couple-p">
          <Suspense fallback={<div style={{ width: 170, height: 170 }} />}><FaceFrame3D photo={doc.profile.photo} name={doc.profile.name} size={170} /></Suspense>
          <b>{doc.profile.name}</b><Ring value={overall(doc.goals)} size={58} stroke={5} /><small className="mono">{streakFrom(doc.activity)}d streak</small>
        </div>
        <div className="couple-c">
          <div className="big-streak"><span className="mono">Shared streak</span><b>{sharedStreak(doc.activity, partner.activity)}<small>days</small></b><p className="muted">only grows when you both show up</p></div>
          <div className="challenge-card">
            <div className="row between"><span className="mono">This week’s challenge</span><button className="btn btn-ghost btn-xs" onClick={() => setChal(true)}>Edit</button></div>
            <b>{shared.challenge?.title}</b>
            <div className="duo-bars">
              <div><small>{doc.profile.name} · {myWeek}/{target}</small><Bar value={(myWeek / target) * 100} /></div>
              <div><small>{pName} · {theirWeek}/{target}</small><Bar value={(theirWeek / target) * 100} alt /></div>
            </div>
            {myWeek >= target && theirWeek >= target && <p className="hand win">you both did it ♡</p>}
          </div>
        </div>
        <div className="couple-p">
          <Suspense fallback={<div style={{ width: 170, height: 170 }} />}><FaceFrame3D photo={partner.profile.photo} name={pName} tint="#ffc9b0" size={170} /></Suspense>
          <b>{pName}</b><Ring value={overall(partner.goals || [])} size={58} stroke={5} color="var(--peach)" /><small className="mono">{streakFrom(partner.activity)}d streak</small>
        </div>
      </div>

      {partner.pending && (
        <Card kicker="Almost there" title={`Waiting for ${pName} to open LIFNOVA`}>
          <p className="muted">You’re linked ♡ {pName}’s goals, workouts and streak will appear here as soon as they open LIFNOVA once on their phone.</p>
        </Card>
      )}

      {inbox.length > 0 && (
        <Card kicker={`${inbox.length} waiting for you`} title={`Suggestions from ${pName}`} className="inbox">
          {inbox.map((s) => (
            <div key={s.id} className="suggest">
              <div><b>{s.goalTitle}</b><small className="muted">{describe(s.changes)}{s.note ? ` — “${s.note}”` : ''}</small></div>
              <div className="row"><button className="btn btn-lav btn-xs" onClick={() => accept(s)}>Accept</button><button className="btn btn-ghost btn-xs" onClick={() => decline(s)}>Decline</button></div>
            </div>
          ))}
        </Card>
      )}

      <div className="two">
        <Card kicker="Joint goals · you both edit" title="Our goals">
          {(shared.goals || []).map((g) => (
            <SharedGoal key={g.id} g={g}
              onChange={(fn) => updateShared((s) => fn(s.goals.find((x) => x.id === g.id)))}
              onDelete={() => confirm('Delete this joint goal for both of you?') && updateShared((s) => { s.goals = s.goals.filter((x) => x.id !== g.id) })} />
          ))}
          {!(shared.goals || []).length && <p className="muted">No joint goals yet — “Save for our trip”, “Run our first 10k”…</p>}
          <form className="add-task" onSubmit={(e) => { e.preventDefault(); if (!newShared.title.trim()) return; updateShared((s) => { s.goals = s.goals || []; s.goals.push({ id: uid(), title: newShared.title.trim(), target: Number(newShared.target) || null, current: 0, unit: newShared.unit, milestones: [] }) }); setNewShared({ title: '', target: '', unit: '' }) }}>
            <input className="input grow" value={newShared.title} onChange={(e) => setNewShared({ ...newShared, title: e.target.value })} placeholder="New joint goal" />
            <input className="input mins" type="number" value={newShared.target} onChange={(e) => setNewShared({ ...newShared, target: e.target.value })} placeholder="Target" aria-label="Target" />
            <input className="input mins" value={newShared.unit} onChange={(e) => setNewShared({ ...newShared, unit: e.target.value })} placeholder="Unit" aria-label="Unit" />
            <button className="btn btn-lav btn-sm">Add</button>
          </form>
        </Card>

        <Card kicker={partner.privacy?.goals ? 'Suggest, don’t overwrite' : 'Hidden by your partner'} title={`${pName}’s goals`}>
          {partner.privacy?.goals ? (partner.goals || []).map((g) => (
            <div key={g.id} className="pg-row">
              <div><b>{g.title}</b><Bar value={goalProgress(g)} alt /></div>
              <button className="btn btn-ghost btn-xs" onClick={() => setSuggest({ goal: g, title: g.title, target: g.target || '', milestone: '', deadline: g.deadline || '', note: '' })}>Suggest a change</button>
            </div>
          )) : <p className="muted">{pName} keeps their goals private.</p>}
          {partner.privacy?.goals && !(partner.goals || []).length && <p className="muted">{pName} hasn’t set any goals yet.</p>}
          {sent.length > 0 && <div className="sent"><span className="mono kicker">You suggested</span>{sent.map((s) => <p key={s.id} className="small"><b>{s.goalTitle}</b> — {describe(s.changes)} <span className={`status ${s.status}`}>{s.status}</span></p>)}</div>}
        </Card>
      </div>

      <div className="two">
        <Card kicker={partner.privacy?.workouts ? 'Cheer them on' : 'Hidden by your partner'} title={`${pName}’s workouts`}>
          {partner.privacy?.workouts ? (
            <ul className="wlog">
              {[...(partner.workouts || [])].reverse().slice(0, 8).map((w) => {
                const cs = cheersFor(w.id)
                const mineC = cs.some((c) => c.from === user.id)
                return (
                  <li key={w.id}><span className="wtype">{w.type}</span>
                    <div><b>{w.min} min{w.distance ? ` · ${w.distance} km` : ''}</b><small className="muted">{new Date(w.date).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}</small></div>
                    <button className={`cheer ${mineC ? 'on' : ''}`} onClick={() => updateShared((s) => { s.cheers = s.cheers || []; if (mineC) s.cheers = s.cheers.filter((c) => !(c.workoutId === w.id && c.from === user.id)); else s.cheers.push({ workoutId: w.id, from: user.id, at: Date.now() }) })}>👏 {cs.length || ''}</button>
                  </li>
                )
              })}
              {!(partner.workouts || []).length && <li className="muted">No workouts yet.</li>}
            </ul>
          ) : <p className="muted">{pName} keeps workouts private.</p>}
        </Card>
        <Card kicker="Today" title={`${pName}’s basics & habits`}>
          {partner.privacy?.daily ? (() => {
            const t = partner.daily?.[dayKey()] || {}
            return <div className="stats mini"><Stat label="Water" value={`${t.water || 0} 💧`} /><Stat label="Steps" value={(t.steps || 0).toLocaleString('en-IN')} /><Stat label="Sleep" value={`${t.sleep || 0}h`} /></div>
          })() : <p className="muted">Water, steps & sleep are private.</p>}
          {partner.privacy?.habits && (partner.habits || []).map((h) => <div key={h.id} className="pg-row"><span>{h.name}</span><span className="mono small">{h.log?.[dayKey()] ? '✓ today' : '—'}</span></div>)}
          {partner.privacy?.body && (partner.body || []).length > 0 && <p className="mono small muted">Latest weight: {partner.body[partner.body.length - 1].weight} kg</p>}
        </Card>
      </div>

      <Card kicker="Your controls" title="Privacy & link">
        <p className="muted">You decide what {pName} sees — <Link to="/app/settings">change privacy in Settings</Link>. Unlinking removes joint goals; both planners stay as they are.</p>
        <button className="btn btn-danger btn-sm" onClick={unlink}>Unlink from {pName}</button>
      </Card>

      <Modal open={!!suggest} onClose={() => setSuggest(null)} title={`Suggest a change to ${pName}`}>
        {suggest && (
          <form className="form" onSubmit={sendSuggestion}>
            <p className="muted small">{pName} sees your suggestion and decides. Nothing changes until they accept.</p>
            <label className="field">Goal name<input className="input" value={suggest.title} onChange={(e) => setSuggest({ ...suggest, title: e.target.value })} /></label>
            <div className="grid2">
              {suggest.goal.target ? <label className="field">Target<input className="input" type="number" value={suggest.target} onChange={(e) => setSuggest({ ...suggest, target: e.target.value })} /></label> : null}
              <div className="field"><span>Deadline</span><DatePicker label="Deadline" value={suggest.deadline} min={dayKey()} quick={['endMonth', 'in3m', 'in6m', 'end2027']} onChange={(v) => setSuggest({ ...suggest, deadline: v })} /></div>
            </div>
            <label className="field">Add a milestone<input className="input" value={suggest.milestone} onChange={(e) => setSuggest({ ...suggest, milestone: e.target.value })} placeholder="e.g. Run 15 km" /></label>
            <label className="field">Note<input className="input" value={suggest.note} onChange={(e) => setSuggest({ ...suggest, note: e.target.value })} placeholder="I think you can do more ♡" /></label>
            <div className="row end"><button type="button" className="btn btn-ghost btn-sm" onClick={() => setSuggest(null)}>Cancel</button><button className="btn btn-lav btn-sm">Send suggestion</button></div>
          </form>
        )}
      </Modal>
      <Modal open={chal} onClose={() => setChal(false)} title="Weekly couple challenge">
        <ChallengeForm initial={shared.challenge} onSave={(c) => { updateShared((s) => { s.challenge = c }); setChal(false) }} />
      </Modal>
    </div>
  )
}

function ChallengeForm({ initial, onSave }) {
  const [c, setC] = useState({ title: initial?.title || '', target: initial?.target || 4 })
  return (
    <form className="form" onSubmit={(e) => { e.preventDefault(); onSave({ title: c.title.trim() || `Work out ${c.target} times each`, target: Number(c.target) || 4 }) }}>
      <label className="field">Challenge<input className="input" value={c.title} onChange={(e) => setC({ ...c, title: e.target.value })} /></label>
      <label className="field">Workouts each this week<input className="input" type="number" min="1" max="14" value={c.target} onChange={(e) => setC({ ...c, target: e.target.value })} /></label>
      <div className="row end"><button className="btn btn-lav btn-sm">Save for both</button></div>
    </form>
  )
}

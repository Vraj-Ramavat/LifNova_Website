import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../../lib/store'
import { FOLDERS } from '../../lib/defaults'
import { goalProgress } from '../../lib/util'
import { Bar, Card, Modal, PageHead } from '../ui'
import { GoalForm, newGoal } from './Goals'
import { overall, scheduleAction } from '../helpers'

export default function LifeFiles() {
  const { doc, update } = useStore()
  const [sel, setSel] = useState(FOLDERS.find((f) => doc.goals.some((g) => g.folder === f.id))?.id || FOLDERS[0].id)
  const [adding, setAdding] = useState(false)
  const folder = FOLDERS.find((f) => f.id === sel)
  const goals = doc.goals.filter((g) => g.folder === sel)
  const actions = goals.flatMap((g) => (g.actions || []).map((a) => ({ ...a, goalId: g.id, goalTitle: g.title }))).slice(0, 4)

  return (
    <div className="page">
      <PageHead kicker="The Life Files" title="Every part of your life, in a folder" />
      <div className="folders">
        {FOLDERS.map((f) => {
          const gs = doc.goals.filter((g) => g.folder === f.id)
          return (
            <button key={f.id} className={`folder ${sel === f.id ? 'on' : ''}`} onClick={() => setSel(f.id)}>
              <span className="folder-tab" />
              <span className="folder-e">{f.emoji}</span>
              <b>{f.name}</b>
              <small className="mono">{gs.length} goal{gs.length === 1 ? '' : 's'} · {Math.round(overall(gs))}%</small>
              <Bar value={overall(gs)} />
            </button>
          )
        })}
      </div>
      <Card kicker="Folder" title={`${folder.emoji} ${folder.name}`} action={<button className="btn btn-lav btn-sm" onClick={() => setAdding(true)}>+ Goal here</button>}>
        <p className="muted">{goals.length} active · {Math.round(overall(goals))}% there</p>
        <div className="two">
          <div>
            <span className="mono kicker">Goals in this folder</span>
            {goals.length ? goals.map((g) => (
              <Link key={g.id} to={`/app/goals/${g.id}`} className="goal-item"><div><b>{g.title}</b><Bar value={goalProgress(g)} /></div><small className="mono">{Math.round(goalProgress(g))}%</small></Link>
            )) : <p className="muted">No goals here yet.</p>}
          </div>
          <div>
            <span className="mono kicker">Next actions</span>
            {actions.length ? actions.map((a) => (
              <div key={a.id} className="ms-row"><b>{a.t}</b><small className="muted">{a.min} min · {a.goalTitle}</small>
                <button className="btn btn-ghost btn-xs" onClick={() => update((d) => scheduleAction(d, a))}>+ Today</button></div>
            )) : <p className="muted">Add steps to a goal’s action plan.</p>}
          </div>
        </div>
      </Card>
      <p className="hand footnote">one folder per dream</p>
      <Modal open={adding} onClose={() => setAdding(false)} title={`New goal in ${folder.name}`}>
        <GoalForm initial={{ title: '', folder: sel, target: '', current: '', unit: '', deadline: '2027-12-31' }} onCancel={() => setAdding(false)}
          onSave={(f) => { update((d) => d.goals.push(newGoal(f))); setAdding(false) }} />
      </Modal>
    </div>
  )
}

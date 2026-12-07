import { useState } from 'react'
import { useStore } from '../../lib/store'
import { Card, Modal, PageHead } from '../ui'
import { bingoLines, syncBingo } from '../helpers'

export default function Bingo() {
  const { doc, update, bump } = useStore()
  const [edit, setEdit] = useState(null)
  const [text, setText] = useState('')
  const [goal, setGoal] = useState('')
  const done = doc.bingo.filter((b) => b.done).length
  const lines = bingoLines(doc.bingo)

  const open = (i) => { setEdit(i); setText(doc.bingo[i].text); setGoal(doc.bingo[i].goalId || '') }

  return (
    <div className="page">
      <PageHead kicker="2027 goal bingo" title="Twenty-five things worth doing">
        <div className="bingo-score"><b>{done}/25</b><span className="mono">squares</span></div>
        <div className="bingo-score"><b>{lines}</b><span className="mono">lines</span></div>
      </PageHead>
      <Card>
        <div className="bingo">
          {doc.bingo.map((b, i) => (
            <div key={b.id} className={`sq ${b.done ? 'on' : ''} ${b.free ? 'free' : ''}`}>
              <button className="sq-main" onClick={() => !b.free && !b.goalId && update((d) => { d.bingo[i].done = !b.done; bump(d, b.done ? -1 : 1) })}
                title={b.goalId ? 'Fills itself when the linked goal is complete' : 'Tap to mark done'}>
                <span>{b.free ? '★ free' : b.text}</span>
                {b.goalId && <i className="mono">linked</i>}
              </button>
              {!b.free && <button className="sq-edit" onClick={() => open(i)} aria-label={`Edit ${b.text}`}>✎</button>}
            </div>
          ))}
        </div>
        <p className="mono small muted">{done} squares, {lines} line{lines === 1 ? '' : 's'} — keep going. Link a square to a goal and finishing the goal fills it for you.</p>
      </Card>
      <p className="hand footnote">the point isn’t the line, it’s the life that happens while you chase it</p>
      <Modal open={edit !== null} onClose={() => setEdit(null)} title="Edit square">
        <form className="form" onSubmit={(e) => { e.preventDefault(); update((d) => { d.bingo[edit].text = text.trim() || d.bingo[edit].text; d.bingo[edit].goalId = goal || null; if (!goal) d.bingo[edit].done = d.bingo[edit].done; syncBingo(d) }); setEdit(null) }}>
          <label className="field">Square<input className="input" value={text} onChange={(e) => setText(e.target.value)} maxLength={40} /></label>
          <label className="field">Link to a goal (optional)<select className="select" value={goal} onChange={(e) => setGoal(e.target.value)}><option value="">Not linked — tick it myself</option>{doc.goals.map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}</select></label>
          <div className="row end"><button type="button" className="btn btn-ghost btn-sm" onClick={() => setEdit(null)}>Cancel</button><button className="btn btn-lav btn-sm">Save</button></div>
        </form>
      </Modal>
    </div>
  )
}

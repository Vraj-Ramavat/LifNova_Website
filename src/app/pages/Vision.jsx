import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../../lib/store'
import { clamp, fileToDataUrl, goalProgress, uid } from '../../lib/util'
import { Bar, Card, Modal, PageHead } from '../ui'

const COLORS = ['paper', 'lav', 'mint', 'peach', 'yellow']

export default function Vision() {
  const { doc, update, setError } = useStore()
  const board = useRef(null)
  const fileRef = useRef(null)
  const [drag, setDrag] = useState(null) // {id, x, y}
  const [edit, setEdit] = useState(null)
  const [quote, setQuote] = useState({ text: '', color: 'lav', goalId: '' })
  const [addingQuote, setAddingQuote] = useState(false)
  const pins = doc.vision.pins
  const linked = pins.filter((p) => p.goalId)
  const goalById = Object.fromEntries(doc.goals.map((g) => [g.id, g]))

  const addPhoto = async (e) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    try {
      const src = await fileToDataUrl(f, 700, 0.8)
      update((d) => d.vision.pins.push({ id: uid(), type: 'photo', src, text: '', x: 10 + Math.random() * 50, y: 10 + Math.random() * 40, r: Math.round(Math.random() * 8 - 4), goalId: null }))
    } catch { setError('Could not read that photo.') }
  }

  const down = (e, p) => {
    if (e.button !== 0 || e.target.closest('button')) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const rect = board.current.getBoundingClientRect()
    setDrag({ id: p.id, ox: e.clientX, oy: e.clientY, x: p.x, y: p.y, w: rect.width, h: rect.height, moved: false })
  }
  const move = (e) => {
    if (!drag) return
    const x = clamp(drag.x + ((e.clientX - drag.ox) / drag.w) * 100, -2, 88)
    const y = clamp(drag.y + ((e.clientY - drag.oy) / drag.h) * 100, -2, 84)
    setDrag({ ...drag, nx: x, ny: y, moved: true })
  }
  const up = () => {
    if (!drag) return
    if (drag.moved) update((d) => { const p = d.vision.pins.find((x) => x.id === drag.id); p.x = drag.nx; p.y = drag.ny })
    else setEdit(pins.find((x) => x.id === drag.id))
    setDrag(null)
  }

  return (
    <div className="page">
      <PageHead kicker={`Vision board · ${linked.length} pin${linked.length === 1 ? '' : 's'} linked to a goal`} title="The life I’m creating">
        <button className="btn btn-ghost btn-sm" onClick={() => setAddingQuote(true)}>+ Quote</button>
        <button className="btn btn-lav btn-sm" onClick={() => fileRef.current.click()}>+ Pin a photo</button>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={addPhoto} />
      </PageHead>
      <div className="board" ref={board} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        {!pins.length && <p className="board-empty hand">pin it, then plan it — add a photo or a quote</p>}
        {pins.map((p) => {
          const x = drag?.id === p.id && drag.moved ? drag.nx : p.x
          const y = drag?.id === p.id && drag.moved ? drag.ny : p.y
          return (
            <div key={p.id} className={`pin ${p.type} c-${p.color || 'paper'} ${drag?.id === p.id ? 'dragging' : ''}`}
              style={{ left: `${x}%`, top: `${y}%`, '--r': `${p.r || 0}deg` }} onPointerDown={(e) => down(e, p)}>
              {p.type === 'photo' ? <img src={p.src} alt={p.text || 'Vision photo'} draggable={false} /> : null}
              {p.text && <span className="hand">{p.text}</span>}
              {p.goalId && goalById[p.goalId] && <i className="mono pin-goal">goal · {Math.round(goalProgress(goalById[p.goalId]))}%</i>}
            </div>
          )
        })}
      </div>
      <p className="mono small muted">Drag pins to arrange · tap a pin to edit, caption or link it to a goal · saves itself</p>

      {linked.length > 0 && (
        <div className="linked">
          {linked.filter((p) => goalById[p.goalId]).map((p) => {
            const g = goalById[p.goalId]
            return (
              <Card key={p.id} kicker="Linked goal" title={g.title}>
                <Bar value={goalProgress(g)} />
                <p className="mono small muted">{Math.round(goalProgress(g))}% · from “{p.text || 'a photo'}”</p>
                <Link className="mono small" to={`/app/goals/${g.id}`}>Open plan →</Link>
              </Card>
            )
          })}
        </div>
      )}
      <p className="hand footnote">the photo you keep looking at is usually the goal you’re avoiding</p>

      <Modal open={addingQuote} onClose={() => setAddingQuote(false)} title="Add a quote or affirmation">
        <form className="form" onSubmit={(e) => { e.preventDefault(); if (!quote.text.trim()) return; update((d) => d.vision.pins.push({ id: uid(), type: 'quote', text: quote.text.trim(), color: quote.color, goalId: quote.goalId || null, x: 20 + Math.random() * 40, y: 20 + Math.random() * 40, r: Math.round(Math.random() * 6 - 3) })); setQuote({ text: '', color: 'lav', goalId: '' }); setAddingQuote(false) }}>
          <label className="field">Words<input className="input" autoFocus maxLength={80} value={quote.text} onChange={(e) => setQuote({ ...quote, text: e.target.value })} placeholder="I am allowed to want a big life." /></label>
          <div className="row">{COLORS.map((c) => <button type="button" key={c} className={`swatch c-${c} ${quote.color === c ? 'on' : ''}`} onClick={() => setQuote({ ...quote, color: c })} aria-label={c} />)}</div>
          <label className="field">Link to a goal (optional)<select className="select" value={quote.goalId} onChange={(e) => setQuote({ ...quote, goalId: e.target.value })}><option value="">No goal</option>{doc.goals.map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}</select></label>
          <div className="row end"><button className="btn btn-lav btn-sm">Pin it</button></div>
        </form>
      </Modal>

      <Modal open={!!edit} onClose={() => setEdit(null)} title="Edit pin">
        {edit && (
          <form className="form" onSubmit={(e) => { e.preventDefault(); update((d) => { const p = d.vision.pins.find((x) => x.id === edit.id); Object.assign(p, { text: edit.text, color: edit.color, goalId: edit.goalId || null }) }); setEdit(null) }}>
            {edit.type === 'photo' && <img className="edit-photo" src={edit.src} alt="" />}
            <label className="field">{edit.type === 'photo' ? 'Caption' : 'Words'}<input className="input" maxLength={80} value={edit.text || ''} onChange={(e) => setEdit({ ...edit, text: e.target.value })} /></label>
            {edit.type === 'quote' && <div className="row">{COLORS.map((c) => <button type="button" key={c} className={`swatch c-${c} ${edit.color === c ? 'on' : ''}`} onClick={() => setEdit({ ...edit, color: c })} aria-label={c} />)}</div>}
            <label className="field">Linked goal<select className="select" value={edit.goalId || ''} onChange={(e) => setEdit({ ...edit, goalId: e.target.value })}><option value="">No goal</option>{doc.goals.map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}</select></label>
            <div className="row between">
              <button type="button" className="btn btn-danger btn-sm" onClick={() => { update((d) => { d.vision.pins = d.vision.pins.filter((x) => x.id !== edit.id) }); setEdit(null) }}>Remove pin</button>
              <button className="btn btn-lav btn-sm">Save</button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  )
}

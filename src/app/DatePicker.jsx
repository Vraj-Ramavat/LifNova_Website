import { useEffect, useRef, useState } from 'react'
import { DOW, MONTHS, dayKey, fromKey } from '../lib/util'

/** Quick choices shown under the calendar. Each returns a Date. */
export const QUICK = {
  today: ['Today', () => new Date()],
  tomorrow: ['Tomorrow', () => { const d = new Date(); d.setDate(d.getDate() + 1); return d }],
  nextWeek: ['In a week', () => { const d = new Date(); d.setDate(d.getDate() + 7); return d }],
  endMonth: ['End of month', () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth() + 1, 0) }],
  in3m: ['In 3 months', () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth() + 3, d.getDate()) }],
  in6m: ['In 6 months', () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth() + 6, d.getDate()) }],
  end2027: ['End of 2027', () => new Date(2027, 11, 31)],
}

const fmt = (k) => (k ? fromKey(k).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) : 'Pick a date')

/**
 * Glass calendar date picker.
 * value / min / max are 'YYYY-MM-DD'. `marks` = { 'YYYY-MM-DD': '🎯' } to show small markers on days.
 */
export default function DatePicker({ value, onChange, min, max, quick = ['today', 'tomorrow', 'nextWeek', 'endMonth'], marks = {}, label = 'Date' }) {
  const [open, setOpen] = useState(false)
  const base = value ? fromKey(value) : new Date()
  const [view, setView] = useState({ y: base.getFullYear(), m: base.getMonth() })
  const [turn, setTurn] = useState('')
  const box = useRef(null)
  const today = dayKey()

  useEffect(() => {
    if (!open) return
    const b = value ? fromKey(value) : new Date()
    setView({ y: b.getFullYear(), m: b.getMonth() })
    const off = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false) }
    const esc = (e) => { if (e.key === 'Escape') { e.stopPropagation(); setOpen(false) } }
    document.addEventListener('pointerdown', off)
    document.addEventListener('keydown', esc, true)
    return () => { document.removeEventListener('pointerdown', off); document.removeEventListener('keydown', esc, true) }
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  const go = (dir) => {
    setTurn(dir > 0 ? 'turn-next' : 'turn-prev')
    setTimeout(() => setView((v) => { const d = new Date(v.y, v.m + dir, 1); return { y: d.getFullYear(), m: d.getMonth() } }), 140)
    setTimeout(() => setTurn(''), 420)
  }
  const ok = (k) => (!min || k >= min) && (!max || k <= max)
  const pick = (k) => { if (!ok(k)) return; onChange(k); setOpen(false) }

  const first = new Date(view.y, view.m, 1)
  const lead = (first.getDay() + 6) % 7
  const days = new Date(view.y, view.m + 1, 0).getDate()
  const cells = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => dayKey(new Date(view.y, view.m, i + 1)))]
  while (cells.length % 7) cells.push(null)

  return (
    <div className="dp" ref={box}>
      <button type="button" className={`dp-btn ${value ? '' : 'empty'}`} onClick={() => setOpen(!open)} aria-haspopup="dialog" aria-expanded={open} aria-label={`${label}: ${fmt(value)}`}>
        <span className="dp-ico" aria-hidden="true">
          <i>{value ? MONTHS[fromKey(value).getMonth()] : '—'}</i><b>{value ? fromKey(value).getDate() : '·'}</b>
        </span>
        <span className="dp-txt">{fmt(value)}</span>
        <span className="dp-car" aria-hidden="true">▾</span>
      </button>
      {open && (
        <div className="dp-pop" role="dialog" aria-label={`Choose ${label.toLowerCase()}`}>
          <div className="dp-head">
            <button type="button" className="icon-btn" onClick={() => go(-1)} aria-label="Previous month">‹</button>
            <b>{MONTHS[view.m]} {view.y}</b>
            <button type="button" className="icon-btn" onClick={() => go(1)} aria-label="Next month">›</button>
          </div>
          <div className="dp-dow mono">{DOW.map((d) => <span key={d}>{d.slice(0, 2)}</span>)}</div>
          <div className={`dp-grid ${turn}`}>
            {cells.map((k, i) => k ? (
              <button type="button" key={k} disabled={!ok(k)}
                className={`dp-day ${k === value ? 'sel' : ''} ${k === today ? 'today' : ''}`}
                onClick={() => pick(k)} aria-label={fromKey(k).toDateString()} aria-pressed={k === value}>
                {fromKey(k).getDate()}
                {marks[k] && <em aria-hidden="true">{marks[k]}</em>}
              </button>
            ) : <span key={'e' + i} />)}
          </div>
          {quick.length > 0 && (
            <div className="dp-quick">
              {quick.map((q) => {
                const [lbl, fn] = QUICK[q]
                const k = dayKey(fn())
                return <button type="button" key={q} className="chip" disabled={!ok(k)} onClick={() => pick(k)}>{lbl}</button>
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

import { useState } from 'react'
import { useStore } from '../../lib/store'
import { MONTHS, addDays, dayKey, fromKey, goalProgress, isGoalDone, streakFrom, weekStart } from '../../lib/util'
import MonthCity from '../MonthCity'
import { Card, Modal, PageHead, Stat } from '../ui'
import { overall } from '../helpers'

export function Heatmap({ activity, color = 'var(--lav)', onPick }) {
  // last 53 weeks, Monday-first columns
  const end = new Date()
  const start = addDays(weekStart(end), -52 * 7)
  const cols = []
  for (let w = 0; w < 53; w++) {
    const col = []
    for (let d = 0; d < 7; d++) {
      const day = addDays(start, w * 7 + d)
      const k = dayKey(day)
      col.push({ k, v: day > end ? -1 : activity[k] || 0, m: day.getDate() <= 7 && d === 0 ? MONTHS[day.getMonth()] : '' })
    }
    cols.push(col)
  }
  return (
    <div className="heatmap-wrap">
      <div className="heatmap">
        {cols.map((col, i) => (
          <div key={i} className="hm-col">
            <span className="mono hm-m">{col[0].m}</span>
            {col.map((c) => {
              const style = { background: c.v < 0 ? 'transparent' : c.v ? color : 'var(--line)', opacity: c.v > 0 ? 0.35 + Math.min(4, c.v) * 0.16 : 1 }
              const label = `${fromKey(c.k).toDateString()} · ${c.v > 0 ? c.v + ' wins' : 'rest'}`
              return onPick && c.v >= 0
                ? <button key={c.k} type="button" className="hm-cell" title={`${label} — open this month in 3D`} aria-label={`${label}. Open this month in 3D`} style={style} onClick={() => onPick(c.k)} />
                : <i key={c.k} title={label} style={style} />
            })}
          </div>
        ))}
      </div>
      <div className="hm-legend mono"><span>less</span>{[0, 1, 2, 3, 4].map((v) => <i key={v} style={{ background: v ? color : 'var(--line)', opacity: v ? 0.35 + v * 0.16 : 1 }} />)}<span>more</span></div>
    </div>
  )
}

export function LineChart({ points, unit = '', color = 'var(--lav)', height = 160 }) {
  if (points.length < 2) return <p className="muted">Record at least two entries to see a chart.</p>
  const W = 600, H = height, P = 28
  const ys = points.map((p) => p.v)
  const min = Math.min(...ys), max = Math.max(...ys)
  const span = max - min || 1
  const x = (i) => P + (i / (points.length - 1)) * (W - P * 2)
  const y = (v) => H - P - ((v - min) / span) * (H - P * 2)
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${x(i)},${y(p.v)}`).join(' ')
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label="Chart">
      <path d={`${d} L${x(points.length - 1)},${H - P} L${x(0)},${H - P} Z`} fill={color} opacity=".12" />
      <path d={d} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      {points.map((p, i) => <circle key={i} cx={x(i)} cy={y(p.v)} r="3.5" fill={color}><title>{p.label}: {p.v}{unit}</title></circle>)}
      <text x={P} y={14} className="chart-t">{max}{unit}</text>
      <text x={P} y={H - 8} className="chart-t">{min}{unit}</text>
      <text x={W - P} y={H - 8} textAnchor="end" className="chart-t">{points[points.length - 1].label}</text>
    </svg>
  )
}

export default function Progress() {
  const { doc, reminders } = useStore()
  const [cityDay, setCityDay] = useState(null)
  const measurable = doc.goals.filter((g) => g.target)
  const [gid, setGid] = useState(measurable[0]?.id || '')
  const g = doc.goals.find((x) => x.id === gid)
  const pts = []
  if (g) {
    let acc = (Number(g.current) || 0) - (g.log || []).reduce((s, l) => s + l.v, 0)
    pts.push({ label: 'start', v: acc })
    for (const l of g.log || []) { acc += l.v; pts.push({ label: l.date, v: acc }) }
  }
  return (
    <div className="page">
      <PageHead kicker="2027 · 365 days" title="Your little wins, adding up" />
      <div className="stats">
        <Stat label="Overall progress" value={`${Math.round(overall(doc.goals))}%`} accent />
        <Stat label="Goals achieved" value={doc.goals.filter(isGoalDone).length} />
        <Stat label="Active days" value={Object.keys(doc.activity).length} />
        <Stat label="Current streak" value={`${streakFrom(doc.activity)}d`} />
      </div>
      <Card kicker="365 days of becoming" title="A record, not a scoreboard"
        action={<button className="btn btn-ghost btn-xs" onClick={() => setCityDay(dayKey())}>View in 3D</button>}>
        <Heatmap activity={doc.activity} onPick={setCityDay} />
        <p className="mono small muted">Tap any day to see its month as a 3D glass city.</p>
      </Card>
      <Modal wide open={!!cityDay} onClose={() => setCityDay(null)} title="Your month, in 3D">
        {cityDay && <MonthCity key={cityDay.slice(0, 7)} doc={doc} reminders={reminders} selected={cityDay} onSelect={setCityDay} />}
      </Modal>
      <div className="two">
        <Card kicker="Measured progress" title={g ? g.title : 'Pick a measurable goal'} action={measurable.length > 1 && (
          <select className="select sm" value={gid} onChange={(e) => setGid(e.target.value)} aria-label="Goal">{measurable.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}</select>)}>
          {g ? <><LineChart points={pts} unit={g.unit === '₹' ? '' : ''} /><p className="mono small muted">{g.unit === '₹' ? '₹' : ''}{Number(g.current).toLocaleString('en-IN')} of {g.unit === '₹' ? '₹' : ''}{Number(g.target).toLocaleString('en-IN')} {g.unit !== '₹' ? g.unit : ''} · recorded progress only. Checking off a planning task never moves the number.</p></>
            : <p className="muted">Give a goal a target number (₹, km, books…) to chart it here.</p>}
        </Card>
        <Card kicker="All goals" title="Where each one stands">
          {doc.goals.map((x) => (
            <div key={x.id} className="gp-row"><span>{x.title}</span><div className="bar"><i style={{ width: goalProgress(x) + '%' }} /></div><small className="mono">{Math.round(goalProgress(x))}%</small></div>
          ))}
          {!doc.goals.length && <p className="muted">No goals yet.</p>}
        </Card>
      </div>
    </div>
  )
}

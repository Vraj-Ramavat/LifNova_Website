import { useEffect, useRef, useState } from 'react'
import { clamp } from '../lib/util'

export function Card({ title, kicker, action, children, className = '', ...rest }) {
  return (
    <section className={`card ${className}`} {...rest}>
      {(title || kicker || action) && (
        <header className="card-h">
          <div>{kicker && <span className="mono kicker">{kicker}</span>}{title && <h3>{title}</h3>}</div>
          {action}
        </header>
      )}
      {children}
    </section>
  )
}

export function PageHead({ kicker, title, sub, children }) {
  return (
    <div className="page-head">
      <div>
        {kicker && <span className="mono kicker">{kicker}</span>}
        <h1>{title}</h1>
        {sub && <p className="muted">{sub}</p>}
      </div>
      {children && <div className="row">{children}</div>}
    </div>
  )
}

export function Stat({ label, value, sub, accent }) {
  return (
    <div className={`stat ${accent ? 'accent' : ''}`}>
      <span className="mono">{label}</span>
      <b>{value}</b>
      {sub && <small>{sub}</small>}
    </div>
  )
}

export function Ring({ value = 0, size = 64, stroke = 7, color = 'var(--lav)', children }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--line)" strokeWidth={stroke} fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - clamp(value / 100))} transform={`rotate(-90 ${size / 2} ${size / 2})`} style={{ transition: 'stroke-dashoffset .8s ease' }} />
      </svg>
      <div className="ring-in">{children ?? `${Math.round(value)}%`}</div>
    </div>
  )
}

export function Bar({ value = 0, alt }) {
  return <div className={`bar ${alt ? 'alt' : ''}`}><i style={{ width: `${clamp(value / 100) * 100}%` }} /></div>
}

export function Modal({ open, onClose, title, children, wide }) {
  const box = useRef(null)
  useEffect(() => {
    if (!open) return
    const opener = document.activeElement
    // move focus into the dialog (unless a field inside already took it)
    setTimeout(() => { if (box.current && !box.current.contains(document.activeElement)) box.current.querySelector('input, select, textarea, button:not(.modal-x)')?.focus() }, 0)
    const k = (e) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'Tab' && box.current) { // keep Tab inside the dialog
        const f = [...box.current.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])')]
        if (!f.length) return
        const first = f[0], last = f[f.length - 1]
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
      }
    }
    window.addEventListener('keydown', k)
    return () => { window.removeEventListener('keydown', k); opener?.focus?.() }
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!open) return null
  return (
    <div className="modal-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={box} className={`modal ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <header><h3>{title}</h3><button className="icon-btn modal-x" onClick={onClose} aria-label="Close">×</button></header>
        {children}
      </div>
    </div>
  )
}

export function Empty({ icon = '✦', title, text, children }) {
  return (
    <div className="empty">
      <span className="empty-i">{icon}</span>
      <b>{title}</b>
      {text && <p>{text}</p>}
      {children}
    </div>
  )
}

export function Check({ on, onClick, label }) {
  return (
    <button type="button" className={`check ${on ? 'on' : ''}`} onClick={onClick} aria-pressed={on} aria-label={label}>
      <svg viewBox="0 0 16 16"><path d="M3.5 8.5l3 3 6-7" /></svg>
    </button>
  )
}

/* ---------------------------------------------------------- focus timer */
export function FocusTimer({ minutes = 25 }) {
  const [len, setLen] = useState(minutes * 60)
  const [left, setLeft] = useState(minutes * 60)
  const [run, setRun] = useState(false)
  useEffect(() => {
    if (!run) return
    const id = setInterval(() => setLeft((l) => {
      if (l <= 1) { setRun(false); try { new Audio('data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=').play() } catch {} return 0 }
      return l - 1
    }), 1000)
    return () => clearInterval(id)
  }, [run])
  const set = (m) => { setRun(false); setLen(m * 60); setLeft(m * 60) }
  const mm = String(Math.floor(left / 60)).padStart(2, '0')
  const ss = String(left % 60).padStart(2, '0')
  return (
    <div className="focus">
      <Ring value={100 - (left / len) * 100} size={84} stroke={6}><span className="focus-t">{mm}:{ss}</span></Ring>
      <div className="focus-r">
        <span className="mono kicker">Focus</span>
        <div className="row">
          <button className="btn btn-lav btn-xs" onClick={() => setRun(!run)}>{run ? 'Pause' : left === 0 ? 'Done ♡' : 'Start'}</button>
          <button className="btn btn-ghost btn-xs" onClick={() => set(len / 60)}>Reset</button>
        </div>
        <div className="row">{[15, 25, 45].map((m) => <button key={m} className={`chip ${len === m * 60 ? 'on' : ''}`} onClick={() => set(m)}>{m}m</button>)}</div>
      </div>
    </div>
  )
}

/* ---------------------------------------------------------- photo cropper (fixed 512×512) */
export const PHOTO_SIZE = 512

export function PhotoCropper({ src, onCancel, onDone }) {
  const VIEW = 280
  const imgRef = useRef(null)
  const [nat, setNat] = useState(null)
  const [zoom, setZoom] = useState(1)
  const [off, setOff] = useState({ x: 0, y: 0 })
  const drag = useRef(null)

  useEffect(() => {
    const img = new Image()
    img.onload = () => { imgRef.current = img; setNat({ w: img.width, h: img.height }) }
    img.src = src
  }, [src])

  if (!nat) return <p className="muted">Loading photo…</p>
  const base = VIEW / Math.min(nat.w, nat.h)
  const sc = base * zoom
  const dw = nat.w * sc, dh = nat.h * sc
  const lim = (o) => ({ x: clamp(o.x, VIEW - dw, 0), y: clamp(o.y, VIEW - dh, 0) })
  const pos = lim(off.x === 0 && off.y === 0 && !drag.current ? { x: (VIEW - dw) / 2, y: (VIEW - dh) / 2 } : off)

  const down = (e) => { e.currentTarget.setPointerCapture(e.pointerId); drag.current = { sx: e.clientX, sy: e.clientY, o: pos } }
  const move = (e) => { if (!drag.current) return; const d = drag.current; setOff(lim({ x: d.o.x + e.clientX - d.sx, y: d.o.y + e.clientY - d.sy })) }
  const up = () => { drag.current = null }
  const zoomTo = (z) => {
    const nz = clamp(z, 1, 4)
    const cx = VIEW / 2, cy = VIEW / 2
    const k = nz / zoom
    setZoom(nz)
    setOff(lim({ x: cx - (cx - pos.x) * k, y: cy - (cy - pos.y) * k }))
  }
  const save = () => {
    const c = document.createElement('canvas')
    c.width = c.height = PHOTO_SIZE
    const r = PHOTO_SIZE / VIEW
    c.getContext('2d').drawImage(imgRef.current, pos.x * r, pos.y * r, dw * r, dh * r)
    onDone(c.toDataURL('image/jpeg', 0.86))
  }

  return (
    <div className="cropper">
      <div className="crop-view" style={{ width: VIEW, height: VIEW }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
        tabIndex={0} role="group" aria-label="Photo crop area. Use arrow keys to move the photo, plus and minus to zoom."
        onKeyDown={(e) => {
          const st = e.shiftKey ? 20 : 6
          const d = { ArrowLeft: [st, 0], ArrowRight: [-st, 0], ArrowUp: [0, st], ArrowDown: [0, -st] }[e.key]
          if (d) { e.preventDefault(); setOff(lim({ x: pos.x + d[0], y: pos.y + d[1] })) }
          if (e.key === '+' || e.key === '=') { e.preventDefault(); zoomTo(zoom + 0.2) }
          if (e.key === '-') { e.preventDefault(); zoomTo(zoom - 0.2) }
        }}>
        <img src={src} alt="Photo being cropped" draggable={false} style={{ width: dw, height: dh, transform: `translate(${pos.x}px, ${pos.y}px)` }} />
        <div className="crop-guide" />
      </div>
      <div className="row center">
        <button type="button" className="icon-btn" onClick={() => zoomTo(zoom - 0.2)} aria-label="Zoom out">−</button>
        <input type="range" min="1" max="4" step="0.01" value={zoom} onChange={(e) => zoomTo(+e.target.value)} aria-label="Zoom" />
        <button type="button" className="icon-btn" onClick={() => zoomTo(zoom + 0.2)} aria-label="Zoom in">+</button>
      </div>
      <p className="mono small muted center">Drag to position · saved as a {PHOTO_SIZE}×{PHOTO_SIZE} square</p>
      <div className="row end">
        <button type="button" className="btn btn-ghost btn-sm" onClick={onCancel}>Cancel</button>
        <button type="button" className="btn btn-lav btn-sm" onClick={save}>Use this photo</button>
      </div>
    </div>
  )
}

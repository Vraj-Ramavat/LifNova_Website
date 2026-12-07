import { useEffect, useRef } from 'react'
import { useTheme } from '../lib/theme'

/**
 * "Tide" theme switch.
 * Light: white glossy pill, turquoise water, little pixel fish, glass bubble on the left.
 * Click: a wave surges, the bubble rolls right and scoops the fish up.
 * Dark: navy track, deep-blue water with ripples, fish resting inside the bubble.
 */
const lerp = (a, b, t) => a + (b - a) * t
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
const mix = (a, b, t) => {
  const A = hex(a), B = hex(b)
  return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], t))).join(',')})`
}
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

const FISH = ['..##...', '#.####.', '#####o#', '#.####.', '..##...']

export default function TideToggle({ size = 'sm', className = '' }) {
  const { theme, setTheme } = useTheme()
  const dark = theme === 'dark'
  const ref = useRef(null)
  const st = useRef({ p: dark ? 1 : 0, from: dark ? 1 : 0, to: dark ? 1 : 0, start: 0, bubbles: [] })

  const W = size === 'lg' ? 150 : 86
  const H = size === 'lg' ? 66 : 38

  useEffect(() => {
    const s = st.current
    const target = dark ? 1 : 0
    if (s.to !== target) {
      s.from = s.p
      s.to = target
      s.start = performance.now()
      for (let i = 0; i < 14; i++) s.bubbles.push({ x: Math.random(), y: 1, v: 0.25 + Math.random() * 0.5, r: 0.6 + Math.random() * 1.6, life: 1 })
    }
  }, [dark])

  useEffect(() => {
    const c = ref.current
    const ctx = c.getContext('2d')
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    c.width = W * dpr
    c.height = H * dpr
    ctx.scale(dpr, dpr)
    let raf
    const DUR = 1300
    const s = st.current

    const draw = (now) => {
      const time = now / 1000
      // animation progress
      let k = 1
      if (s.from !== s.to) {
        k = Math.min(1, (now - s.start) / DUR)
        s.p = lerp(s.from, s.to, ease(k))
        if (k >= 1) s.from = s.to
      }
      const p = s.p
      const surge = s.from !== s.to ? Math.sin(Math.PI * k) : 0 // 0..1..0 during the move

      const r = H / 2
      ctx.clearRect(0, 0, W, H)
      ctx.save()
      ctx.beginPath()
      ctx.roundRect(0, 0, W, H, r)
      ctx.clip()

      // sky
      const sky = ctx.createLinearGradient(0, 0, 0, H)
      sky.addColorStop(0, mix('#ffffff', '#0d1a38', p))
      sky.addColorStop(1, mix('#e7f6f6', '#142a55', p))
      ctx.fillStyle = sky
      ctx.fillRect(0, 0, W, H)

      // water surface
      const level = H * lerp(0.56, 0.6, p)
      const bx = lerp(r, W - r, p)
      const crestX = bx + (s.to > s.from ? -1 : 1) * r * 0.55
      const surf = (x) =>
        level +
        Math.sin(x * 0.11 + time * 2.2) * (H * 0.025) +
        Math.sin(x * 0.05 - time * 1.3) * (H * 0.02) -
        surge * H * 0.42 * Math.exp(-Math.pow((x - crestX) / (r * 0.9), 2))

      ctx.beginPath()
      ctx.moveTo(0, H)
      for (let x = 0; x <= W; x += 2) ctx.lineTo(x, surf(x))
      ctx.lineTo(W, H)
      ctx.closePath()
      const wg = ctx.createLinearGradient(0, level - H * 0.3, 0, H)
      wg.addColorStop(0, mix('#6fe0d8', '#2f6fc4', p))
      wg.addColorStop(1, mix('#17a39c', '#0a2560', p))
      ctx.fillStyle = wg
      ctx.fill()

      // surface highlight
      ctx.beginPath()
      for (let x = 0; x <= W; x += 2) x === 0 ? ctx.moveTo(x, surf(x)) : ctx.lineTo(x, surf(x))
      ctx.strokeStyle = `rgba(255,255,255,${lerp(0.75, 0.35, p)})`
      ctx.lineWidth = 1
      ctx.stroke()

      // light rays (day) / ripple lines (night)
      ctx.save()
      ctx.globalAlpha = 0.12 * (1 - p)
      ctx.fillStyle = '#ffffff'
      for (let i = 0; i < 5; i++) {
        const x0 = ((i * W) / 4 + time * 6) % (W + 20) - 10
        ctx.beginPath()
        ctx.moveTo(x0, level)
        ctx.lineTo(x0 + 6, level)
        ctx.lineTo(x0 - 4, H)
        ctx.lineTo(x0 - 10, H)
        ctx.fill()
      }
      ctx.restore()
      if (p > 0.05) {
        ctx.save()
        ctx.globalAlpha = 0.28 * p
        ctx.strokeStyle = '#9cc4ff'
        ctx.lineWidth = 0.6
        for (let j = 0; j < 3; j++) {
          ctx.beginPath()
          const yy = H * (0.78 + j * 0.07)
          for (let x = 0; x <= W; x += 3) {
            const y = yy + Math.sin(x * 0.25 + time * 1.5 + j) * 1.1
            x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)
          }
          ctx.stroke()
        }
        ctx.restore()
      }

      // rising bubbles
      s.bubbles = s.bubbles.filter((b) => b.life > 0)
      if (Math.random() < 0.03) s.bubbles.push({ x: Math.random(), y: 1, v: 0.12 + Math.random() * 0.2, r: 0.5 + Math.random(), life: 1 })
      for (const b of s.bubbles) {
        b.y -= b.v * 0.016
        b.life = b.y > (level / H) ? 1 : 0
        ctx.beginPath()
        ctx.arc(b.x * W, b.y * H, b.r * (H / 38), 0, Math.PI * 2)
        ctx.strokeStyle = 'rgba(255,255,255,.7)'
        ctx.lineWidth = 0.6
        ctx.stroke()
      }

      // fish: swims in water by day, rides in the bubble by night
      const px = H / 30
      const swimX = W * 0.62 + Math.sin(time * 0.7) * W * 0.16
      const swimY = level + H * 0.17 + Math.sin(time * 2) * 1
      const dir = Math.cos(time * 0.7) >= 0 ? 1 : -1
      const inX = bx - px * 3.5
      const inY = H / 2 + r * 0.25 + Math.sin(time * 2.4) * 0.8
      const fx = lerp(swimX, inX, p)
      const fy = lerp(swimY, inY, p) - surge * H * 0.25
      const fdir = p > 0.5 ? (Math.sin(time * 0.9) > 0 ? 1 : -1) : dir
      ctx.save()
      ctx.translate(fx + px * 3.5, fy)
      ctx.scale(fdir, 1)
      FISH.forEach((row, yy) =>
        [...row].forEach((ch, xx) => {
          if (ch === '.') return
          ctx.fillStyle = ch === 'o' ? '#1a1a1a' : xx < 2 ? '#e2621b' : '#ff8a3d'
          ctx.fillRect(Math.round((xx - 3.5) * px), Math.round((yy - 2.5) * px), Math.ceil(px), Math.ceil(px))
        })
      )
      ctx.restore()

      // glass bubble knob
      const R = r - Math.max(2.5, H * 0.07)
      const by = H / 2
      const g = ctx.createRadialGradient(bx - R * 0.35, by - R * 0.4, R * 0.1, bx, by, R)
      g.addColorStop(0, 'rgba(255,255,255,0.28)')
      g.addColorStop(0.7, 'rgba(255,255,255,0.06)')
      g.addColorStop(1, `rgba(${p > 0.5 ? '160,200,255' : '255,255,255'},0.35)`)
      ctx.beginPath()
      ctx.arc(bx, by, R, 0, Math.PI * 2)
      ctx.fillStyle = g
      ctx.fill()
      ctx.lineWidth = 1.2
      ctx.strokeStyle = mix('#8fc9cc', '#ffffff', p)
      ctx.stroke()
      // highlight
      ctx.beginPath()
      ctx.ellipse(bx - R * 0.38, by - R * 0.48, R * 0.28, R * 0.13, -0.6, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(255,255,255,0.9)'
      ctx.fill()
      ctx.beginPath()
      ctx.arc(bx, by, R * 0.78, 0.25 * Math.PI, 0.62 * Math.PI)
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'
      ctx.lineWidth = 1
      ctx.stroke()
      // fizz inside the bubble while it rolls
      if (surge > 0.05) {
        for (let i = 0; i < 5; i++) {
          const a = time * 3 + i * 1.3
          ctx.beginPath()
          ctx.arc(bx + Math.cos(a) * R * 0.45, by + Math.sin(a * 1.3) * R * 0.4, (H / 38) * (0.8 + (i % 3) * 0.5), 0, Math.PI * 2)
          ctx.strokeStyle = `rgba(255,255,255,${0.8 * surge})`
          ctx.lineWidth = 0.7
          ctx.stroke()
        }
      }

      ctx.restore()
      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    const vis = () => {
      cancelAnimationFrame(raf)
      if (!document.hidden) raf = requestAnimationFrame(draw)
    }
    document.addEventListener('visibilitychange', vis)
    return () => { cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', vis) }
  }, [W, H])

  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={dark ? 'Light mode' : 'Dark mode'}
      className={`tide ${size} ${dark ? 'is-dark' : ''} ${className}`}
      onClick={() => setTheme(dark ? 'light' : 'dark')}
    >
      <canvas ref={ref} style={{ width: W, height: H }} />
    </button>
  )
}

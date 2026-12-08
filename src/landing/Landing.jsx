import { lazyWithReload } from '../lib/lazy'
import { Suspense, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import TideToggle from '../components/TideToggle'
import { useTheme } from '../lib/theme'
import { useStore } from '../lib/store'
import { BUSINESS, PAYMENTS_LIVE, PRICING } from '../lib/config'
import { inr } from '../lib/util'
import '../styles/landing.css'

const HeartScene = lazyWithReload(() => import('./HeartScene'))

/* where the heart flies, section by section (x/y as fractions of the viewport) */
const KEYS = [
  { id: 'hero', x: 0.22, y: -0.02, s: 0.95, rx: 0.15, ry: -0.5, rz: 0.12 },
  { id: 'pain', x: -0.34, y: 0.06, s: 0.62, rx: 0.1, ry: 0.9, rz: -0.25 },
  { id: 'inside', at: 0.15, x: 0.4, y: 0.34, s: 0.4, rx: -0.2, ry: 2.2, rz: 0.3 },
  { id: 'fitness', x: -0.31, y: 0.0, s: 0.85, rx: 0.3, ry: 3.4, rz: -0.35 },
  { id: 'together', at: 0.35, x: 0.36, y: 0.3, s: 0.4, rx: 0, ry: 6.28, rz: 0 },
  { id: 'spectrum', x: -0.27, y: 0.0, s: 0.52, rx: 0.12, ry: 6.9, rz: 0.08, spread: 1 },
  { id: 'connect', x: 0.37, y: -0.05, s: 0.55, rx: -0.15, ry: 8.2, rz: -0.2 },
  { id: 'pricing', at: 0.45, x: -0.39, y: 0.05, s: 0.4, rx: 0.1, ry: 9.4, rz: 0.3 },
  { id: 'founders', x: 0.3, y: 0.0, s: 0.75, rx: 0.2, ry: 10.6, rz: -0.15 },
  { id: 'faq', x: -0.4, y: -0.15, s: 0.4, rx: 0, ry: 11.5, rz: 0.2 },
  { id: 'final', at: 0.4, x: 0.27, y: 0.0, s: 0.75, rx: 0.1, ry: 12.56, rz: 0 },
]

function Loader({ done }) {
  const [n, setN] = useState(0)
  const [force, setForce] = useState(false)
  useEffect(() => { const t = setTimeout(() => setForce(true), 2600); return () => clearTimeout(t) }, [])
  useEffect(() => {
    let v = 0
    const id = setInterval(() => { v = Math.min(100, v + 3 + Math.random() * 9); setN(Math.round(v)); if (v >= 100) clearInterval(id) }, 60)
    return () => clearInterval(id)
  }, [])
  return (
    <div className={`loader ${(done && n >= 100) || force ? 'out' : ''}`}>
      <div className="loader-top mono"><span>Life</span><span className="loader-dot" /><span>New beginnings</span></div>
      <div className="loader-num">{String(n).padStart(2, '0')}</div>
      <div className="loader-scribble hand">begin again.</div>
      <div className="loader-bar"><i style={{ width: n + '%' }} /></div>
      <div className="mono loader-cap">Loading LIFNOVA</div>
    </div>
  )
}

function Tag({ children, className = '', style }) {
  return <span className={`tag mono ${className}`} style={style}>{children}</span>
}

function Faq() {
  const items = [
    ['What is LIFNOVA?', 'One app for your 2027 goals and your fitness. Goals break into milestones and daily steps; habits, workouts and reminders sit next to them; and your progress shows up in charts and a 3D calendar.'],
    ['How does partner mode work?', 'You each make your own account. One of you creates an invite code, the other types it in, and you are linked. Then you can see each other’s progress, share goals you both edit, cheer workouts and set a weekly challenge.'],
    ['Can my partner change my goals?', 'Only joint goals, which you both edit. For your personal goals your partner can send a suggestion — nothing changes unless you press Accept.'],
    ['What can my partner see?', 'Only what you switch on in Settings → Privacy: goals, workouts, habits, water/steps/sleep and body stats each have their own switch. Body stats are off by default.'],
    PAYMENTS_LIVE
      ? ['How much does it cost?', `${inr(PRICING.early)} once, including all taxes, for you and one partner. It is not a subscription and nothing renews.`]
      : ['How much does it cost?', `Nothing right now — LIFNOVA is free during early access and we don’t ask for a card. When payments open, the price will be ${inr(PRICING.early)} once for you and one partner, shown in full before you pay. It won’t be a subscription.`],
    ['Does it work on my phone?', 'Yes. It works in your phone’s browser and you can add it to your Home Screen like an app. Photos can come straight from your camera roll.'],
    ['How do I delete my data?', 'Settings → Delete my account removes your account and everything in it straight away. You can also export a backup first.'],
    ['Can we unlink later?', 'Yes, any time from the Partner page. Your own planner stays as it is; only the joint goals are removed.'],
    ['What is the refund policy?', PAYMENTS_LIVE ? 'Full refund if you ask within 14 days of paying. See the Refund Policy for details.' : 'There’s nothing to refund during free early access. Once payments open, you can get a full refund within 14 days — see the Refund Policy.'],
  ]
  const [open, setOpen] = useState(0)
  return (
    <div className="faq-list">
      {items.map(([q, a], i) => (
        <div key={q} className={`faq-item ${open === i ? 'open' : ''}`}>
          <button onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i}>
            <span>{q}</span><i>{open === i ? '–' : '+'}</i>
          </button>
          <div className="faq-a"><p>{a}</p></div>
        </div>
      ))}
    </div>
  )
}

export default function Landing() {
  const { theme } = useTheme()
  const { user, api: dataApi, setError } = useStore()
  const nav = useNavigate()
  const [loaded, setLoaded] = useState(false)
  const [code, setCode] = useState('')
  const [codeMsg, setCodeMsg] = useState('')
  const zoomRef = useRef(1)
  const [zoom, setZoom] = useState(1)
  useEffect(() => { zoomRef.current = zoom }, [zoom])
  useEffect(() => { const t = setTimeout(() => setLoaded(true), 1400); return () => clearTimeout(t) }, [])

  // reveal-on-scroll
  useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && e.target.classList.add('in')), { threshold: 0.15 })
    document.querySelectorAll('.reveal').forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])

  const redeem = async (e) => {
    e.preventDefault()
    if (!code.trim()) return
    if (!user) { nav(`/signin?mode=signup&founder=${encodeURIComponent(code.trim())}`); return }
    try { await dataApi.redeemFounder(user.id, code); setCodeMsg('Founders’ pass unlocked. Welcome home ♡') } catch (err) { setCodeMsg(err.message); setError?.(null) }
  }

  const cta = user ? '/app' : '/signin?mode=signup'
  const ctaLabel = user ? 'Open my planner' : PAYMENTS_LIVE ? `Start my 2027 — ${inr(PRICING.early)}` : 'Start free'

  return (
    <div className="landing">
      <a className="skip-link" href="#hero">Skip to content</a>
      <Loader done={loaded} />
      <Suspense fallback={null}><HeartScene keys={KEYS} zoomRef={zoomRef} dark={theme === 'dark'} /></Suspense>

      <div className="zoom-ctl" aria-label="3D zoom">
        <button className="icon-btn" onClick={() => setZoom((z) => Math.min(1.6, +(z + 0.15).toFixed(2)))} aria-label="Zoom in">+</button>
        <button className="icon-btn" onClick={() => setZoom(1)} aria-label="Reset zoom" title="Reset">○</button>
        <button className="icon-btn" onClick={() => setZoom((z) => Math.max(0.55, +(z - 0.15).toFixed(2)))} aria-label="Zoom out">−</button>
      </div>

      <div className="announce mono">{PAYMENTS_LIVE ? <>Early access ♡ {inr(PRICING.early)} once, for two</> : <>Early access is free ♡ no card needed</>}</div>

      <header className="nav">
        <Link to="/" className="brand">LIFNOVA<sup>®</sup></Link>
        <nav className="nav-links mono" aria-label="Sections">
          <a href="#inside">Inside</a><a href="#fitness">Fitness</a><a href="#together">Together</a><a href="#pricing">Pricing</a><a href="#faq">FAQ</a>
        </nav>
        <div className="nav-right">
          <TideToggle />
          {user ? <Link className="btn btn-primary btn-sm" to="/app">Open my planner</Link> : (
            <><Link className="mono nav-signin" to="/signin">Sign in</Link><Link className="btn btn-primary btn-sm" to={cta}>Get access</Link></>
          )}
        </div>
      </header>

      {/* HERO ----------------------------------------------------------- */}
      <section id="hero" className="hero">
        <h1 className="hero-word" aria-label="LIFNOVA">LIFNOVA</h1>
        <div className="hero-panel">
          <div className="hero-copy">
            <Tag>Your interactive 2027 life + fitness planner</Tag>
            <h2>Make 2027 your <em>new beginning.</em></h2>
            <p>Turn the life you want into real goals, daily steps, workouts and streaks — for you, and the person beside you.</p>
            <div className="row">
              <Link className="btn btn-primary" to={cta}>{ctaLabel}</Link>
              <a className="btn btn-ghost" href="#inside">See inside</a>
            </div>
            <p className="mono small muted">{PAYMENTS_LIVE ? 'One payment · covers you + your partner · nothing renews' : 'Free during early access · no card needed · you and your partner'}</p>
          </div>
          <div className="hero-side mono">
            <p>Life,<br />newly begun.</p>
            <ul><li>01 / Vision</li><li>02 / Goals</li><li>03 / Fitness</li><li>04 / Together</li></ul>
          </div>
          <span className="hand scribble s1">life + new beginnings</span>
          <div className="callout c1"><i /><span className="mono">Glass heart · Model 01</span></div>
          <div className="callout c2"><i /><span className="mono">Strength, held gently</span></div>
        </div>
        <div className="hero-foot mono"><span>Scroll</span><span>Vol. 2027</span><span>Ahmedabad · Everywhere</span></div>
      </section>

      {/* PAIN ------------------------------------------------------------ */}
      <section id="pain" className="pain">
        <div className="wrap">
          <Tag>Be honest</Tag>
          <h2 className="big reveal">Ever felt <em>this?</em></h2>
          <div className="notes">
            {[
              'My New Year goals are gone by the second week of January.',
              'I write big plans, then my week just… happens.',
              'My gym streak dies after two weeks. Every time.',
              'My partner and I want the same things — we just never stay in sync.',
            ].map((t, i) => <div key={i} className={`note reveal n${i}`}><span className="hand">{t}</span></div>)}
          </div>
          <p className="hand pain-sign reveal">we built LIFNOVA for this — goals that turn into today’s plan</p>
        </div>
      </section>

      {/* INSIDE ---------------------------------------------------------- */}
      <section id="inside" className="inside">
        <div className="wrap">
          <Tag>Inside LIFNOVA</Tag>
          <h2 className="big reveal">Everything you need to <em>begin again.</em></h2>
          <p className="lead reveal">Your dreams, goals, plans, workouts and progress — finally connected.</p>
          <div className="feat-grid">
            <Feature n="01" title="Life areas" text="Ten areas of life — career, money, health, love, travel and more — each with its goals and next steps.">
              <div className="mini-folders">{['Career', 'Money', 'Health', 'Growth', 'Love', 'Travel'].map((f, i) => <span key={f} style={{ '--p': [20, 47, 62, 38, 80, 48][i] + '%' }}>{f}</span>)}</div>
            </Feature>
            <Feature n="02" title="Goals & action plans" text="Every goal gets milestones and small steps with time estimates, so you know how to start.">
              <div className="mini-goal"><b>Save ₹1,00,000</b><div className="bar"><i style={{ width: '47%' }} /></div><small className="mono">47% · next: move ₹2,000 · 5 min</small></div>
            </Feature>
            <Feature n="03" title="Vision board" text="Photos, quotes and affirmations on a scrapbook canvas. Pin a photo, link it to a goal, watch it move.">
              <div className="mini-vision"><span className="hand">mountains in May</span><span className="hand">savings I don’t touch</span><span className="hand">run without stopping</span></div>
            </Feature>
            <Feature n="04" title="Daily planner + focus timer" text="Pick today’s few steps from your goals, then focus with the built-in 25-minute timer.">
              <div className="mini-list">{['Move ₹2,000 into savings', 'Easy 5 km run', 'Read 20 pages'].map((t, i) => <span key={t} className={i === 0 ? 'done' : ''}>{t}</span>)}</div>
            </Feature>
            <Feature n="05" title="Goal Bingo" text="A 5×5 card of things to do in 2027. Link a square to a goal and it fills itself when you finish.">
              <div className="mini-bingo">{Array.from({ length: 25 }, (_, i) => <i key={i} className={[0, 1, 3, 6, 12, 18, 24, 7, 9].includes(i) ? 'on' : ''} />)}</div>
            </Feature>
            <Feature n="06" title="Habits & 365-day heatmap" text="Tick habits, keep streaks, and watch your year fill up — tap any day to see it in 3D.">
              <div className="mini-heat">{Array.from({ length: 84 }, (_, i) => <i key={i} style={{ opacity: 0.15 + ((i * 37) % 10) / 12 }} />)}</div>
            </Feature>
          </div>
          <p className="mono small muted example-note">Previews use sample data.</p>
        </div>
      </section>

      {/* FITNESS -------------------------------------------------------- */}
      <section id="fitness" className="fitness">
        <div className="wrap split">
          <div className="split-pad" />
          <div>
            <Tag>New · Fitness</Tag>
            <h2 className="big reveal">Train like it <em>matters.</em></h2>
            <p className="lead reveal">Fitness isn’t a separate app any more. Workouts feed your goals, your habits, your streak and your bingo board.</p>
            <div className="fit-cards">
              <div className="fit-card reveal"><span className="mono">Workout log</span><b>Run · 42 min · 7.2 km</b><small>Strength, runs, yoga, HIIT — sets, reps, distance, notes.</small></div>
              <div className="fit-card reveal"><span className="mono">Weekly plan</span><div className="week-dots">{['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <i key={i} className={[0, 2, 4, 5].includes(i) ? 'on' : ''}>{d}</i>)}</div><small>Plan the week, tick it off.</small></div>
              <div className="fit-card reveal"><span className="mono">Body stats</span><svg viewBox="0 0 120 40" className="spark"><polyline points="0,8 20,12 40,14 60,20 80,22 100,27 120,30" /></svg><small>Weight & measurements over time — private by default.</small></div>
              <div className="fit-card reveal"><span className="mono">Daily basics</span><b>💧 6/8 · 👣 8,240 · 😴 7h</b><small>Water, steps and sleep in one tap.</small></div>
              <div className="fit-card reveal"><span className="mono">Personal bests</span><b>Deadlift 100 kg</b><small>Your PBs, celebrated.</small></div>
              <div className="fit-card reveal"><span className="mono">Charts</span><div className="bars">{[3, 4, 2, 5, 4, 6, 5, 4].map((h, i) => <i key={i} style={{ height: h * 7 }} />)}</div><small>Workouts per week, at a glance.</small></div>
            </div>
          </div>
        </div>
      </section>

      {/* TOGETHER ------------------------------------------------------- */}
      <section id="together" className="together">
        <div className="wrap">
          <div className="center-head">
            <Tag>Partner mode</Tag>
            <h2 className="big reveal">Better <em>together.</em></h2>
            <p className="lead reveal">Link with your partner and keep each other going — without ever losing control of your own plan.</p>
          </div>
          <div className="couple">
            <div className="frame-card reveal"><div className="glass-frame"><span>You</span></div><b>You</b><small className="mono">Streak 12d · 64%</small></div>
            <div className="couple-mid reveal">
              <div className="shared-streak"><span className="mono">Shared streak</span><b>9 days</b><small>only grows when you both show up</small></div>
              <div className="challenge"><span className="mono">This week’s challenge</span><b>4 workouts each</b><div className="duo"><div className="bar"><i style={{ width: '75%' }} /></div><div className="bar alt"><i style={{ width: '50%' }} /></div></div></div>
            </div>
            <div className="frame-card reveal"><div className="glass-frame alt"><span>Partner</span></div><b>Your partner</b><small className="mono">Streak 9d · 58%</small></div>
          </div>
          <p className="mono small muted example-note">Example preview with sample numbers — not real users.</p>
          <div className="together-grid">
            <div className="t-card reveal"><b>Joint goals</b><p>Shared goals you both edit — “Save for our trip”, “Run our first 10k”.</p></div>
            <div className="t-card reveal"><b>Suggest, don’t overwrite</b><p>See your partner’s goals and suggest a change. They tap Accept or Decline.</p><div className="row"><span className="pill ok">Accept</span><span className="pill">Decline</span></div></div>
            <div className="t-card reveal"><b>Cheers</b><p>React to each other’s workouts. Small claps, big difference.</p></div>
            <div className="t-card reveal"><b>Your privacy, per item</b><p>Choose exactly what your partner sees — body stats stay private unless you say so.</p></div>
            <div className="t-card reveal"><b>Your face, in glass</b><p>Add a photo of each of you — it lives in a 3D glass frame on your couple dashboard.</p></div>
            <div className="t-card reveal"><b>Unlink any time</b><p>One tap. Your own planner stays exactly as it was.</p></div>
          </div>
        </div>
      </section>

      {/* SPECTRUM ------------------------------------------------------- */}
      <section id="spectrum" className="spectrum">
        <div className="wrap split">
          <div className="split-pad" />
          <div>
            <Tag>Three parts</Tag>
            <h2 className="big reveal">Three hearts. <em>One year.</em></h2>
            <div className="spec-list">
              <div className="spec reveal"><i style={{ background: '#c9bcff' }} /><div><b>Life</b><p>Goals, life areas, vision board and bingo — the shape of the year you want.</p></div></div>
              <div className="spec reveal"><i style={{ background: '#9eeedd' }} /><div><b>Fitness</b><p>Workouts, plans, body stats and daily basics — strength you can see.</p></div></div>
              <div className="spec reveal"><i style={{ background: '#ffc4a8' }} /><div><b>Together</b><p>Partner mode — shared goals, a shared streak and someone cheering for you.</p></div></div>
            </div>
            <span className="hand scribble s2">your own pace.</span>
          </div>
        </div>
      </section>

      {/* CONNECT -------------------------------------------------------- */}
      <section id="connect" className="connect">
        <div className="wrap">
          <Tag>From dream to done</Tag>
          <h2 className="big reveal">Pin it. Plan it. <em>Do it.</em></h2>
          <div className="flow">
            {[
              ['Vision', 'Mountains in May', 'A photo on the board'],
              ['Goal', 'Trip fund — ₹30,000', '₹18,500 saved'],
              ['Plan', 'Milestones, ₹5,000 at a time', '3 of 5 done'],
              ['Today', 'Compare train prices', '25 min · suggested'],
              ['Progress', '62% of the way there', 'recorded savings only'],
            ].map(([k, t, s], i) => (
              <div key={k} className="flow-step reveal" style={{ transitionDelay: i * 80 + 'ms' }}>
                <span className="mono">{String(i + 1).padStart(2, '0')} / {k}</span><b>{t}</b><small>{s}</small>
              </div>
            ))}
          </div>
          <p className="mono small muted">Progress only moves when you record real progress — ticking a planning step doesn’t count as money saved.</p>
        </div>
      </section>

      {/* PRICING -------------------------------------------------------- */}
      <section id="pricing" className="pricing">
        <div className="wrap">
          <div className="center-head">
            <Tag>{PAYMENTS_LIVE ? 'One-time payment · no subscription' : 'Free during early access'}</Tag>
            <h2 className="big reveal">Simple, <em>one-time</em> pricing.</h2>
            <p className="lead">No subscription, no hidden fees, no card on file. The price you see is the price you pay, taxes included.</p>
          </div>
          <div className="price-grid">
            {!PAYMENTS_LIVE && (
              <div className="price-card hot reveal">
                <span className="mono badge">Now · early access</span>
                <div className="price"><b>Free</b></div>
                <p>Every feature, for you and your partner, while we finish setting up payments. No card needed.</p>
                <Link className="btn btn-primary" to={cta}>{ctaLabel}</Link>
                <p className="mono small muted">We’ll tell you before anything changes.</p>
              </div>
            )}
            <div className={`price-card reveal ${PAYMENTS_LIVE ? 'hot' : ''}`}>
              <span className={`mono badge ${PAYMENTS_LIVE ? '' : 'ghost'}`}>{PAYMENTS_LIVE ? 'The 2027 edition' : 'When payments open'}</span>
              <div className="price"><b>{inr(PRICING.early)}</b><span className="mono">INR · once</span></div>
              <p>One payment covers <b>you and your partner</b> for the 2027 edition. Taxes included. Nothing renews.</p>
              {PAYMENTS_LIVE
                ? <><Link className="btn btn-primary" to={cta}>{ctaLabel}</Link><p className="mono small muted">14-day full refund · see the <Link to="/legal/refund">Refund Policy</Link></p></>
                : <p className="mono small muted">14-day full refund once paid · <Link to="/legal/refund">Refund Policy</Link></p>}
            </div>
          </div>
          <div className="included reveal">
            <b className="mono">Everything included</b>
            <ul>
              {['Dashboard, greeting & weekly rhythm', 'Life areas — ten parts of life, one place', 'Goals with milestones & visible progress', 'Personalised action plans in daily steps', 'Daily planner with focus timer', 'Vision board with photos, quotes & affirmations', 'Goal Bingo — 25 squares, lines & wins', 'Habit tracker with streaks', 'Fitness: workouts, plans, body stats, PBs', 'Partner mode: shared goals, streak & challenges', 'Year heatmap that opens in 3D', 'Light & dark mode (with the tide)'].map((t) => <li key={t}>{t}</li>)}
            </ul>
          </div>
        </div>
      </section>

      {/* FOUNDERS ------------------------------------------------------- */}
      <section id="founders" className="founders">
        <div className="wrap split rev">
          <div>
            <Tag>Founders’ pass</Tag>
            <h2 className="big reveal">Made by two. <em>Free for two.</em></h2>
            <p className="lead reveal">LIFNOVA started as the planner we wanted for our own 2027. So the founders’ pass gives the two of us full access, forever, at no cost.</p>
            <form className="founder-form reveal" onSubmit={redeem}>
              <input className="input" placeholder="Enter your founders’ code" value={code} onChange={(e) => setCode(e.target.value)} aria-label="Founders’ code" />
              <button className="btn btn-lav">Unlock free access</button>
            </form>
            {codeMsg && <p className="mono small">{codeMsg}</p>}
            <p className="hand founder-sign">with love, the LIFNOVA two ♡</p>
          </div>
          <div className="split-pad" />
        </div>
      </section>

      {/* FAQ ------------------------------------------------------------ */}
      <section id="faq" className="faq">
        <div className="wrap narrow">
          <Tag>Questions</Tag>
          <h2 className="big reveal">Your <em>questions.</em></h2>
          <Faq />
        </div>
      </section>

      {/* FINAL ---------------------------------------------------------- */}
      <section id="final" className="final">
        <div className="final-top mono"><span>Ready to<br />begin again?</span><span>Two of you,<br />one year.</span></div>
        <div className="final-cta">
          <Link className="btn btn-primary" to={cta}>{ctaLabel}</Link>
          <p className="mono small">{PAYMENTS_LIVE ? 'One payment · 14-day refund · nothing renews' : 'Free during early access · no card needed'}</p>
        </div>
        <h2 className="final-word">/ LIFNOVA</h2>
      </section>

      <footer className="foot">
        <div className="brand">LIFNOVA<sup>®</sup></div>
        <p>Life, newly begun. Plan it, train for it, together.</p>
        <nav className="mono" aria-label="Footer">
          <Link to="/signin">Sign in</Link><Link to={cta}>Get access</Link><a href="#faq">FAQ</a>
          <Link to="/legal/privacy">Privacy</Link><Link to="/legal/terms">Terms</Link><Link to="/legal/refund">Refunds</Link>
          <Link to="/legal/cookies">Cookies</Link><Link to="/legal/contact">Contact & grievances</Link><Link to="/legal/licences">Credits</Link>
        </nav>
        <small className="muted foot-biz">Operated by {BUSINESS.legalName} · {BUSINESS.address} · {BUSINESS.email}</small>
        <small className="mono muted">LIFNOVA · The 2027 Edition · For ages {BUSINESS.minAge}+</small>
      </footer>
    </div>
  )
}

function Feature({ n, title, text, children }) {
  return (
    <article className="feat reveal">
      <span className="mono feat-n">{n}</span>
      <div className="feat-ui">{children}</div>
      <h3>{title}</h3>
      <p>{text}</p>
    </article>
  )
}

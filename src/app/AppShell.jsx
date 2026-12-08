import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useEffect, useState } from 'react'
import TideToggle from '../components/TideToggle'
import { useStore } from '../lib/store'
import { MODE } from '../lib/api'
import Home from './pages/Home'
import LifeFiles from './pages/LifeFiles'
import Goals from './pages/Goals'
import Vision from './pages/Vision'
import Planner from './pages/Planner'
import Bingo from './pages/Bingo'
import Habits from './pages/Habits'
import Progress from './pages/Progress'
import Fitness from './pages/Fitness'
import Partner from './pages/Partner'
import Settings from './pages/Settings'
import Reminders from './pages/Reminders'
import { showLocal } from '../lib/reminders'
import ConsentGate from './ConsentGate'
import '../styles/app.css'

const NAV = [
  ['My everyday', [['', 'Home', '⌂'], ['planner', 'Daily planner', '☰'], ['habits', 'Habit tracker', '✓'], ['fitness', 'Fitness', '◆'], ['reminders', 'Reminders', '🔔']]],
  ['My 2027', [['files', 'Life areas', '▤'], ['goals', 'My goals', '◎'], ['vision', 'Vision board', '✦'], ['bingo', 'Goal bingo', '▦']]],
  ['Together', [['partner', 'Partner', '♡']]],
  ['My progress', [['progress', 'Progress & consistency', '↗']]],
  ['Account', [['settings', 'Settings', '⚙']]],
]
const MOBILE = [['', 'Home', '⌂'], ['planner', 'Plan', '☰'], ['fitness', 'Fitness', '◆'], ['goals', 'Goals', '◎'], ['partner', 'Partner', '♡']]

export default function AppShell() {
  const { doc, user, saveState, error, setError, suggestions } = useStore()
  const [menu, setMenu] = useState(false)
  const loc = useLocation()
  useEffect(() => { setMenu(false); window.scrollTo(0, 0) }, [loc.pathname])

  // Local mode: ring due reminders while the app is open. (Supabase mode: the server sends real push.)
  const { api, reload } = useStore()
  useEffect(() => {
    if (!user || MODE !== 'local') return
    const tick = async () => {
      const due = await api.takeDueLocal(user.id)
      for (const r of due) {
        if ('Notification' in window && Notification.permission === 'granted') {
          showLocal({ id: r.id, title: r.title, body: r.body || 'Your LIFNOVA reminder ♡', url: r.link || '/app/reminders' }).catch(() => {})
        } else setError(`🔔 ${r.title}`)
      }
    }
    tick()
    const id = setInterval(tick, 20000)
    const onMsg = (e) => { if (e.data?.type === 'snooze' && e.data.id) api.snoozeReminder(e.data.id, e.data.minutes || 10).then(reload) }
    navigator.serviceWorker?.addEventListener('message', onMsg)
    return () => { clearInterval(id); navigator.serviceWorker?.removeEventListener('message', onMsg) }
  }, [user, api, reload, setError])
  if (!doc) return <div className="boot">LIFNOVA</div>
  const inbox = suggestions.filter((s) => s.to === user.id && s.status === 'pending').length

  const link = ([to, label, icon]) => (
    <NavLink key={to} to={`/app/${to}`} end={to === ''} className={({ isActive }) => `side-link ${isActive ? 'on' : ''}`}>
      <i aria-hidden="true">{icon}</i><span>{label}</span>{to === 'partner' && inbox > 0 && <em className="badge-dot">{inbox}</em>}
    </NavLink>
  )

  return (
    <div className="app">
      <a className="skip-link" href="#main">Skip to content</a>
      <aside className={`side ${menu ? 'open' : ''}`}>
        <NavLink to="/" className="side-brand">LIFNOVA<sup>®</sup><small className="hand">life, newly begun.</small></NavLink>
        <nav aria-label="Main">
          {NAV.map(([g, items]) => (
            <div key={g} className="side-group"><span className="mono">{g}</span>{items.map(link)}</div>
          ))}
        </nav>
        <div className="side-foot">
          <span className={`mono save ${saveState}`}>{saveState === 'saving' ? 'Saving…' : saveState === 'error' ? 'Not saved' : 'All changes saved'}</span>
          <div className="side-user"><div className="avatar">{doc.profile.photo ? <img src={doc.profile.photo} alt="" /> : doc.profile.name.slice(0, 1)}</div>
            <div><b>{doc.profile.name}</b><small className="mono">{user.plan === 'founder' ? 'Founders’ pass' : '2027 edition'}</small></div></div>
        </div>
      </aside>
      {menu && <div className="side-scrim" onClick={() => setMenu(false)} />}

      <div className="main">
        <header className="topbar">
          <button className="icon-btn menu-btn" onClick={() => setMenu(true)} aria-label="Open menu">≡</button>
          <span className="mono top-date">{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</span>
          <div className="row">
            {MODE === 'local' && <span className="mono local-pill" title="Data is stored in this browser. Connect Supabase to sync.">Local mode</span>}
            <TideToggle />
          </div>
        </header>
        {error && <div className="toast"><span>{error}</span><button className="btn btn-xs btn-ghost" onClick={() => setError(null)}>OK</button></div>}
        <main className="content" id="main" tabIndex={-1}>
          <Routes>
            <Route index element={<Home />} />
            <Route path="files" element={<LifeFiles />} />
            <Route path="goals" element={<Goals />} />
            <Route path="goals/:id" element={<Goals />} />
            <Route path="vision" element={<Vision />} />
            <Route path="planner" element={<Planner />} />
            <Route path="bingo" element={<Bingo />} />
            <Route path="habits" element={<Habits />} />
            <Route path="progress" element={<Progress />} />
            <Route path="fitness" element={<Fitness />} />
            <Route path="partner" element={<Partner />} />
            <Route path="settings" element={<Settings />} />
            <Route path="reminders" element={<Reminders />} />
            <Route path="*" element={<Navigate to="/app" replace />} />
          </Routes>
        </main>
      </div>

      <ConsentGate />
      <nav className="bottom-nav" aria-label="Quick">
        {MOBILE.map(([to, label, icon]) => (
          <NavLink key={to} to={`/app/${to}`} end={to === ''} className={({ isActive }) => (isActive ? 'on' : '')}>
            <i aria-hidden="true">{icon}</i><span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}

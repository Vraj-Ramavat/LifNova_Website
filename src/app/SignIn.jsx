import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import TideToggle from '../components/TideToggle'
import { useStore } from '../lib/store'
import { MODE } from '../lib/api'
import { BUSINESS } from '../lib/config'
import '../styles/app.css'

export default function SignIn() {
  const [params] = useSearchParams()
  const [mode, setMode] = useState(params.get('mode') === 'signup' ? 'signup' : 'signin')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [founder, setFounder] = useState(params.get('founder') || '')
  const [agree, setAgree] = useState(false)
  const [err, setErr] = useState('')
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)
  const { user, api, reload } = useStore()
  const nav = useNavigate()

  useEffect(() => { if (user) nav('/app', { replace: true }) }, [user, nav])

  const submit = async (e) => {
    e.preventDefault()
    setErr(''); setInfo(''); setBusy(true)
    try {
      if (mode === 'forgot') {
        await api.resetPassword(email)
        setInfo('If that email has an account, a reset link is on its way.')
      } else {
        if (pw.length < 6) throw new Error('Use at least 6 characters for your password.')
        if (mode === 'signup' && !agree) throw new Error(`Please confirm you are ${BUSINESS.minAge} or older and agree to the Terms and Privacy Policy.`)
        const u = mode === 'signup' ? await api.signUp(email, pw, name.trim() || 'Friend') : await api.signIn(email, pw)
        if (founder.trim() && u) { try { await api.redeemFounder(u.id, founder) } catch (er) { setErr(er.message) } }
        await reload()
        nav('/app')
      }
    } catch (e2) { setErr(e2.message) } finally { setBusy(false) }
  }

  return (
    <div className="auth">
      <div className="auth-side">
        <Link to="/" className="brand-lg">LIFNOVA<sup>®</sup></Link>
        <p className="hand auth-script">life, newly begun.</p>
        <p className="mono auth-meta">The 2027 Edition · Life · Fitness · Together</p>
      </div>
      <div className="auth-main">
        <div className="auth-top"><Link to="/" className="mono">← Back</Link><TideToggle /></div>
        <form className="auth-card" onSubmit={submit}>
          <h1>{mode === 'signup' ? 'Begin your 2027' : mode === 'forgot' ? 'Reset password' : 'Welcome back'}</h1>
          <p className="muted">{mode === 'signup' ? 'Create your account — your partner makes their own and links with an invite code.' : mode === 'forgot' ? 'We’ll email you a link to set a new one.' : 'Sign in to your planner.'}</p>
          {mode === 'signup' && <label className="field">Your name<input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Vraj" autoComplete="name" /></label>}
          <label className="field">Email<input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></label>
          {mode !== 'forgot' && <label className="field">Password<input className="input" type="password" required value={pw} onChange={(e) => setPw(e.target.value)} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} /></label>}
          {mode === 'signup' && <label className="field">Founders’ code (optional)<input className="input" value={founder} onChange={(e) => setFounder(e.target.value)} placeholder="Free access for the founders" /></label>}
          {mode === 'signup' && (
            <label className="consent">
              <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} required />
              <span>I am {BUSINESS.minAge} or older and I agree to the <Link to="/legal/terms" target="_blank">Terms of Service</Link> and <Link to="/legal/privacy" target="_blank">Privacy Policy</Link>.</span>
            </label>
          )}
          {err && <p className="err" role="alert">{err}</p>}
          {info && <p className="ok-msg" role="status">{info}</p>}
          <button className="btn btn-primary" disabled={busy}>{busy ? 'One moment…' : mode === 'signup' ? 'Create my account' : mode === 'forgot' ? 'Send reset link' : 'Sign in'}</button>
          <div className="auth-links">
            {mode !== 'signin' && <button type="button" onClick={() => setMode('signin')}>Already a member? Sign in</button>}
            {mode !== 'signup' && <button type="button" onClick={() => setMode('signup')}>New here? Create an account</button>}
            {mode === 'signin' && <button type="button" onClick={() => setMode('forgot')}>Forgot password?</button>}
          </div>
          <p className="mono small muted auth-legal"><Link to="/legal/privacy">Privacy</Link> · <Link to="/legal/terms">Terms</Link> · <Link to="/legal/refund">Refunds</Link> · <Link to="/legal/contact">Contact</Link></p>
          {MODE === 'local' && <p className="mono local-note">Local mode · your data stays in this browser. Connect Supabase to sync across devices and with your partner’s phone.</p>}
        </form>
      </div>
    </div>
  )
}

import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../lib/store'
import { BUSINESS, LEGAL_VERSION } from '../lib/config'

/** Asks existing users (who joined before the Terms existed, or before they changed) to accept them once. */
export default function ConsentGate() {
  const { user, api, reload, setError } = useStore()
  const [agree, setAgree] = useState(false)
  const [busy, setBusy] = useState(false)
  if (!user || user.consent?.version === LEGAL_VERSION) return null
  const accept = async () => {
    setBusy(true)
    try { await api.recordConsent(); await reload() } catch (e) { setError(e.message) } finally { setBusy(false) }
  }
  return (
    <div className="modal-bg">
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="consent-title">
        <header><h3 id="consent-title">{user.consent ? 'Our terms have changed' : 'One quick thing'}</h3></header>
        <p className="muted">We’ve published {BUSINESS.brand}’s Terms of Service and Privacy Policy. They explain what we store, what your partner can see, and how to delete your data. Please read them and confirm to keep using {BUSINESS.brand}.</p>
        <p className="row"><Link to="/legal/terms" target="_blank">Terms of Service ↗</Link><Link to="/legal/privacy" target="_blank">Privacy Policy ↗</Link></p>
        <label className="consent">
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} autoFocus />
          <span>I am {BUSINESS.minAge} or older and I agree to the Terms of Service and Privacy Policy.</span>
        </label>
        <div className="row between">
          <button className="btn btn-ghost btn-sm" onClick={() => api.signOut()}>Sign out instead</button>
          <button className="btn btn-lav btn-sm" disabled={!agree || busy} onClick={accept}>{busy ? 'Saving…' : 'Agree and continue'}</button>
        </div>
        <p className="mono small muted">Don’t agree? You can delete your account any time in Settings.</p>
      </div>
    </div>
  )
}

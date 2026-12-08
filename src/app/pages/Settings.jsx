import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../../lib/store'
import { MODE } from '../../lib/api'
import { PRIVACY_KEYS, demoDoc, newDoc } from '../../lib/defaults'
import TideToggle from '../../components/TideToggle'
import { Card, Modal, PageHead, PHOTO_SIZE, PhotoCropper } from '../ui'
import { Link } from 'react-router-dom'

export default function Settings() {
  const { user, doc, update, api, reload, setError, pair } = useStore()
  const nav = useNavigate()
  const fileRef = useRef(null)
  const [raw, setRaw] = useState(null)
  const [code, setCode] = useState('')
  const [msg, setMsg] = useState('')
  const [del, setDel] = useState(false)
  const [confirmText, setConfirmText] = useState('')
  const [deleting, setDeleting] = useState(false)
  const p = doc.profile
  const setP = (k) => (e) => update((d) => { d.profile[k] = e.target.value })

  const pick = (e) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    if (!f.type.startsWith('image/')) { setError('Please choose an image file.'); return }
    const r = new FileReader()
    r.onload = () => setRaw(r.result)
    r.readAsDataURL(f)
  }

  const redeem = async (e) => {
    e.preventDefault()
    try { await api.redeemFounder(user.id, code); await reload(); setMsg('Founders’ pass unlocked ♡'); setCode('') } catch (er) { setMsg(er.message) }
  }

  const exportData = () => {
    const blob = new Blob([JSON.stringify(doc, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'lifnova-backup.json'
    a.click()
    URL.revokeObjectURL(a.href)
  }

  return (
    <div className="page">
      <PageHead kicker="Account" title="Settings" sub={`${user.email} · ${user.plan === 'founder' ? 'Founders’ pass — free forever' : '2027 edition'}`} />
      <div className="two">
        <Card kicker="Your photo" title="Face in glass">
          <div className="photo-row">
            <div className="photo-prev">{p.photo ? <img src={p.photo} alt="Your photo" /> : <span>{p.name.slice(0, 1)}</span>}</div>
            <div>
              <p className="muted">A square {PHOTO_SIZE}×{PHOTO_SIZE} photo. It appears in a 3D glass frame on your dashboard and on your partner’s couple dashboard.</p>
              <div className="row">
                <button className="btn btn-lav btn-sm" onClick={() => fileRef.current.click()}>{p.photo ? 'Change photo' : 'Add photo'}</button>
                {p.photo && <button className="btn btn-ghost btn-sm" onClick={() => update((d) => { d.profile.photo = null })}>Remove</button>}
              </div>
              <input ref={fileRef} type="file" accept="image/*" hidden onChange={pick} />
            </div>
          </div>
        </Card>
        <Card kicker="Appearance" title="Light or dark — ride the tide">
          <div className="row"><TideToggle size="lg" /><p className="muted">Tap the tide. The whole app follows.</p></div>
        </Card>
      </div>

      <Card kicker="Profile" title="Your words for the year">
        <div className="grid2">
          <label className="field">Name<input className="input" value={p.name} onChange={setP('name')} /></label>
          <label className="field">Word of the year<input className="input" value={p.word} onChange={setP('word')} maxLength={20} /></label>
        </div>
        <label className="field">Affirmation<input className="input" value={p.affirmation} onChange={setP('affirmation')} /></label>
        <label className="field">Quote<input className="input" value={p.quote} onChange={setP('quote')} /></label>
      </Card>

      <Card kicker={pair ? 'What your partner can see' : 'Ready for partner mode'} title="Privacy">
        <div className="toggles">
          {PRIVACY_KEYS.map(({ key, label }) => (
            <label key={key} className="switch-row">
              <span>{label}</span>
              <input type="checkbox" checked={!!doc.privacy[key]} onChange={(e) => update((d) => { d.privacy[key] = e.target.checked })} />
              <i className="switch" />
            </label>
          ))}
        </div>
        <p className="mono small muted">{MODE === 'supabase' ? 'Enforced on the server — hidden items are never sent to your partner.' : 'In local mode, both accounts share this browser.'}</p>
      </Card>

      <div className="two">
        <Card kicker="Founders’ pass" title="Free access for the two of us">
          {user.plan === 'founder' ? <p className="muted">You have the founders’ pass. ♡</p> : (
            <form className="row" onSubmit={redeem}>
              <input className="input grow" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Founders’ code" style={{ textTransform: 'uppercase' }} />
              <button className="btn btn-lav btn-sm">Unlock</button>
            </form>
          )}
          {msg && <p className="mono small">{msg}</p>}
        </Card>
        <Card kicker="Your data" title="Backup & demo">
          <div className="row">
            <button className="btn btn-ghost btn-sm" onClick={exportData}>Export backup (.json)</button>
            <button className="btn btn-ghost btn-sm" onClick={() => confirm('Replace your planner with a full sample year? (Good for showing the app off.)') && update((d) => { const x = demoDoc(d.profile.name); x.profile = d.profile; x.privacy = d.privacy; Object.assign(d, x) })}>Load sample data</button>
            <button className="btn btn-danger btn-sm" onClick={() => confirm('Erase everything in your planner? This cannot be undone.') && update((d) => { const x = newDoc(d.profile.name); x.profile = d.profile; Object.assign(d, x) })}>Start fresh</button>
          </div>
        </Card>
      </div>

      <Card kicker="Legal & your data" title="Your agreements">
        <p className="muted">{user.consent ? <>You agreed to the Terms and Privacy Policy on {new Date(user.consent.at).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}.</> : 'You haven’t accepted the Terms yet.'}</p>
        <p className="row"><Link to="/legal/privacy">Privacy Policy</Link><Link to="/legal/terms">Terms</Link><Link to="/legal/refund">Refunds</Link><Link to="/legal/cookies">Cookies</Link><Link to="/legal/contact">Contact & grievances</Link></p>
      </Card>

      <Card kicker="Danger zone" title="Delete my account" className="danger-zone">
        <p className="muted">Permanently deletes your account and everything in it: goals, tasks, habits, workouts, body stats, photos, reminders and your partner link. Your partner keeps their own planner; your joint goals are removed. This can’t be undone — export a backup first if you want one.</p>
        <div className="row"><button className="btn btn-danger btn-sm" onClick={() => { setConfirmText(''); setDel(true) }}>Delete my account…</button></div>
      </Card>

      <div className="row"><button className="btn btn-primary btn-sm" onClick={async () => { await api.signOut(); nav('/') }}>Sign out</button></div>

      <Modal open={del} onClose={() => !deleting && setDel(false)} title="Delete your account permanently?">
        <form className="form" onSubmit={async (e) => {
          e.preventDefault()
          if (confirmText.trim().toUpperCase() !== 'DELETE') return
          setDeleting(true)
          try { await api.deleteAccount(user.id); nav('/', { replace: true }) } catch (er) { setError(er.message); setDeleting(false) }
        }}>
          <p>This deletes <b>{user.email}</b> and all of its data right away. It can’t be undone.</p>
          <label className="field">Type DELETE to confirm<input className="input" value={confirmText} onChange={(e) => setConfirmText(e.target.value)} autoFocus autoComplete="off" /></label>
          <div className="row end">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setDel(false)} disabled={deleting}>Keep my account</button>
            <button className="btn btn-danger btn-sm" disabled={confirmText.trim().toUpperCase() !== 'DELETE' || deleting}>{deleting ? 'Deleting…' : 'Delete forever'}</button>
          </div>
        </form>
      </Modal>

      <Modal open={!!raw} onClose={() => setRaw(null)} title="Position your photo">
        {raw && <PhotoCropper src={raw} onCancel={() => setRaw(null)} onDone={(url) => { update((d) => { d.profile.photo = url }); setRaw(null) }} />}
      </Modal>
    </div>
  )
}

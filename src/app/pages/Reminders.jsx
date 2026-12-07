import DatePicker from '../DatePicker'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useStore } from '../../lib/store'
import { MODE } from '../../lib/api'
import { dayKey } from '../../lib/util'
import {
  DAY_LABELS, KINDS, browserTz, currentSubscription, describeRepeat, disablePush, downloadIcs, enablePush,
  fmtNext, googleCalendarUrl, isIOS, isStandalone, nextOccurrence, pushSupported, showLocal,
} from '../../lib/reminders'
import { Card, Empty, Modal, PageHead } from '../ui'

const blank = () => {
  const t = new Date(Date.now() + 60 * 60000)
  return { title: '', body: '', kind: 'custom', link: '/app/reminders', time_of_day: `${String(t.getHours()).padStart(2, '0')}:00`, repeat: 'once', days: [1, 2, 3, 4, 5], on_date: dayKey(), enabled: true, tz: browserTz() }
}

function ReminderForm({ initial, onSave, onCancel, busy }) {
  const [f, setF] = useState(initial)
  const set = (k, v) => setF({ ...f, [k]: v })
  const toggleDay = (d) => set('days', f.days.includes(d) ? f.days.filter((x) => x !== d) : [...f.days, d].sort())
  const valid = f.title.trim() && f.time_of_day && (f.repeat !== 'once' || f.on_date) && (f.repeat !== 'days' || f.days.length)
  return (
    <form className="form" onSubmit={(e) => { e.preventDefault(); if (valid) onSave({ ...f, title: f.title.trim() }) }}>
      <label className="field">Remind me to…<input className="input" autoFocus maxLength={80} value={f.title} onChange={(e) => set('title', e.target.value)} placeholder="Evening workout 💪" /></label>
      <label className="field">Note (optional)<input className="input" maxLength={140} value={f.body} onChange={(e) => set('body', e.target.value)} placeholder="Leg day — don’t skip it" /></label>
      <div className="field"><span>Type</span>
        <div className="chips">{KINDS.map((k) => (
          <button type="button" key={k.id} className={`chip ${f.kind === k.id ? 'on' : ''}`}
            onClick={() => setF({ ...f, kind: k.id, link: f.link && f.link !== KINDS.find((x) => x.id === f.kind)?.link ? f.link : k.link })}>{k.icon} {k.label}</button>
        ))}</div>
      </div>
      <div className="field"><span>Repeat</span>
        <div className="seg">{[['once', 'Once'], ['daily', 'Every day'], ['days', 'Pick days']].map(([v, l]) => (
          <button type="button" key={v} className={f.repeat === v ? 'on' : ''} onClick={() => set('repeat', v)}>{l}</button>
        ))}</div>
      </div>
      <div className="grid2">
        <label className="field">Time<input className="input" type="time" required value={f.time_of_day} onChange={(e) => set('time_of_day', e.target.value)} /></label>
        {f.repeat === 'once' && <div className="field"><span>Date</span><DatePicker label="Date" value={f.on_date || ''} min={dayKey()} onChange={(v) => set('on_date', v)} /></div>}
      </div>
      {f.repeat === 'days' && (
        <div className="day-pick">{DAY_LABELS.map((d, i) => (
          <button type="button" key={d} className={f.days.includes(i + 1) ? 'on' : ''} onClick={() => toggleDay(i + 1)} aria-pressed={f.days.includes(i + 1)}>{d}</button>
        ))}</div>
      )}
      <p className="mono small muted">Rings at {f.time_of_day || '—'} your time ({f.tz}).</p>
      <div className="row end">
        <button type="button" className="btn btn-ghost btn-sm" onClick={onCancel}>Cancel</button>
        <button className="btn btn-lav btn-sm" disabled={!valid || busy}>{busy ? 'Saving…' : 'Save reminder'}</button>
      </div>
    </form>
  )
}

function DeviceCard() {
  const { api, setError } = useStore()
  const [state, setState] = useState('checking')
  const [busy, setBusy] = useState(false)

  const check = async () => {
    if (!pushSupported()) return setState(isIOS() && !isStandalone() ? 'ios-install' : 'unsupported')
    if (Notification.permission === 'denied') return setState('denied')
    if (MODE === 'local') return setState(Notification.permission === 'granted' ? 'on' : 'off')
    const sub = await currentSubscription()
    setState(sub && Notification.permission === 'granted' ? 'on' : 'off')
  }
  useEffect(() => { check() }, [])

  const enable = async () => {
    setBusy(true)
    try { const sub = await enablePush(MODE === 'local'); if (sub) await api.savePushSub(sub); await check() } catch (e) { setError(e.message); await check() } finally { setBusy(false) }
  }
  const disable = async () => {
    setBusy(true)
    try { const ep = await disablePush(); await api.removePushSub(ep) } catch (e) { setError(e.message) } finally { setBusy(false); check() }
  }
  const test = () => showLocal({ id: 'test', title: 'LIFNOVA reminder test 🔔', body: 'This is how your reminders will look.', url: '/app/reminders' })

  return (
    <Card kicker="This device" title="Notifications" className={`device ${state}`}>
      {state === 'checking' && <p className="muted">Checking…</p>}
      {state === 'on' && (<>
        <p className="device-status ok">● Reminders will ring on this device{MODE === 'local' ? ' while LIFNOVA is open' : ', even when LIFNOVA is closed'}.</p>
        <div className="row"><button className="btn btn-lav btn-sm" onClick={test}>Send a test notification</button><button className="btn btn-ghost btn-sm" onClick={disable} disabled={busy}>Turn off on this device</button></div>
      </>)}
      {state === 'off' && (<>
        <p className="muted">Turn on notifications so reminders ring on this phone or computer. Do this once on every device you use.</p>
        <button className="btn btn-lav btn-sm" onClick={enable} disabled={busy}>{busy ? 'Turning on…' : '🔔 Turn on notifications'}</button>
      </>)}
      {state === 'ios-install' && (
        <div className="ios-steps">
          <p><b>On iPhone, install LIFNOVA first</b> — Apple only allows reminders from apps on your Home Screen.</p>
          <ol><li>Tap the <b>Share</b> button in Safari</li><li>Choose <b>Add to Home Screen</b></li><li>Open LIFNOVA from your Home Screen and come back here</li></ol>
        </div>
      )}
      {state === 'denied' && <p className="muted">Notifications are blocked for this site. Open your browser’s site settings, allow notifications for LIFNOVA, then reload.</p>}
      {state === 'unsupported' && <p className="muted">This browser can’t show notifications. Use Chrome on Android or a computer — or add reminders to your calendar below.</p>}
      <p className="mono small muted">{MODE === 'local'
        ? 'Local mode: reminders only ring while LIFNOVA is open in a tab. Calendar alarms always ring.'
        : 'Silent mode / Do Not Disturb can mute notifications. For a ringing alarm, add the reminder to your calendar.'}</p>
    </Card>
  )
}

export default function Reminders() {
  const { user, reminders, api, setError, reload } = useStore()
  const [params, setParams] = useSearchParams()
  const [edit, setEdit] = useState(null)
  const [busy, setBusy] = useState(false)

  // quick-add from other pages: /app/reminders?new=1&title=…&kind=…&repeat=…&date=…&time=…&link=…
  useEffect(() => {
    if (!params.get('new')) return
    const b = blank()
    setEdit({
      ...b,
      title: params.get('title') || '',
      kind: params.get('kind') || 'custom',
      link: params.get('link') || KINDS.find((k) => k.id === params.get('kind'))?.link || b.link,
      repeat: params.get('repeat') || b.repeat,
      on_date: params.get('date') || b.on_date,
      time_of_day: params.get('time') || b.time_of_day,
      days: params.get('days') ? params.get('days').split(',').map(Number) : b.days,
    })
    setParams({}, { replace: true })
  }, [params, setParams])

  const save = async (r) => {
    setBusy(true)
    try { await api.saveReminder(user.id, r); await reload(); setEdit(null) } catch (e) { setError(e.message) } finally { setBusy(false) }
  }
  const toggle = async (r) => { try { await api.saveReminder(user.id, { ...r, enabled: !r.enabled }); await reload() } catch (e) { setError(e.message) } }
  const remove = async (r) => { if (!confirm(`Delete “${r.title}”?`)) return; try { await api.deleteReminder(r.id); await reload() } catch (e) { setError(e.message) } }

  const sorted = [...reminders].map((r) => ({ r, next: nextOccurrence(r) })).sort((a, b) => (a.next ? a.next.getTime() : 9e15) - (b.next ? b.next.getTime() : 9e15))
  const kind = (id) => KINDS.find((k) => k.id === id) || KINDS[0]

  return (
    <div className="page">
      <PageHead kicker={`Reminders · ${reminders.filter((r) => r.enabled && nextOccurrence(r)).length} active`} title="Never miss what matters">
        <button className="btn btn-lav btn-sm" onClick={() => setEdit(blank())}>+ New reminder</button>
      </PageHead>

      <div className="two">
        <DeviceCard />
        <Card kicker="Real alarm" title="Add to your phone’s calendar">
          <p className="muted">Each reminder has a <b>Google Calendar</b> and an <b>Apple / Outlook</b> button. Your calendar then rings it like an alarm — even if LIFNOVA is closed.</p>
          <p className="mono small muted">Repeats come with it: “every day” or “Mon, Wed” stays the same in your calendar.</p>
        </Card>
      </div>

      {sorted.length === 0 ? (
        <Empty icon="🔔" title="No reminders yet" text="Workouts, water, a habit, a call — set it once and LIFNOVA reminds you.">
          <div className="row center">
            <button className="btn btn-lav btn-sm" onClick={() => setEdit(blank())}>Create a reminder</button>
            <button className="btn btn-ghost btn-sm" onClick={() => setEdit({ ...blank(), title: 'Drink a glass of water 💧', kind: 'water', link: '/app/fitness', repeat: 'daily', time_of_day: '11:00' })}>Try: water at 11 AM</button>
          </div>
        </Empty>
      ) : (
        <Card kicker="Upcoming" title="Your reminders">
          <ul className="rem-list">
            {sorted.map(({ r, next }) => (
              <li key={r.id} className={r.enabled && next ? '' : 'off'}>
                <span className="rem-i">{kind(r.kind).icon}</span>
                <div className="rem-main">
                  <b>{r.title}</b>
                  <small className="muted">{describeRepeat(r)}{r.body ? ` · ${r.body}` : ''}</small>
                  <small className="mono rem-next">{r.enabled ? (next ? `Next · ${fmtNext(next)}` : 'Finished') : 'Paused'}</small>
                </div>
                <div className="rem-actions">
                  <a className="btn btn-ghost btn-xs" href={googleCalendarUrl(r)} target="_blank" rel="noreferrer" title="Add to Google Calendar">Google Cal</a>
                  <button className="btn btn-ghost btn-xs" onClick={() => downloadIcs(r)} title="Download for Apple Calendar / Outlook">Apple / Outlook</button>
                  <button className="btn btn-ghost btn-xs" onClick={() => setEdit({ ...r, body: r.body || '', days: r.days?.length ? r.days : [1, 2, 3, 4, 5], on_date: r.on_date || dayKey(), tz: r.tz || browserTz() })}>Edit</button>
                  <label className="switch-row mini" title={r.enabled ? 'Pause' : 'Resume'}>
                    <input type="checkbox" checked={r.enabled} onChange={() => toggle(r)} aria-label={`${r.enabled ? 'Pause' : 'Resume'} ${r.title}`} /><i className="switch" />
                  </label>
                  <button className="x" onClick={() => remove(r)} aria-label={`Delete ${r.title}`}>×</button>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}
      <p className="hand footnote">set it once, then let it go</p>

      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'Edit reminder' : 'New reminder'}>
        {edit && <ReminderForm initial={edit} busy={busy} onCancel={() => setEdit(null)} onSave={save} />}
      </Modal>
    </div>
  )
}

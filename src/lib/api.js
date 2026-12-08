/**
 * Data layer. Two interchangeable back ends with the same async API:
 *  - LOCAL: everything lives in this browser's localStorage. Works with no setup.
 *           Partner mode works between accounts created in the same browser.
 *  - SUPABASE: real accounts, cross-device sync and server-enforced partner privacy.
 *           Enabled when VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are set (see supabase/schema.sql).
 */
import { createClient } from '@supabase/supabase-js'
import { uid } from './util'
import { newDoc, newShared, buildPartnerView } from './defaults'
import { nextOccurrence } from './reminders'
import { LEGAL_VERSION } from './config'

const URL_ = import.meta.env.VITE_SUPABASE_URL || import.meta.env.NEXT_PUBLIC_SUPABASE_URL
const KEY_ = import.meta.env.VITE_SUPABASE_ANON_KEY || import.meta.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
export const MODE = URL_ && KEY_ ? 'supabase' : 'local'

const emptyView = (name) => ({
  profile: { name: name || 'Your partner', word: '', photo: null }, privacy: {}, activity: {},
  goals: [], workouts: [], habits: [], daily: {}, body: [], pending: true,
})

/* ------------------------------------------------------------------ LOCAL */
const LS = 'lifnova_db_v1'
const read = () => {
  try { return JSON.parse(localStorage.getItem(LS)) || null } catch { return null }
}
const empty = () => ({ users: {}, session: null, docs: {}, views: {}, pairs: [], invites: {}, shared: {}, suggestions: [], reminders: [] })
let db = read() || empty()
const write = () => {
  try { localStorage.setItem(LS, JSON.stringify(db)) } catch (e) {
    console.warn('Storage full — try smaller photos', e)
    throw new Error('Your browser storage is full. Try removing some photos.')
  }
}
const listeners = new Set()
const emit = () => listeners.forEach((f) => f())
window.addEventListener('storage', (e) => { if (e.key === LS) { db = read() || empty(); emit() } })

async function hash(s) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('lifnova:' + s))
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('')
}
const founderCodes = () =>
  (import.meta.env.VITE_FOUNDER_CODES || 'LIFNOVA-FOUNDERS').split(',').map((s) => s.trim().toUpperCase()).filter(Boolean)

const local = {
  mode: 'local',
  subscribe(f) { listeners.add(f); return () => listeners.delete(f) },
  async getUser() {
    const id = db.session
    if (!id || !db.users[id]) return null
    const u = db.users[id]
    return { id, email: u.email, name: u.name, plan: u.plan, consent: u.consent || null }
  },
  async signUp(email, password, name) {
    email = email.trim().toLowerCase()
    if (Object.values(db.users).some((u) => u.email === email)) throw new Error('An account with this email already exists on this device.')
    const id = uid()
    db.users[id] = { email, name, pw: await hash(password), plan: 'member', created: Date.now(),
      consent: { version: LEGAL_VERSION, at: new Date().toISOString(), adult: true } }
    db.docs[id] = newDoc(name)
    db.views[id] = buildPartnerView(db.docs[id])
    db.session = id
    write(); emit()
    return this.getUser()
  },
  async signIn(email, password) {
    email = email.trim().toLowerCase()
    const entry = Object.entries(db.users).find(([, u]) => u.email === email)
    if (!entry || entry[1].pw !== (await hash(password))) throw new Error('Email or password is incorrect.')
    db.session = entry[0]
    write(); emit()
    return this.getUser()
  },
  async signOut() { db.session = null; write(); emit() },
  async recordConsent() {
    const u = db.users[db.session]
    if (u) u.consent = { version: LEGAL_VERSION, at: new Date().toISOString(), adult: true }
    write(); emit()
  },
  async deleteAccount(id) {
    delete db.users[id]; delete db.docs[id]; delete db.views[id]
    const gone = db.pairs.filter((p) => p.a === id || p.b === id).map((p) => p.id)
    db.pairs = db.pairs.filter((p) => !gone.includes(p.id))
    gone.forEach((pid) => delete db.shared[pid])
    db.suggestions = db.suggestions.filter((x) => x.from !== id && x.to !== id)
    db.reminders = (db.reminders || []).filter((r) => r.user_id !== id)
    for (const [c, v] of Object.entries(db.invites)) if (v === id) delete db.invites[c]
    db.session = null
    write(); emit()
  },
  async resetPassword() {
    throw new Error('In local mode passwords are stored on this device only. Create a new account, or connect Supabase for email resets.')
  },
  async loadDoc(id) { return structuredClone(db.docs[id] || newDoc()) },
  async saveDoc(id, doc) {
    db.docs[id] = doc
    db.views[id] = buildPartnerView(doc)
    db.users[id] && (db.users[id].name = doc.profile.name)
    write(); emit()
  },
  async getPair(id) {
    const p = db.pairs.find((p) => p.a === id || p.b === id)
    if (!p) return null
    const partnerId = p.a === id ? p.b : p.a
    return { id: p.id, partnerId, since: p.since }
  },
  async createInvite(id) {
    for (const [c, v] of Object.entries(db.invites)) if (v === id) delete db.invites[c]
    const code = 'NOVA-' + Math.random().toString(36).slice(2, 6).toUpperCase() + Math.floor(10 + Math.random() * 89)
    db.invites[code] = id
    write()
    return code
  },
  async acceptInvite(id, code) {
    code = code.trim().toUpperCase()
    const from = db.invites[code]
    if (!from) throw new Error('That invite code was not found. Codes only work on the device they were created on in local mode.')
    if (from === id) throw new Error("That's your own invite code — send it to your partner.")
    if (db.pairs.some((p) => [p.a, p.b].includes(id) || [p.a, p.b].includes(from))) throw new Error('One of you is already linked to a partner.')
    const pid = uid()
    db.pairs.push({ id: pid, a: from, b: id, since: Date.now() })
    db.shared[pid] = newShared()
    delete db.invites[code]
    write(); emit()
  },
  async unlink(pairId) {
    db.pairs = db.pairs.filter((p) => p.id !== pairId)
    delete db.shared[pairId]
    db.suggestions = db.suggestions.filter((s) => s.pairId !== pairId)
    write(); emit()
  },
  async loadPartnerView(partnerId) { return structuredClone(db.views[partnerId] || emptyView(db.users[partnerId]?.name)) },
  async loadShared(pairId) { return structuredClone(db.shared[pairId] || newShared()) },
  async saveShared(pairId, data) { db.shared[pairId] = data; write(); emit() },
  async listSuggestions(id) { return db.suggestions.filter((s) => s.to === id || s.from === id) },
  async addSuggestion(s) { db.suggestions.push({ ...s, id: uid(), status: 'pending', at: Date.now() }); write(); emit() },
  async setSuggestionStatus(sid, status) {
    const s = db.suggestions.find((x) => x.id === sid)
    if (s) s.status = status
    write(); emit()
  },
  async listReminders(id) { return structuredClone((db.reminders || []).filter((r) => r.user_id === id)) },
  async saveReminder(id, r) {
    db.reminders = db.reminders || []
    const row = { ...r, user_id: id, id: r.id || uid(), action_token: r.action_token || uid() }
    const n = nextOccurrence(row)
    row.next_at = n ? n.toISOString() : null
    const i = db.reminders.findIndex((x) => x.id === row.id)
    if (i >= 0) db.reminders[i] = row; else db.reminders.push(row)
    write(); emit()
    return row
  },
  async deleteReminder(rid) { db.reminders = (db.reminders || []).filter((r) => r.id !== rid); write(); emit() },
  /** local mode: fire due reminders while the app is open; returns the ones that fired */
  async takeDueLocal(id) {
    const now = new Date()
    const due = (db.reminders || []).filter((r) => r.user_id === id && r.enabled && r.next_at && new Date(r.next_at) <= now)
    for (const r of due) {
      r.last_sent_at = now.toISOString()
      const n = nextOccurrence(r, now)
      r.next_at = n ? n.toISOString() : null
    }
    if (due.length) { write(); emit() }
    return structuredClone(due)
  },
  async snoozeReminder(rid, minutes = 10) {
    const r = (db.reminders || []).find((x) => x.id === rid)
    if (r) { r.next_at = new Date(Date.now() + minutes * 60000).toISOString(); write(); emit() }
  },
  async savePushSub() { /* local mode shows notifications from the open app instead */ },
  async removePushSub() {},
  async redeemFounder(id, code) {
    if (!founderCodes().includes(code.trim().toUpperCase())) throw new Error('That founders’ code is not valid.')
    db.users[id].plan = 'founder'
    write(); emit()
  },
}

/* --------------------------------------------------------------- SUPABASE */
function makeSupabase() {
  const sb = createClient(URL_, KEY_)
  const subs = new Set()
  sb.auth.onAuthStateChange(() => subs.forEach((f) => f()))
  const must = ({ data, error }) => { if (error) throw new Error(error.message); return data }

  // realtime: re-emit when partner data changes
  sb.channel('lifnova').on('postgres_changes', { event: '*', schema: 'public' }, () => subs.forEach((f) => f())).subscribe()

  return {
    mode: 'supabase',
    subscribe(f) { subs.add(f); return () => subs.delete(f) },
    async getUser() {
      const { data } = await sb.auth.getUser()
      if (!data?.user) return null
      const prof = must(await sb.from('profiles').select('name, plan').eq('id', data.user.id).maybeSingle()) || {}
      const m = data.user.user_metadata || {}
      return { id: data.user.id, email: data.user.email, name: prof.name || m.name, plan: prof.plan || 'member',
        consent: m.consent_version ? { version: m.consent_version, at: m.consent_at, adult: !!m.adult_confirmed } : null }
    },
    async signUp(email, password, name) {
      const res = must(await sb.auth.signUp({ email, password, options: {
        data: { name, consent_version: LEGAL_VERSION, consent_at: new Date().toISOString(), adult_confirmed: true },
        emailRedirectTo: window.location.origin + '/signin',
      } }))
      if (!res.session) throw new Error('Check your inbox to confirm your email, then sign in.')
      return this.getUser()
    },
    async signIn(email, password) { must(await sb.auth.signInWithPassword({ email, password })); return this.getUser() },
    async signOut() { await sb.auth.signOut() },
    async recordConsent() {
      must(await sb.auth.updateUser({ data: { consent_version: LEGAL_VERSION, consent_at: new Date().toISOString(), adult_confirmed: true } }))
      subs.forEach((f) => f())
    },
    async deleteAccount() {
      try { const reg = await navigator.serviceWorker?.getRegistration(); const sub = await reg?.pushManager.getSubscription(); await sub?.unsubscribe() } catch { /* ignore */ }
      must(await sb.rpc('delete_my_account'))
      try { await sb.auth.signOut() } catch { /* session already gone */ }
    },
    async resetPassword(email) {
      must(await sb.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin + '/signin' }))
    },
    async loadDoc(id) {
      const row = must(await sb.from('user_docs').select('doc').eq('user_id', id).maybeSingle())
      if (row?.doc) {
        // make sure the partner-visible summary exists (older accounts may not have one yet)
        const v = must(await sb.from('partner_views').select('user_id').eq('user_id', id).maybeSingle())
        if (!v) await this.saveDoc(id, row.doc)
        return row.doc
      }
      const prof = must(await sb.from('profiles').select('name').eq('id', id).maybeSingle())
      const doc = newDoc(prof?.name || 'Friend')
      await this.saveDoc(id, doc) // first visit: save right away so a partner can see this account
      return doc
    },
    async saveDoc(id, doc) {
      must(await sb.from('user_docs').upsert({ user_id: id, doc, updated_at: new Date().toISOString() }))
      must(await sb.from('partner_views').upsert({ user_id: id, view: buildPartnerView(doc), updated_at: new Date().toISOString() }))
      must(await sb.from('profiles').update({ name: doc.profile.name }).eq('id', id))
    },
    async getPair(id) {
      const p = must(await sb.from('pairs').select('*').or(`user_a.eq.${id},user_b.eq.${id}`).maybeSingle())
      if (!p) return null
      return { id: p.id, partnerId: p.user_a === id ? p.user_b : p.user_a, since: p.created_at }
    },
    async createInvite() { return must(await sb.rpc('create_invite')) },
    async acceptInvite(_id, code) { must(await sb.rpc('accept_invite', { invite_code: code.trim().toUpperCase() })) },
    async unlink() { must(await sb.rpc('unlink_pair')) },
    async loadPartnerView(pid) {
      const r = must(await sb.from('partner_views').select('view').eq('user_id', pid).maybeSingle())
      if (r?.view) return r.view
      // partner hasn't opened LIFNOVA since linking — show their name with an empty summary
      const prof = must(await sb.from('profiles').select('name').eq('id', pid).maybeSingle())
      return emptyView(prof?.name)
    },
    async loadShared(pairId) {
      const r = must(await sb.from('shared_docs').select('doc').eq('pair_id', pairId).maybeSingle())
      return r?.doc || newShared()
    },
    async saveShared(pairId, doc) { must(await sb.from('shared_docs').upsert({ pair_id: pairId, doc, updated_at: new Date().toISOString() })) },
    async listSuggestions(id) {
      const rows = must(await sb.from('suggestions').select('*').or(`from_user.eq.${id},to_user.eq.${id}`).order('created_at'))
      return rows.map((r) => ({ id: r.id, pairId: r.pair_id, from: r.from_user, to: r.to_user, status: r.status, at: r.created_at, ...r.payload }))
    },
    async addSuggestion({ pairId, from, to, ...payload }) {
      must(await sb.from('suggestions').insert({ pair_id: pairId, from_user: from, to_user: to, payload }))
    },
    async setSuggestionStatus(sid, status) { must(await sb.from('suggestions').update({ status }).eq('id', sid)) },
    async listReminders(id) {
      const rows = must(await sb.from('reminders').select('*').eq('user_id', id).order('created_at'))
      return rows.map((r) => ({ ...r, time_of_day: r.time_of_day.slice(0, 5) }))
    },
    async saveReminder(id, r) {
      const row = { title: r.title, body: r.body || null, kind: r.kind, link: r.link, time_of_day: r.time_of_day, tz: r.tz,
        repeat: r.repeat, days: r.days || [], on_date: r.repeat === 'once' ? r.on_date : null, enabled: r.enabled, user_id: id }
      const res = r.id
        ? must(await sb.from('reminders').update(row).eq('id', r.id).select().single())
        : must(await sb.from('reminders').insert(row).select().single())
      subs.forEach((f) => f())
      return res
    },
    async deleteReminder(rid) { must(await sb.from('reminders').delete().eq('id', rid)); subs.forEach((f) => f()) },
    async takeDueLocal() { return [] },
    async snoozeReminder(_rid, minutes = 10, token) { must(await sb.rpc('reminder_action', { p_token: token, p_action: 'snooze', p_minutes: minutes })) },
    async savePushSub(sub) { must(await sb.rpc('save_push_subscription', { p_endpoint: sub.endpoint, p_p256dh: sub.keys.p256dh, p_auth: sub.keys.auth })) },
    async removePushSub(endpoint) { if (endpoint) must(await sb.from('push_subscriptions').delete().eq('endpoint', endpoint)) },
    async redeemFounder(_id, code) { must(await sb.rpc('redeem_founder_code', { code: code.trim().toUpperCase() })) },
  }
}

export const api = MODE === 'supabase' ? makeSupabase() : local

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { api } from './api'
import { dayKey } from './util'

const Ctx = createContext(null)
export const useStore = () => useContext(Ctx)

export function StoreProvider({ children }) {
  const [user, setUser] = useState(undefined) // undefined = loading
  const [doc, setDoc] = useState(null)
  const [pair, setPair] = useState(null)
  const [partner, setPartner] = useState(null)
  const [shared, setShared] = useState(null)
  const [suggestions, setSuggestions] = useState([])
  const [reminders, setReminders] = useState([])
  const [saveState, setSaveState] = useState('saved')
  const [error, setError] = useState(null)
  const timer = useRef(null)
  const docRef = useRef(null)
  const dirty = useRef(false)

  const loadAll = useCallback(async () => {
    try {
      const u = await api.getUser()
      setUser(u)
      if (!u) { setDoc(null); setPair(null); setPartner(null); setShared(null); return }
      if (!dirty.current) {
        const d = await api.loadDoc(u.id)
        docRef.current = d
        setDoc(d)
      }
      const p = await api.getPair(u.id)
      setPair(p)
      if (p) {
        setPartner(await api.loadPartnerView(p.partnerId))
        setShared(await api.loadShared(p.id))
      } else { setPartner(null); setShared(null) }
      setSuggestions(await api.listSuggestions(u.id))
      try { setReminders(await api.listReminders(u.id)) } catch { setReminders([]) }
    } catch (e) { setError(e.message) }
  }, [])

  useEffect(() => {
    loadAll()
    return api.subscribe(() => loadAll())
  }, [loadAll])

  const flush = useCallback(async () => {
    if (!user || !docRef.current) return
    try {
      setSaveState('saving')
      await api.saveDoc(user.id, docRef.current)
      dirty.current = false
      setSaveState('saved')
    } catch (e) { setSaveState('error'); setError(e.message) }
  }, [user])

  /** update(draft => { ...mutate... }) — immutable via structuredClone, autosaves */
  const update = useCallback((fn) => {
    const next = structuredClone(docRef.current)
    fn(next)
    docRef.current = next
    setDoc(next)
    dirty.current = true
    setSaveState('saving')
    clearTimeout(timer.current)
    timer.current = setTimeout(flush, 500)
  }, [flush])

  /** mark today as an active day */
  const bump = useCallback((d, n = 1) => {
    const k = dayKey()
    d.activity[k] = Math.max(0, (d.activity[k] || 0) + n)
    if (!d.activity[k]) delete d.activity[k]
  }, [])

  const updateShared = useCallback(async (fn) => {
    if (!pair) return
    const next = structuredClone(shared)
    fn(next)
    setShared(next)
    try { await api.saveShared(pair.id, next) } catch (e) { setError(e.message) }
  }, [pair, shared])

  const value = useMemo(() => ({
    user, doc, update, bump, saveState, error, setError,
    pair, partner, shared, updateShared, suggestions, reminders, reload: loadAll, api,
  }), [user, doc, update, bump, saveState, error, pair, partner, shared, updateShared, suggestions, reminders, loadAll])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

/* LIFNOVA service worker — notifications only (no page caching, so new deploys always load). */
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))

const show = (d) =>
  self.registration.showNotification(d.title || 'LIFNOVA', {
    body: d.body || 'Your LIFNOVA reminder ♡',
    icon: '/icons/icon-192.png',
    badge: '/icons/badge-96.png',
    tag: 'lifnova-' + (d.id || Date.now()),
    renotify: true,
    requireInteraction: true,
    vibrate: [300, 120, 300, 120, 600],
    data: d,
    actions: [
      { action: 'snooze', title: 'Snooze 10 min' },
      { action: 'open', title: 'Open' },
    ],
  })

self.addEventListener('push', (e) => {
  let d = {}
  try { d = e.data ? e.data.json() : {} } catch { d = { body: e.data && e.data.text() } }
  e.waitUntil(show(d))
})

// pages can ask the worker to show a notification (local mode & "test" button)
self.addEventListener('message', (e) => {
  if (e.data && e.data.type === 'show') e.waitUntil(show(e.data.payload))
})

self.addEventListener('notificationclick', (e) => {
  const d = e.notification.data || {}
  e.notification.close()
  if (e.action === 'snooze') {
    if (d.token && d.api && d.key) {
      // server reminder: snooze it in Supabase without opening the app
      e.waitUntil(fetch(d.api + '/rest/v1/rpc/reminder_action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: d.key, Authorization: 'Bearer ' + d.key },
        body: JSON.stringify({ p_token: d.token, p_action: 'snooze', p_minutes: 10 }),
      }).catch(() => {}))
    } else {
      // local reminder: tell any open LIFNOVA tab to snooze it
      e.waitUntil(self.clients.matchAll({ includeUncontrolled: true, type: 'window' }).then((cs) =>
        cs.forEach((c) => c.postMessage({ type: 'snooze', id: d.id, minutes: 10 }))))
    }
    return
  }
  const url = d.url || '/app/reminders'
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => {
    const open = cs.find((c) => new URL(c.url).origin === self.location.origin)
    if (open) { open.focus(); return open.navigate(url).catch(() => {}) }
    return self.clients.openWindow(url)
  }))
})

// LIFNOVA — send-reminders
// Called every minute by pg_cron. Picks up reminders that are due and sends them as
// Web Push notifications to every phone/browser the user enabled.
//
// Secrets (Supabase → Edge Functions → Secrets):
//   VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (mailto:you@example.com), CRON_SECRET
// SUPABASE_URL, SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY are provided automatically.
// Deploy with "Verify JWT" OFF — the CRON_SECRET header protects it instead.

import webpush from 'npm:web-push@3.6.7'
import { createClient } from 'npm:@supabase/supabase-js@2'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const sb = createClient(SUPABASE_URL, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false },
})
webpush.setVapidDetails(
  Deno.env.get('VAPID_SUBJECT') || 'mailto:hello@lifnova.app',
  Deno.env.get('VAPID_PUBLIC_KEY')!,
  Deno.env.get('VAPID_PRIVATE_KEY')!,
)

Deno.serve(async (req) => {
  if (req.headers.get('x-cron-secret') !== Deno.env.get('CRON_SECRET')) {
    return new Response('unauthorized', { status: 401 })
  }

  const { data: due, error } = await sb.rpc('claim_due_reminders')
  if (error) return Response.json({ error: error.message }, { status: 500 })
  if (!due?.length) return Response.json({ sent: 0 })

  const users = [...new Set(due.map((r: { user_id: string }) => r.user_id))]
  const { data: subs } = await sb.from('push_subscriptions').select('*').in('user_id', users)

  let sent = 0
  const dead: string[] = []
  for (const r of due) {
    const payload = JSON.stringify({
      id: r.id,
      title: r.title,
      body: r.body || 'Your LIFNOVA reminder ♡',
      url: r.link || '/app/reminders',
      token: r.action_token,
      api: SUPABASE_URL,
      key: Deno.env.get('SUPABASE_ANON_KEY'),
    })
    for (const s of (subs || []).filter((x: { user_id: string }) => x.user_id === r.user_id)) {
      try {
        await webpush.sendNotification(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          payload,
          { TTL: 60 * 30, urgency: 'high' },
        )
        sent++
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode
        if (code === 404 || code === 410) dead.push(s.endpoint) // phone unsubscribed
        else console.error('push failed', code, (e as Error).message)
      }
    }
  }
  if (dead.length) await sb.from('push_subscriptions').delete().in('endpoint', dead)
  return Response.json({ due: due.length, sent, removed: dead.length })
})

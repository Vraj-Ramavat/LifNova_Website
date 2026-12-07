# Reminders: one-time Supabase setup

0. **Keys:** run `npx web-push generate-vapid-keys` once. It prints a public and a private key.
   - Put the **public** key in Vercel → Settings → Environment Variables as `VITE_VAPID_PUBLIC_KEY`, then redeploy.

1. **SQL:** run `supabase/reminders.sql` in the SQL Editor (safe to re-run).
2. **Edge Function:** Dashboard → Edge Functions → *Deploy a new function* → *Via Editor*.
   - Name it `send-reminders`.
   - Paste `supabase/functions/send-reminders/index.ts` and deploy.
   - In the function's settings, turn **Verify JWT OFF**. The `CRON_SECRET` header protects it instead.
3. **Secrets:** Edge Functions → Secrets → add:
   - `VAPID_PUBLIC_KEY`: the same public key you put in Vercel
   - `VAPID_PRIVATE_KEY`
   - `VAPID_SUBJECT`: `mailto:you@example.com`
   - `CRON_SECRET`: any long random string
4. **Every-minute schedule:** in the SQL Editor (replace the two placeholders):
   ```sql
   create extension if not exists pg_cron with schema pg_catalog;
   create extension if not exists pg_net with schema extensions;
   select cron.schedule('lifnova-reminders', '* * * * *', $$
     select net.http_post(
       url := 'https://YOUR-PROJECT-REF.supabase.co/functions/v1/send-reminders',
       headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', 'YOUR-CRON-SECRET'),
       body := '{}'::jsonb)
   $$);
   ```
Never commit the private VAPID key or the cron secret.

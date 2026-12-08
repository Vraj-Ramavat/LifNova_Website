# LIFNOVA — Life, newly begun.

A 3D landing page and a complete 2027 life planner with fitness tracking and a partner (couples) mode.

## What's inside
**Landing page**
- A free-flying 3D glass heart with a dumbbell that moves, turns and splits into three colours as you scroll (React Three Fiber).
- Scrolling never zooms the 3D model. Use the on-screen + / ○ / − buttons to zoom.
- "Tide" light/dark toggle: the water surges, the glass bubble rolls across and scoops up the pixel fish.
- Sections: loader, hero, pain points, features, fitness, partner mode, "choose your spectrum", how it connects, pricing in INR with a countdown, founders' pass, FAQ, final CTA.

**App** (`/app`)
- Home dashboard with a greeting, affirmation, stats, today's steps, a focus timer, milestones, and your face in a 3D glass frame.
- Life Files (10 areas of life), goals with milestones and action plans, recorded progress.
- Daily planner with a week strip, suggested next steps (accept/dismiss) and a focus timer.
- Habit tracker with weekly targets and streaks. Goal Bingo (5×5); squares linked to goals fill themselves.
- Vision board: drag-and-drop photos and quotes, link pins to goals.
- Progress: a 365-day heatmap and charts of measured goals.
- Fitness: workout log, weekly plan, water/steps/sleep, body stats (private by default), personal bests, workouts-per-week chart.
- Partner mode: invite code, couple dashboard with both 3D face frames, a shared streak, a weekly challenge, joint goals (both edit), suggestions on personal goals (the owner accepts or declines), cheers, privacy settings per item, unlink.
- Settings: 512×512 photo cropper, profile, privacy, founders' code, export, sample data.

## Run it
```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
```
Deploy on Vercel: import the repo. `vercel.json` already handles client-side routes.

## Data: local mode vs Supabase
With no settings, the app runs in **local mode**: accounts and data stay in the browser. Partner mode works between two accounts **in the same browser**, which is handy for demos.

For real accounts, sync across phones and server-enforced partner privacy:
1. Create a free project at supabase.com.
2. Run `supabase/schema.sql` in the SQL editor, then add your private founders' code with the `insert into founder_codes` line shown in that file.
3. Copy `.env.example` to `.env` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (also add them in Vercel → Environment variables).

## Reminders
- Reminders can be set on anything: once, every day, or on chosen weekdays. They arrive as push notifications, and the "Snooze 10 min" button works right from the notification.
- **Google Calendar** and **Apple / Outlook (.ics)** buttons put the reminder in the phone's calendar, which then rings it like an alarm.
- The app installs to the Home Screen as a PWA. On iPhone, notifications only work after it has been added to the Home Screen (iOS 16.4+).
- Server push needs a one-time setup; see `supabase/README-reminders.md`. In local mode, reminders ring only while the app is open.

## Founders' pass (free for the two of you)
- Local mode: the code comes from `VITE_FOUNDER_CODES` (default `LIFNOVA-FOUNDERS`).
- Supabase: the `founder_codes` table. Add codes privately in the SQL editor, never in the repo. Redeem it on the landing page, at sign-up, or in Settings.

## Legal & compliance
- The pages at `/legal/privacy`, `/legal/terms`, `/legal/refund`, `/legal/cookies`, `/legal/licences` and `/legal/contact` read business and grievance-officer details from `BUSINESS` in `src/lib/config.js`. **Fill those in before taking payments.**
- Sign-up requires an 18+ and Terms/Privacy checkbox, and the consent version and time are stored. Existing users are asked once.
- Settings → Delete my account. In Supabase mode, run `supabase/account.sql` once.
- Fonts are self-hosted and there are no trackers, so no cookie banner is needed.
- Set `PAYMENTS_LIVE = true` in `config.js` only once checkout works. Until then the site says it's free.

## Payments
Prices are set in `src/lib/config.js` (₹999 early access, ₹1,499 regular). No payment gateway is connected yet. "Get access" currently opens sign-up. Connect Razorpay checkout before charging people.

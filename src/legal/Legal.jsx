import { useEffect } from 'react'
import { Link, NavLink, Navigate, useParams } from 'react-router-dom'
import TideToggle from '../components/TideToggle'
import { BUSINESS as B, LEGAL_UPDATED, PAYMENTS_LIVE, PRICING } from '../lib/config'
import { inr } from '../lib/util'
import '../styles/app.css'

const P = ({ children }) => <p>{children}</p>
const Mail = ({ to }) => (to.startsWith('[') ? <span className="ph">{to}</span> : <a href={`mailto:${to}`}>{to}</a>)
const Ph = ({ v }) => (v.startsWith('[') || v.includes('[') ? <span className="ph">{v}</span> : <>{v}</>)

function Privacy() {
  return (
    <>
      <h1>Privacy Policy</h1>
      <p className="mono small muted">Last updated {LEGAL_UPDATED}</p>
      <P>This policy explains what personal data {B.brand} collects, why, who it is shared with, and the rights you have. {B.brand} is operated by <Ph v={B.legalName} /> (“we”, “us”), who is the data fiduciary under India’s Digital Personal Data Protection Act, 2023 and the DPDP Rules, 2025.</P>

      <h2>1. What we collect</h2>
      <ul>
        <li><b>Account:</b> your name, email address and password. Passwords are stored only as a secure hash by our authentication provider; we never see them.</li>
        <li><b>Your planner:</b> goals, milestones, tasks, habits, vision-board photos and words, bingo squares, reminders, and your word of the year, affirmation and quote.</li>
        <li><b>Fitness (optional):</b> workouts, water, steps, sleep, personal bests and — only if you choose to enter them — body stats such as weight and waist.</li>
        <li><b>Profile photo (optional):</b> a 512×512 square image you upload.</li>
        <li><b>Partner mode (optional):</b> the link between your account and your partner’s, joint goals, suggestions and cheers.</li>
        <li><b>Notifications (optional):</b> if you turn on reminders, a push “subscription” address for your device.</li>
        <li><b>Consent record:</b> the date you accepted these terms and confirmed you are {B.minAge}+.</li>
        <li><b>Technical logs:</b> our hosting providers automatically log IP addresses and request details for security.</li>
      </ul>
      <P>We do not collect payment card details (when payments open, our payment provider handles them), contacts, location, or health data from other apps. We do not use advertising or analytics trackers.</P>

      <h2>2. Why we use it</h2>
      <P>Only to run {B.brand} for you: to keep you signed in, save and sync your planner across your devices, show your partner what you have chosen to share, send the reminders you set, keep the service secure, and answer your requests. We rely on your consent, which you give when you create an account, and you can withdraw it at any time by deleting your account.</P>

      <h2>3. What your partner can see</h2>
      <P>Nothing until you both link with an invite code. After that, your partner sees only the areas you switch on in Settings → Privacy (goals, workouts, habits, water/steps/sleep, body stats). Body stats are off by default. Joint goals are visible to and editable by both of you. Unlinking removes joint goals and stops sharing straight away.</P>

      <h2>4. Who processes your data</h2>
      <ul>
        <li><b>Supabase</b> — database, sign-in and reminder scheduling. Data may be stored on servers outside India.</li>
        <li><b>Vercel</b> — hosts the website.</li>
        <li><b>Your browser’s push service</b> (e.g. Google, Apple or Mozilla) — delivers reminder notifications. It receives the reminder title and text.</li>
        <li><b>Google Calendar</b> — only if you press “Google Cal” on a reminder; the reminder details are then sent to Google by your browser.</li>
      </ul>
      <P>We do not sell or rent your personal data, and we do not share it for advertising.</P>

      <h2>5. How long we keep it</h2>
      <P>As long as your account exists. When you delete your account, your data is erased from our live database immediately. Copies in provider backups, if any, expire within 30 days. We may keep the minimum needed to meet a legal obligation.</P>

      <h2>6. Your rights</h2>
      <ul>
        <li><b>Access and copy:</b> Settings → Export backup gives you all your planner data.</li>
        <li><b>Correction:</b> edit anything directly in the app.</li>
        <li><b>Erasure:</b> Settings → Delete my account permanently deletes your account and data.</li>
        <li><b>Withdraw consent</b> for sharing at any time with the privacy switches, or entirely by deleting your account.</li>
        <li><b>Nominate</b> someone to exercise your rights if you die or become unable to — write to us.</li>
        <li><b>Grievances:</b> contact our Grievance Officer (below). We will respond within a reasonable time and in any case within 90 days. If you are not satisfied, you may complain to the Data Protection Board of India.</li>
      </ul>

      <h2>7. Children</h2>
      <P>{B.brand} is only for people aged {B.minAge} or over. We do not knowingly collect data from anyone younger. If you believe a child has made an account, contact us and we will delete it.</P>

      <h2>8. Browser storage and cookies</h2>
      <P>We do not use advertising or tracking cookies. We store a few small items in your browser that the app needs to work — see the <Link to="/legal/cookies">Cookie Policy</Link>.</P>

      <h2>9. Security</h2>
      <P>Data is sent over HTTPS. Access is restricted per account by database security rules, so other users cannot read your planner, and your partner can only read what you share. No system is perfectly secure; if a breach affects you, we will tell you as the law requires.</P>

      <h2>10. Changes</h2>
      <P>If we change this policy in a meaningful way, we will show a notice in the app before the change applies.</P>

      <h2>11. Contact</h2>
      <Contact compact />
    </>
  )
}

function Terms() {
  return (
    <>
      <h1>Terms of Service</h1>
      <p className="mono small muted">Last updated {LEGAL_UPDATED}</p>
      <P>These terms are an agreement between you and <Ph v={B.legalName} />, who operates {B.brand}. By creating an account you agree to them and to our <Link to="/legal/privacy">Privacy Policy</Link>.</P>

      <h2>1. Who can use {B.brand}</h2>
      <P>You must be at least {B.minAge} years old and able to enter a binding contract. One person per account; keep your password private. You are responsible for activity on your account.</P>

      <h2>2. What {B.brand} is — and is not</h2>
      <P>{B.brand} is a planning and habit tool. It is <b>not medical, fitness, nutritional or financial advice</b>. Talk to a doctor before starting a new exercise programme, especially if you have a health condition. Stop exercising and seek help if you feel pain, dizziness or shortness of breath.</P>
      <P>Reminders are best-effort. Notifications can be delayed or silenced by your phone, battery saver, Do Not Disturb or network. Do not rely on {B.brand} for anything critical, such as medication or safety alerts.</P>

      <h2>3. Partner mode</h2>
      <P>Only link with someone who has agreed to it. Do not use partner mode to monitor, pressure or control another person. Your partner can suggest changes to your personal goals but cannot change them unless you accept. Either of you can unlink at any time.</P>

      <h2>4. Your content</h2>
      <P>Everything you add — goals, notes, photos — stays yours. You give us permission to store and display it only to run the service for you (and to show your partner what you choose to share). Only upload photos you have the right to use, and do not upload anything illegal, hateful or sexually explicit, or any image of another person without their permission.</P>

      <h2>5. Acceptable use</h2>
      <P>Do not try to break, overload, reverse-engineer or gain unauthorised access to {B.brand} or other users’ data, or use it for anything unlawful.</P>

      <h2>6. Price and payment</h2>
      {PAYMENTS_LIVE ? (
        <P>The price shown at checkout is the full price, including any taxes, for the 2027 edition. It is a one-time payment that covers you and one linked partner. Nothing renews and there are no hidden fees.</P>
      ) : (
        <P>{B.brand} is currently free during early access. When paid access opens, the price ({inr(PRICING.early)} early access, {inr(PRICING.regular)} regular) will be shown in full before you pay, will be a one-time payment covering you and one linked partner, and will not renew. Founders’ passes are free.</P>
      )}
      <P>See the <Link to="/legal/refund">Refund Policy</Link>.</P>

      <h2>7. Ending your account</h2>
      <P>You can delete your account at any time in Settings. We may suspend an account that breaks these terms, after giving notice where reasonable.</P>

      <h2>8. Availability and liability</h2>
      <P>We work to keep {B.brand} available and your data safe, but the service is provided “as is”. To the extent the law allows, we are not liable for indirect losses, and our total liability to you is limited to the amount you paid us in the 12 months before the claim. Nothing in these terms limits rights you have under the Consumer Protection Act, 2019.</P>

      <h2>9. Changes to these terms</h2>
      <P>If we make important changes, we will tell you in the app before they apply. If you do not agree, you can delete your account.</P>

      <h2>10. Law and disputes</h2>
      <P>These terms are governed by the laws of India. Please contact our Grievance Officer first; we will acknowledge complaints within 48 hours and aim to resolve them within one month. Courts in {B.jurisdiction} have jurisdiction, without affecting your right to approach a consumer commission.</P>

      <h2>11. Contact</h2>
      <Contact compact />
    </>
  )
}

function Refund() {
  return (
    <>
      <h1>Refund Policy</h1>
      <p className="mono small muted">Last updated {LEGAL_UPDATED}</p>
      {!PAYMENTS_LIVE && <div className="legal-note">Payments are not open yet — {B.brand} is free during early access, so there is nothing to refund today. This policy applies once paid access opens.</div>}
      <h2>14-day money-back guarantee</h2>
      <P>If you are not happy with {B.brand}, email <Mail to={B.email} /> within 14 days of your payment with the email address on your account. You do not need to give a reason. We will refund the full amount to your original payment method.</P>
      <h2>Timing</h2>
      <P>We confirm your request within 48 hours and start the refund within 7 days. Your bank or card provider may take a further 5–10 working days to show it.</P>
      <h2>What happens to your account</h2>
      <P>After a refund, paid access ends. You can keep using any free features, or delete your account in Settings. Your linked partner’s access, if it came from your payment, ends too.</P>
      <h2>After 14 days</h2>
      <P>Payments are generally non-refundable after 14 days, except where the law requires otherwise or if {B.brand} did not work as described — then write to us and we will make it right.</P>
      <h2>Founders’ pass</h2>
      <P>Founders’ passes are free, so there is nothing to refund.</P>
      <Contact compact />
    </>
  )
}

function Cookies() {
  const rows = [
    ['sb-…-auth-token', 'Local storage', 'Keeps you signed in (Supabase).', 'Until you sign out'],
    ['lifnova_theme', 'Local storage', 'Remembers light or dark mode.', 'Until you clear it'],
    ['lifnova_db_v1', 'Local storage', 'Local mode only: stores your planner in this browser.', 'Until you clear it'],
    ['lifnova_chunk_reload', 'Session storage', 'Reloads once after an update so the page never goes blank.', 'This tab only'],
    ['Service worker', 'Browser', 'Shows reminder notifications. Does not cache pages.', 'Until removed'],
  ]
  return (
    <>
      <h1>Cookie Policy</h1>
      <p className="mono small muted">Last updated {LEGAL_UPDATED}</p>
      <P><b>{B.brand} does not use cookies for advertising, analytics or tracking</b>, and loads no third-party trackers. Fonts are hosted on our own site. We only keep the small items below in your browser, all of which are needed for the app to work — which is why we don’t show a cookie banner.</P>
      <div className="legal-table" role="table">
        <div className="lt-row head" role="row"><span role="columnheader">Name</span><span role="columnheader">Type</span><span role="columnheader">Purpose</span><span role="columnheader">Kept</span></div>
        {rows.map((r) => <div key={r[0]} className="lt-row" role="row">{r.map((c, i) => <span key={i} role="cell" className={i === 0 ? 'mono' : ''}>{c}</span>)}</div>)}
      </div>
      <P>You can clear these at any time in your browser settings; you will be signed out. If we ever add optional cookies, we will ask for your consent first.</P>
    </>
  )
}

function Licences() {
  const items = [
    ['Archivo, Space Mono, Caveat (fonts)', 'SIL Open Font License 1.1', 'Self-hosted via Fontsource'],
    ['React, React Router', 'MIT', ''],
    ['three.js', 'MIT', ''],
    ['React Three Fiber, Drei', 'MIT', ''],
    ['Supabase JS client', 'MIT', ''],
    ['web-push (server)', 'MPL 2.0', 'Used only in the reminders function'],
  ]
  return (
    <>
      <h1>Credits & licences</h1>
      <P>{B.brand} uses no stock photos or stock illustrations. The 3D heart, icons and all graphics are original and drawn in code. Photos you see in your own planner are the ones you upload.</P>
      <P>Open-source software we build on, with thanks:</P>
      <div className="legal-table" role="table">
        <div className="lt-row head three" role="row"><span role="columnheader">Software</span><span role="columnheader">Licence</span><span role="columnheader">Note</span></div>
        {items.map((r) => <div key={r[0]} className="lt-row three" role="row">{r.map((c, i) => <span key={i} role="cell">{c}</span>)}</div>)}
      </div>
    </>
  )
}

export function Contact({ compact }) {
  const G = B.grievanceOfficer
  return (
    <div className={compact ? 'contact compact' : 'contact'}>
      {!compact && <><h1>Contact & business details</h1><P>We read every message. For anything about your account, data or a payment, write to us.</P></>}
      <dl>
        <dt>Operated by</dt><dd><Ph v={B.legalName} /></dd>
        <dt>Address</dt><dd><Ph v={B.address} /></dd>
        <dt>Email</dt><dd><Mail to={B.email} /></dd>
        <dt>Phone</dt><dd><Ph v={B.phone} /></dd>
        <dt>Website</dt><dd>{B.website}</dd>
      </dl>
      <h2>Grievance Officer</h2>
      <dl>
        <dt>Name</dt><dd><Ph v={G.name} /> — {G.designation}</dd>
        <dt>Email</dt><dd><Mail to={G.email} /></dd>
        <dt>Phone</dt><dd><Ph v={G.phone} /></dd>
      </dl>
      <p className="small muted">Consumer complaints are acknowledged within 48 hours and resolved within one month. Data-protection requests are answered within 90 days at most.</p>
    </div>
  )
}

const DOCS = {
  privacy: ['Privacy', Privacy],
  terms: ['Terms', Terms],
  refund: ['Refunds', Refund],
  cookies: ['Cookies', Cookies],
  licences: ['Credits', Licences],
  contact: ['Contact', () => <Contact />],
}

export default function Legal() {
  const { doc } = useParams()
  useEffect(() => { window.scrollTo(0, 0) }, [doc])
  if (!DOCS[doc]) return <Navigate to="/legal/privacy" replace />
  const [, Comp] = DOCS[doc]
  return (
    <div className="legal">
      <a className="skip" href="#legal-main">Skip to content</a>
      <header className="legal-top">
        <Link to="/" className="brand-sm">LIFNOVA<sup>®</sup></Link>
        <nav aria-label="Legal pages">{Object.entries(DOCS).map(([k, [l]]) => <NavLink key={k} to={`/legal/${k}`}>{l}</NavLink>)}</nav>
        <TideToggle />
      </header>
      <main id="legal-main" className="legal-body"><article><Comp /></article></main>
      <footer className="legal-foot mono small muted"><Link to="/">← Back to {B.brand}</Link></footer>
    </div>
  )
}

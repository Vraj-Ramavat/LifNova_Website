export const PRICING = {
  early: 999, // INR, early access — one payment covers you + your partner
  regular: 1499, // INR, from 1 January 2027
  earlyEnds: '2027-01-01T00:00:00+05:30',
}

// Web Push public key (safe to publish). Set VITE_VAPID_PUBLIC_KEY in Vercel.
// The matching private key lives only in Supabase Edge Function secrets.
export const VAPID_PUBLIC_KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY || ''

/**
 * Business & legal details shown on the legal pages, contact page and footer.
 * FILL THESE IN before taking payments. Anything still in [brackets] is shown on the site as a placeholder.
 */
export const BUSINESS = {
  brand: 'LIFNOVA',
  legalName: '[Your full legal name or registered business name]',
  address: '[Full postal address], Ahmedabad, Gujarat, India',
  email: '[support email, e.g. support@yourdomain.com]',
  phone: '[Customer care phone number]',
  website: 'https://lifnovawebsite.vercel.app',
  grievanceOfficer: {
    name: '[Grievance officer name]',
    designation: 'Grievance Officer',
    email: '[grievance email]',
    phone: '[grievance phone]',
  },
  jurisdiction: 'Ahmedabad, Gujarat, India',
  minAge: 18,
}

/** Bump when the Terms or Privacy Policy change; stored with each user's consent. */
export const LEGAL_VERSION = '2026-12-08'
export const LEGAL_UPDATED = '8 December 2026'
export const PAYMENTS_LIVE = false // set true once Razorpay checkout is connected

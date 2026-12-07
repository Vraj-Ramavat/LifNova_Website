export const PRICING = {
  early: 999, // INR, early access — one payment covers you + your partner
  regular: 1499, // INR, from 1 January 2027
  earlyEnds: '2027-01-01T00:00:00+05:30',
}

// Web Push public key (safe to publish). The private key lives only in Supabase secrets.
export const VAPID_PUBLIC_KEY =
  import.meta.env.VITE_VAPID_PUBLIC_KEY ||
  'BDAaFiIEjonWaKtMD5kVgyOGYARBuBfl5tUMgD0U4Q2NHTcfrlEldnPcEzUp2uGL0LQuJ4TDA3QdhOBN07G5qM8'

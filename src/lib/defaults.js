import { uid, dayKey, addDays } from './util'

export const FOLDERS = [
  { id: 'career', name: 'Career & education', emoji: '🎓' },
  { id: 'business', name: 'Business', emoji: '💼' },
  { id: 'money', name: 'Money & finances', emoji: '💰' },
  { id: 'health', name: 'Health & fitness', emoji: '💪' },
  { id: 'growth', name: 'Personal growth', emoji: '🌱' },
  { id: 'relationships', name: 'Relationships & family', emoji: '💞' },
  { id: 'selfcare', name: 'Confidence & self-care', emoji: '🪞' },
  { id: 'travel', name: 'Travel & experiences', emoji: '✈️' },
  { id: 'home', name: 'Home & environment', emoji: '🏡' },
  { id: 'lifestyle', name: 'Happiness & lifestyle', emoji: '☀️' },
]

export const WORKOUT_TYPES = ['Strength', 'Run', 'Walk', 'Cycle', 'Yoga', 'HIIT', 'Swim', 'Sport', 'Stretch', 'Other']

export const DEFAULT_BINGO = [
  'Run 5 km', 'Read 12 books', 'Save ₹50,000', 'Learn a new skill', 'Weekend trip',
  'Cook a new dish', '30-day workout streak', 'Sleep 8 hrs a week straight', 'Declutter my room', 'Call family weekly',
  'Try a new sport', 'Write 30 days', 'FREE', 'No-sugar week', 'Sunrise hike',
  'Plank 3 minutes', 'Learn 300 words', 'A week offline', 'Volunteer once', '10k steps for 30 days',
  'New personal best', 'Plan a surprise', 'Finish a course', 'Digital detox day', 'Celebrate a win',
]

export const PRIVACY_KEYS = [
  { key: 'goals', label: 'Goals & progress' },
  { key: 'workouts', label: 'Workouts' },
  { key: 'habits', label: 'Habits & streaks' },
  { key: 'daily', label: 'Water, steps & sleep' },
  { key: 'body', label: 'Body stats (weight, measurements)' },
]

export function newDoc(name = 'Friend') {
  return {
    v: 1,
    profile: {
      name,
      word: 'Begin',
      affirmation: 'I am becoming the person who keeps their promises.',
      quote: 'Every small thing I finish makes me more myself.',
      photo: null,
    },
    goals: [],
    tasks: [],
    dismissed: [],
    vision: { pins: [] },
    bingo: DEFAULT_BINGO.map((t, i) => ({ id: uid(), text: t, done: i === 12, free: i === 12, goalId: null })),
    habits: [
      { id: uid(), name: 'Morning routine', perWeek: 7, log: {} },
      { id: uid(), name: 'Drink 8 glasses of water', perWeek: 7, log: {} },
    ],
    activity: {},
    fitness: {
      workouts: [],
      plan: { Mon: 'Strength', Tue: 'Walk', Wed: 'Run', Thu: 'Rest', Fri: 'Strength', Sat: 'Yoga', Sun: 'Rest' },
      body: [],
      daily: {},
      pbs: [],
      targets: { water: 8, steps: 8000, sleep: 8 },
    },
    privacy: { goals: true, workouts: true, habits: true, daily: true, body: false },
  }
}

export function newShared() {
  return {
    goals: [],
    challenge: { title: 'Work out 4 times each this week', target: 4, week: null },
    cheers: [],
  }
}

/** What a partner is allowed to see. Written separately so the server can enforce it. */
export function buildPartnerView(doc) {
  const p = doc.privacy || {}
  return {
    profile: { name: doc.profile.name, word: doc.profile.word, photo: doc.profile.photo },
    privacy: p,
    activity: doc.activity,
    goals: p.goals ? doc.goals.map(({ id, title, folder, target, current, unit, milestones, deadline }) => ({ id, title, folder, target, current, unit, milestones, deadline })) : [],
    workouts: p.workouts ? doc.fitness.workouts.slice(-60) : [],
    habits: p.habits ? doc.habits.map(({ id, name, perWeek, log }) => ({ id, name, perWeek, log })) : [],
    daily: p.daily ? doc.fitness.daily : {},
    body: p.body ? doc.fitness.body : [],
  }
}

/** Rich sample year for showing the app off */
export function demoDoc(name = 'Hawks') {
  const d = newDoc(name)
  const today = new Date()
  const g = (title, folder, extra = {}) => ({
    id: uid(), title, folder, target: null, current: 0, unit: '', milestones: [], actions: [], log: [], deadline: '2027-12-31', ...extra,
  })
  const save = g('Save ₹1,00,000', 'money', { target: 100000, current: 47000, unit: '₹',
    milestones: [{ t: 'First ₹25,000', done: true }, { t: 'Halfway — ₹50,000', done: false }, { t: 'Full ₹1,00,000', done: false }],
    actions: [{ id: uid(), t: 'Move ₹2,000 into savings', min: 5 }, { id: uid(), t: "Review last week's spending", min: 15 }] })
  const run = g('Run a half marathon', 'health', {
    milestones: [{ t: 'Run 5 km non-stop', done: true }, { t: 'Run 10 km', done: true }, { t: 'Run 15 km', done: false }, { t: 'Race day — 21.1 km', done: false }],
    actions: [{ id: uid(), t: 'Easy 5 km run', min: 35 }, { id: uid(), t: 'Book race registration', min: 10 }] })
  const read = g('Read 24 books', 'growth', { target: 24, current: 9, unit: 'books',
    actions: [{ id: uid(), t: 'Read 20 pages before bed', min: 20 }] })
  const biz = g('Launch my drone studio', 'business', {
    milestones: [{ t: 'Portfolio site live', done: true }, { t: 'First paid client', done: true }, { t: 'Register the business', done: true }, { t: 'Five clients', done: false }],
    actions: [{ id: uid(), t: 'Message five people I already know', min: 20 }, { id: uid(), t: 'Draft the pricing page', min: 45 }] })
  const trip = g('Trip to the mountains', 'travel', { target: 30000, current: 18500, unit: '₹',
    milestones: [{ t: 'Pick the place', done: true }, { t: 'Save ₹15,000', done: true }, { t: 'Book stays', done: false }],
    actions: [{ id: uid(), t: 'Compare train prices for May', min: 25 }] })
  const ago = (n) => dayKey(addDays(new Date(), -n))
  save.log = [[150, 10000], [120, 8000], [90, 9000], [60, 7000], [30, 6000], [7, 7000]].map(([n, v]) => ({ date: ago(n), v }))
  trip.log = [[100, 5000], [70, 4000], [40, 5500], [10, 4000]].map(([n, v]) => ({ date: ago(n), v }))
  d.goals = [save, run, read, biz, trip]

  const k = dayKey(today)
  d.tasks = [
    { id: uid(), title: 'Move ₹2,000 into savings', goalId: save.id, min: 5, date: k, done: true },
    { id: uid(), title: 'Read 20 pages before bed', goalId: read.id, min: 20, date: k, done: false },
    { id: uid(), title: 'Message five people I already know', goalId: biz.id, min: 20, date: k, done: true },
    { id: uid(), title: 'Easy 5 km run', goalId: run.id, min: 35, date: k, done: false },
  ]

  for (let i = 0; i < 300; i++) {
    const day = addDays(today, -i)
    const r = Math.sin(i * 12.9898) * 43758.5453
    const rnd = r - Math.floor(r)
    if (i < 6 || rnd > 0.33) d.activity[dayKey(day)] = 1 + Math.floor(rnd * 4)
  }
  const types = ['Strength', 'Run', 'Yoga', 'Walk', 'HIIT', 'Run', 'Cycle']
  for (let i = 0; i < 56; i++) {
    const day = addDays(today, -i)
    if ((i * 7) % 3 === 0 || i < 5) {
      const t = types[i % types.length]
      d.fitness.workouts.push({ id: uid(), date: dayKey(day), type: t, min: 25 + ((i * 13) % 40),
        distance: t === 'Run' ? 4 + ((i * 3) % 9) : t === 'Cycle' ? 12 + (i % 10) : 0, notes: '', cheers: [] })
    }
  }
  d.fitness.workouts.sort((a, b) => a.date.localeCompare(b.date))
  for (let i = 12; i >= 0; i--) d.fitness.body.push({ date: dayKey(addDays(today, -i * 7)), weight: +(74 - (12 - i) * 0.35 + (i % 2) * 0.2).toFixed(1), waist: +(84 - (12 - i) * 0.3).toFixed(1) })
  d.fitness.daily[k] = { water: 5, steps: 6240, sleep: 7 }
  d.fitness.pbs = [{ id: uid(), name: 'Deadlift', value: '100 kg', date: dayKey(addDays(today, -9)) }, { id: uid(), name: 'Plank', value: '2 min 40 s', date: dayKey(addDays(today, -3)) }]
  d.habits = [
    { id: uid(), name: 'Morning routine', perWeek: 7, log: {} },
    { id: uid(), name: 'Read 20 pages', perWeek: 7, log: {} },
    { id: uid(), name: 'Move my body', perWeek: 4, log: {} },
    { id: uid(), name: 'No phone before 9', perWeek: 5, log: {} },
  ]
  d.habits.forEach((h, hi) => {
    for (let i = 0; i < 6; i++) if ((i + hi) % (hi + 2) !== 1) h.log[dayKey(addDays(today, -i))] = true
  })
  ;[0, 1, 3, 5, 6, 8, 10, 15, 16, 19].forEach((i) => (d.bingo[i].done = true))
  d.bingo[0].goalId = null
  d.vision.pins = [
    { id: uid(), type: 'quote', text: 'strong, not skinny', x: 6, y: 8, r: -4, color: 'lav' },
    { id: uid(), type: 'quote', text: 'mountains in May', x: 38, y: 14, r: 3, color: 'mint', goalId: trip.id },
    { id: uid(), type: 'quote', text: 'my own studio', x: 66, y: 6, r: -2, color: 'peach', goalId: biz.id },
    { id: uid(), type: 'quote', text: 'I am allowed to want a big life.', x: 12, y: 52, r: 2, color: 'paper' },
    { id: uid(), type: 'quote', text: 'quiet money', x: 50, y: 58, r: -3, color: 'mint', goalId: save.id },
    { id: uid(), type: 'quote', text: 'finish line, together', x: 72, y: 48, r: 4, color: 'lav', goalId: run.id },
  ]
  return d
}

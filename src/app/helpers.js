import { dayKey, goalProgress, isGoalDone, uid, weekDays } from '../lib/util'

export const overall = (goals) => (goals.length ? goals.reduce((s, g) => s + goalProgress(g), 0) / goals.length : 0)

export const tasksOn = (doc, key = dayKey()) => doc.tasks.filter((t) => t.date === key)

/** Toggle a task. Ticking a task never changes a goal's measured number. */
export function toggleTask(d, id, bump) {
  const t = d.tasks.find((x) => x.id === id)
  if (!t) return
  t.done = !t.done
  bump(d, t.done ? 1 : -1)
}

/** Unscheduled goal actions, offered as suggested next steps */
export function suggestedSteps(doc, limit = 3) {
  const scheduled = new Set(doc.tasks.filter((t) => !t.done).map((t) => t.actionId))
  const out = []
  for (const g of doc.goals) {
    if (isGoalDone(g)) continue
    for (const a of g.actions || []) {
      if (scheduled.has(a.id) || doc.dismissed.includes(a.id) || a.done) continue
      out.push({ ...a, goalId: g.id, goalTitle: g.title })
      break
    }
    if (out.length >= limit) break
  }
  return out
}

export function scheduleAction(d, step, key = dayKey()) {
  d.tasks.push({ id: uid(), title: step.t, goalId: step.goalId, actionId: step.id, min: step.min || 15, date: key, done: false })
}

/** Keep bingo squares linked to goals in sync with goal completion */
export function syncBingo(d) {
  for (const sq of d.bingo) {
    if (!sq.goalId) continue
    const g = d.goals.find((x) => x.id === sq.goalId)
    if (g) sq.done = isGoalDone(g)
  }
}

export function bingoLines(bingo) {
  const on = (i) => bingo[i]?.done
  let n = 0
  for (let r = 0; r < 5; r++) if ([0, 1, 2, 3, 4].every((c) => on(r * 5 + c))) n++
  for (let c = 0; c < 5; c++) if ([0, 1, 2, 3, 4].every((r) => on(r * 5 + c))) n++
  if ([0, 6, 12, 18, 24].every(on)) n++
  if ([4, 8, 12, 16, 20].every(on)) n++
  return n
}

export function habitStreak(h) {
  let n = 0
  const d = new Date()
  if (!h.log[dayKey(d)]) d.setDate(d.getDate() - 1)
  while (h.log[dayKey(d)]) { n++; d.setDate(d.getDate() - 1) }
  return n
}

export const weekCount = (log, ref = new Date()) => weekDays(ref).filter((d) => log[dayKey(d)]).length

export function workoutsInWeek(workouts, ref = new Date()) {
  const keys = new Set(weekDays(ref).map(dayKey))
  return workouts.filter((w) => keys.has(w.date))
}

export function nextMilestones(goals, n = 3) {
  const out = []
  for (const g of goals) {
    const m = (g.milestones || []).find((x) => !x.done)
    if (m) out.push({ goal: g.title, t: m.t, id: g.id })
  }
  return out.slice(0, n)
}

import { lazyWithReload } from '../../lib/lazy'
import { Suspense } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../../lib/store'
import { dayKey, greeting, longDate, longestStreak, streakFrom, isGoalDone } from '../../lib/util'
import { Card, Check, FocusTimer, Ring, Stat } from '../ui'
import { nextMilestones, overall, tasksOn, toggleTask, workoutsInWeek } from '../helpers'

const FaceFrame3D = lazyWithReload(() => import('../FaceFrame3D'))

export default function Home() {
  const { doc, update, bump, partner } = useStore()
  const today = tasksOn(doc)
  const done = today.filter((t) => t.done).length
  const goalById = Object.fromEntries(doc.goals.map((g) => [g.id, g]))
  const days2027 = Math.max(0, Math.ceil((new Date(2027, 0, 1) - new Date()) / 864e5))
  const ov = overall(doc.goals)
  const wk = workoutsInWeek(doc.fitness.workouts)
  const daily = doc.fitness.daily[dayKey()] || {}
  const ms = nextMilestones(doc.goals)

  return (
    <div className="page home">
      <div className="home-hero">
        <div>
          <span className="mono kicker">The 2027 edition · {longDate()}</span>
          <h1>{greeting()}, {doc.profile.name}</h1>
          <p className="affirm">{doc.profile.affirmation}</p>
          <p className="hand quote">“{doc.profile.quote}”</p>
        </div>
        <Suspense fallback={<div style={{ width: 170, height: 170 }} />}>
          <FaceFrame3D photo={doc.profile.photo} name={doc.profile.name} size={170} />
        </Suspense>
      </div>

      <div className="stats">
        <Stat label={days2027 ? 'Days until 2027' : 'Days into 2027'} value={days2027 || Math.ceil((new Date() - new Date(2027, 0, 1)) / 864e5)} accent />
        <Stat label="Word of the year" value={doc.profile.word} />
        <Stat label="Overall progress" value={`${Math.round(ov)}%`} />
        <Stat label="Goals achieved" value={doc.goals.filter(isGoalDone).length} sub={`of ${doc.goals.length}`} />
        <Stat label="Current streak" value={`${streakFrom(doc.activity)}d`} sub="keep going" />
        <Stat label="Longest streak" value={`${longestStreak(doc.activity)}d`} />
        <Stat label="Active days" value={Object.keys(doc.activity).length} />
        <Stat label="Workouts this week" value={wk.length} />
      </div>

      <div className="home-grid">
        <Card kicker="Today · little steps" title={longDate()} action={<span className="mono muted">{done} of {today.length} done</span>}>
          {today.length === 0 ? (
            <p className="muted">Nothing planned yet. <Link to="/app/planner">Plan today →</Link></p>
          ) : (
            <ul className="tasks">
              {today.map((t) => (
                <li key={t.id} className={t.done ? 'done' : ''}>
                  <Check on={t.done} onClick={() => update((d) => toggleTask(d, t.id, bump))} label={`Mark ${t.title}`} />
                  <div><b>{t.title}</b><small className="muted">{goalById[t.goalId]?.title || 'Personal'} · {t.min} min</small></div>
                </li>
              ))}
            </ul>
          )}
          <FocusTimer />
        </Card>

        <div className="stack">
          <Card kicker="Pinned to the wall" title="Next milestones">
            {ms.length ? ms.map((m) => (
              <Link key={m.id + m.t} to={`/app/goals/${m.id}`} className="ms-row"><b>{m.t}</b><small className="muted">{m.goal}</small></Link>
            )) : <p className="muted">Add milestones to your goals to see them here.</p>}
          </Card>
          <Card kicker="Today’s basics" title="Water · steps · sleep" action={<Link className="mono small" to="/app/fitness">Log →</Link>}>
            <div className="basics">
              <Ring value={((daily.water || 0) / doc.fitness.targets.water) * 100} size={70} color="var(--mint)">💧{daily.water || 0}</Ring>
              <Ring value={((daily.steps || 0) / doc.fitness.targets.steps) * 100} size={70} color="var(--lav)"><small>{((daily.steps || 0) / 1000).toFixed(1)}k</small></Ring>
              <Ring value={((daily.sleep || 0) / doc.fitness.targets.sleep) * 100} size={70} color="var(--peach)"><small>{daily.sleep || 0}h</small></Ring>
            </div>
          </Card>
          <Card kicker="Together" title={partner ? `You & ${partner.profile.name}` : 'Partner mode'}>
            {partner ? (
              <p className="muted">{partner.profile.name} is on a <b>{streakFrom(partner.activity)}-day</b> streak. <Link to="/app/partner">Open couple dashboard →</Link></p>
            ) : (
              <p className="muted">Link with your partner to share goals and a streak. <Link to="/app/partner">Invite them →</Link></p>
            )}
          </Card>
        </div>
      </div>
      <p className="hand footnote">progress is just promises kept out loud</p>
    </div>
  )
}

import { useEffect, useMemo, useRef, useState } from 'react'
import confetti from 'canvas-confetti'

type Todo = { id: string; text: string; done: boolean; pri: 'high' | 'med' | 'low' }
type Block = { id: string; time: string; text: string; mins: number }
type Habit = { id: string; name: string; days: boolean[] }
type Goal = { id: string; text: string; pct: number }
type State = {
  todos: Todo[]; blocks: Block[]; habits: Habit[]; goals: Goal[]
  notes: string; focusMins: number; sessions: number; focusTask: string
  lastFocusDay: string; streak: number
}

const KEY = 'lockedin-v1'
const uid = () => Math.random().toString(36).slice(2, 9)
const todayKey = () => new Date().toISOString().slice(0, 10)

const seed: State = {
  todos: [
    { id: uid(), text: 'Plan today in the tiles 👇', done: false, pri: 'high' },
    { id: uid(), text: 'One Pomodoro, no phone', done: false, pri: 'med' },
  ],
  blocks: [{ id: uid(), time: '09:00', text: 'Deep work 🎯', mins: 90 }],
  habits: [{ id: uid(), name: 'Read 10 pages 📖', days: [false, false, false, false, false, false, false] }],
  goals: [{ id: uid(), text: 'Ship something this week 🚀', pct: 20 }],
  notes: '', focusMins: 0, sessions: 0, focusTask: '', lastFocusDay: '', streak: 0,
}

function load(): State {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return seed
    const p = JSON.parse(raw)
    return { ...seed, ...p }
  } catch { return seed }
}

const SUN = '#8b5cf6'
const tile = 'tile rounded-[22px] bg-[#151515] border border-white/10 p-5 do-pop'
const h = 'text-[11px] font-black uppercase tracking-[.18em] text-white/50'
const input = 'w-full bg-black/50 border border-white/15 rounded-xl px-3 py-2.5 text-base placeholder:text-white/30'

export default function App() {
  const [s, setS] = useState<State>(load)
  const [todoText, setTodoText] = useState('')
  const [pri, setPri] = useState<Todo['pri']>('med')
  const [blockTime, setBlockTime] = useState('10:00')
  const [blockText, setBlockText] = useState('')
  const [blockMins, setBlockMins] = useState(60)
  const [habitText, setHabitText] = useState('')
  const [goalText, setGoalText] = useState('')

  // timer
  const [preset, setPreset] = useState(25)
  const [mode, setMode] = useState<'focus' | 'break'>('focus')
  const [left, setLeft] = useState(25 * 60)
  const [running, setRunning] = useState(false)
  const [dots, setDots] = useState(0)
  const [notice, setNotice] = useState('')
  const endRef = useRef(0)

  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* full */ } }, [s])

  useEffect(() => {
    if (!running) return
    endRef.current = Date.now() + left * 1000
    const t = setInterval(() => {
      const r = Math.max(0, Math.round((endRef.current - Date.now()) / 1000))
      setLeft(r)
      if (r <= 0) { clearInterval(t); finish() }
    }, 250)
    return () => clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName
      if (e.code === 'Space' && tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT' && tag !== 'BUTTON') {
        e.preventDefault(); setRunning(r => !r)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  function finish() {
    setRunning(false)
    confetti({ particleCount: 90, spread: 75, origin: { y: 0.35 }, colors: [SUN, '#efeee9', '#4c1d95'] })
    if (mode === 'focus') {
      const tk = todayKey()
      setS(p => {
        const yesterday = new Date(Date.now() - 864e5).toISOString().slice(0, 10)
        const streak = p.lastFocusDay === tk ? Math.max(1, p.streak)
          : p.lastFocusDay === yesterday ? p.streak + 1 : 1
        return { ...p, focusMins: p.focusMins + preset, sessions: p.sessions + 1, lastFocusDay: tk, streak }
      })
      setDots(d => (d + 1) % 5)
      setMode('break'); setLeft(5 * 60); setNotice('Session done 🔥 Take 5.')
    } else {
      setMode('focus'); setLeft(preset * 60); setNotice('Break over. Back to it 🎯')
    }
  }

  function pickPreset(m: number) {
    setPreset(m); setMode('focus'); setRunning(false); setLeft(m * 60); setNotice('')
  }

  const now = new Date()
  const daysTo2027 = Math.ceil((new Date('2027-01-01T00:00:00').getTime() - now.getTime()) / 864e5)
  const dateLine = now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
  const doneCount = s.todos.filter(t => t.done).length
  const pctDone = s.todos.length ? Math.round((doneCount / s.todos.length) * 100) : 0
  const blockMinsTotal = s.blocks.reduce((a, b) => a + b.mins, 0)
  const capacity = Math.min(100, Math.round((blockMinsTotal / 480) * 100))
  const goalAvg = s.goals.length ? Math.round(s.goals.reduce((a, g) => a + g.pct, 0) / s.goals.length) : 0
  const mm = String(Math.floor(left / 60)).padStart(2, '0')
  const ss = String(left % 60).padStart(2, '0')
  const total = (mode === 'focus' ? preset : 5) * 60
  const ring = 2 * Math.PI * 84
  const dow = (now.getDay() + 6) % 7 // Mon=0
  const dim = running && mode === 'focus' ? ' dimmed' : ''

  const sortedTodos = useMemo(() => {
    const w = { high: 0, med: 1, low: 2 }
    return [...s.todos].sort((a, b) => Number(a.done) - Number(b.done) || w[a.pri] - w[b.pri])
  }, [s.todos])

  const priDot = { high: '#f87171', med: '#facc15', low: '#7fc8d8' }

  return (
    <div className="min-h-screen max-w-[1440px] mx-auto px-4 sm:px-6 py-5">
      <header className="flex flex-wrap items-end justify-between gap-3 mb-5">
        <div>
          <h1 className="text-4xl sm:text-5xl font-black tracking-tight flex items-center gap-3"><span aria-hidden="true" className="inline-flex items-center justify-center w-11 h-11 sm:w-14 sm:h-14 rounded-xl text-[#efeee9] text-2xl sm:text-3xl shadow-[4px_4px_0_rgba(139,92,246,0.35)]" style={{ background: SUN }}>K</span>LIQX</h1>
          <p className="text-white/60 font-semibold mt-1">Plan your day in tiles. 🎯</p>
        </div>
        <div className="text-right">
          <p className="font-bold">{dateLine}</p>
          <p className="text-sm text-white/50">⏰ {daysTo2027} days to 2027</p>
        </div>
      </header>

      <main className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Pomodoro hero */}
        <section className={`${tile} md:col-span-2 md:row-span-2 flex flex-col items-center justify-center text-center`}
          style={running && mode === 'focus' ? { boxShadow: `0 0 0 2px ${SUN}, 0 0 44px rgba(139,92,246,.38)` } : undefined}>
          <p className={h}>{mode === 'focus' ? '🍅 Pomodoro' : '☕ Break'} {running && mode === 'focus' ? '· 🟣 KLIQX MODE' : ''}</p>
          <input value={s.focusTask} onChange={e => setS(p => ({ ...p, focusTask: e.target.value }))}
            placeholder="What are you focusing on?" aria-label="Focus task"
            className="mt-3 w-full max-w-sm bg-transparent text-center text-lg font-bold placeholder:text-white/30 border-b border-white/15 focus:border-[#8b5cf6] outline-none py-1" />
          <div className="relative my-4">
            <svg width="210" height="210" viewBox="0 0 210 210" className="-rotate-90">
              <circle cx="105" cy="105" r="84" fill="none" stroke="rgba(255,255,255,.1)" strokeWidth="12" />
              <circle cx="105" cy="105" r="84" fill="none" stroke={mode === 'focus' ? SUN : '#7fc8d8'} strokeWidth="12"
                strokeLinecap="round" strokeDasharray={ring} strokeDashoffset={ring * (1 - left / total)} />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center text-5xl font-black tabular-nums">{mm}:{ss}</div>
          </div>
          <div className="flex gap-2 mb-3" role="group" aria-label="Session length">
            {[15, 25, 45].map(m => (
              <button key={m} onClick={() => pickPreset(m)}
                className="px-4 py-2 rounded-full font-extrabold min-h-[44px]"
                style={preset === m && mode === 'focus' ? { background: SUN, color: '#efeee9' } : { background: 'rgba(255,255,255,.08)' }}>
                {m}m
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 flex-wrap justify-center">
            <button onClick={() => { setLeft(0); finish() }} className="px-4 py-2.5 rounded-full bg-white/10 font-bold min-h-[44px]">Finish</button>
            <button onClick={() => setRunning(r => !r)}
              className="px-7 py-2.5 rounded-full font-black text-lg min-h-[48px]" style={{ background: SUN, color: '#efeee9' }}>
              {running ? '⏸ Pause' : mode === 'focus' ? '🎯 Start focus' : '☕ Start break'}
            </button>
            <button onClick={() => { setRunning(false); setMode('focus'); setLeft(preset * 60) }}
              className="px-4 py-2.5 rounded-full bg-white/10 font-bold min-h-[44px]">Reset</button>
          </div>
          <p className="mt-3 text-white/50 text-sm" aria-label={`${dots} of 4 sessions`}>
            {[0, 1, 2, 3].map(i => <span key={i} style={{ color: i < dots ? SUN : 'rgba(255,255,255,.25)' }}>● </span>)}
            <span className="ml-1">4 = long break · Space = start/pause</span>
          </p>
          {notice && <p className="mt-2 font-bold" style={{ color: SUN }}>{notice}</p>}
        </section>

        {/* To-do */}
        <section className={`${tile} md:col-span-2 md:row-span-2${dim}`}>
          <p className={h}>✅ To-do · {doneCount}/{s.todos.length} done</p>
          <form className="flex gap-2 mt-3" onSubmit={e => {
            e.preventDefault(); if (!todoText.trim()) return
            setS(p => ({ ...p, todos: [...p.todos, { id: uid(), text: todoText.trim(), done: false, pri }] })); setTodoText('')
          }}>
            <input value={todoText} onChange={e => setTodoText(e.target.value)} placeholder="Add a task…" aria-label="New task" className={input} />
            <select value={pri} onChange={e => setPri(e.target.value as Todo['pri'])} aria-label="Priority"
              className="bg-black/50 border border-white/15 rounded-xl px-2 text-base min-h-[44px]">
              <option value="high">🔴</option><option value="med">🟡</option><option value="low">🔵</option>
            </select>
            <button className="px-4 rounded-xl font-black min-h-[44px]" style={{ background: SUN, color: '#efeee9' }}>Add</button>
          </form>
          <ul className="mt-3 space-y-1.5 max-h-[330px] overflow-auto pr-1">
            {sortedTodos.map(t => (
              <li key={t.id} className="flex items-center gap-2.5 bg-black/40 rounded-xl px-3 py-2">
                <button aria-label={t.done ? 'Mark not done' : 'Mark done'}
                  onClick={() => setS(p => ({ ...p, todos: p.todos.map(x => x.id === t.id ? { ...x, done: !x.done } : x) }))}
                  className="w-7 h-7 shrink-0 rounded-lg border-2 font-black flex items-center justify-center"
                  style={t.done ? { background: SUN, borderColor: SUN, color: '#efeee9' } : { borderColor: 'rgba(255,255,255,.35)' }}>
                  {t.done ? '✓' : ''}
                </button>
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: priDot[t.pri] }} />
                <span className={`flex-1 font-semibold break-words ${t.done ? 'line-through text-white/40' : ''}`}>{t.text}</span>
                <button title="Send to timer 🎯" aria-label={`Focus on ${t.text}`}
                  onClick={() => setS(p => ({ ...p, focusTask: t.text }))}
                  className="px-2 py-1.5 rounded-lg bg-white/10 min-h-[36px]">🎯</button>
                <button aria-label={`Delete ${t.text}`}
                  onClick={() => setS(p => ({ ...p, todos: p.todos.filter(x => x.id !== t.id) }))}
                  className="px-2 py-1.5 rounded-lg bg-white/10 min-h-[36px]">✕</button>
              </li>
            ))}
            {!s.todos.length && <li className="text-white/40 font-semibold py-4 text-center">Nothing here. Add one thing. 👆</li>}
          </ul>
        </section>

        {/* Stats */}
        {[
          { label: '🔥 Focus minutes', value: String(s.focusMins) },
          { label: '✅ % done today', value: `${pctDone}%` },
          { label: '📅 Day streak', value: String(s.streak) },
          { label: '🍅 Sessions', value: String(s.sessions) },
        ].map(x => (
          <section key={x.label} className={`${tile}${dim} flex flex-col justify-center`}>
            <p className={h}>{x.label}</p>
            <p className="text-4xl font-black mt-1">{x.value}</p>
          </section>
        ))}

        {/* Time blocks */}
        <section className={`${tile} md:col-span-2${dim}`}>
          <p className={h}>🗓️ Today · time-blocks</p>
          <div className="mt-3 h-3 rounded-full bg-black/60 overflow-hidden" role="progressbar" aria-valuenow={capacity} aria-valuemin={0} aria-valuemax={100} aria-label="Day capacity">
            <div className="h-full rounded-full" style={{ width: `${capacity}%`, background: capacity > 100 ? '#f87171' : SUN }} />
          </div>
          <p className="text-xs text-white/50 mt-1.5 font-semibold">{Math.round(blockMinsTotal / 60 * 10) / 10}h blocked of 8h {capacity >= 100 ? '· day is FULL 😤' : ''}</p>
          <ul className="mt-3 space-y-1.5 max-h-[180px] overflow-auto pr-1">
            {[...s.blocks].sort((a, b) => a.time.localeCompare(b.time)).map(b => (
              <li key={b.id} className="flex items-center gap-2.5 bg-black/40 rounded-xl px-3 py-2">
                <span className="font-black tabular-nums" style={{ color: SUN }}>{b.time}</span>
                <span className="flex-1 font-semibold break-words">{b.text}</span>
                <span className="text-white/40 text-sm font-bold">{b.mins}m</span>
                <button aria-label={`Delete block ${b.text}`}
                  onClick={() => setS(p => ({ ...p, blocks: p.blocks.filter(x => x.id !== b.id) }))}
                  className="px-2 py-1.5 rounded-lg bg-white/10 min-h-[36px]">✕</button>
              </li>
            ))}
          </ul>
          <form className="flex gap-2 mt-3 flex-wrap" onSubmit={e => {
            e.preventDefault(); if (!blockText.trim()) return
            setS(p => ({ ...p, blocks: [...p.blocks, { id: uid(), time: blockTime, text: blockText.trim(), mins: blockMins }] })); setBlockText('')
          }}>
            <input type="time" value={blockTime} onChange={e => setBlockTime(e.target.value)} aria-label="Block start time"
              className="bg-black/50 border border-white/15 rounded-xl px-2.5 py-2.5 text-base min-h-[44px]" />
            <input value={blockText} onChange={e => setBlockText(e.target.value)} placeholder="Block…" aria-label="Block name" className={`${input} flex-1 min-w-[120px] w-auto`} />
            <select value={blockMins} onChange={e => setBlockMins(Number(e.target.value))} aria-label="Block length"
              className="bg-black/50 border border-white/15 rounded-xl px-2 text-base min-h-[44px]">
              {[30, 60, 90, 120].map(m => <option key={m} value={m}>{m}m</option>)}
            </select>
            <button className="px-4 rounded-xl font-black min-h-[44px]" style={{ background: SUN, color: '#efeee9' }}>Block it</button>
          </form>
        </section>

        {/* Habits */}
        <section className={`${tile} md:col-span-2${dim}`}>
          <p className={h}>🌱 Habits · this week</p>
          <div className="grid grid-cols-[1fr_repeat(7,34px)_36px] items-center gap-1 mt-3 text-center text-[11px] font-black text-white/40">
            <span className="text-left">HABIT</span>
            {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
              <span key={i} style={i === dow ? { color: SUN } : undefined}>{d}</span>
            ))}<span />
          </div>
          <ul className="space-y-1.5 mt-1 max-h-[180px] overflow-auto pr-1">
            {s.habits.map(hb => (
              <li key={hb.id} className="grid grid-cols-[1fr_repeat(7,34px)_36px] items-center gap-1 bg-black/40 rounded-xl px-2 py-1.5">
                <span className="font-semibold break-words pr-1">{hb.name}</span>
                {hb.days.map((on, i) => (
                  <button key={i} aria-label={`${hb.name} day ${i + 1} ${on ? 'done' : 'not done'}`}
                    onClick={() => setS(p => ({ ...p, habits: p.habits.map(x => x.id === hb.id ? { ...x, days: x.days.map((d, j) => j === i ? !d : d) } : x) }))}
                    className="w-[30px] h-[30px] mx-auto rounded-full border-2 font-black text-sm flex items-center justify-center"
                    style={on ? { background: SUN, borderColor: SUN, color: '#efeee9' } : { borderColor: i === dow ? SUN : 'rgba(255,255,255,.3)' }}>
                    {on ? '✓' : ''}
                  </button>
                ))}
                <button aria-label={`Delete habit ${hb.name}`}
                  onClick={() => setS(p => ({ ...p, habits: p.habits.filter(x => x.id !== hb.id) }))}
                  className="px-1.5 py-1.5 rounded-lg bg-white/10 min-h-[36px]">✕</button>
              </li>
            ))}
          </ul>
          <form className="flex gap-2 mt-3" onSubmit={e => {
            e.preventDefault(); if (!habitText.trim()) return
            setS(p => ({ ...p, habits: [...p.habits, { id: uid(), name: habitText.trim(), days: [false, false, false, false, false, false, false] }] })); setHabitText('')
          }}>
            <input value={habitText} onChange={e => setHabitText(e.target.value)} placeholder="New habit…" aria-label="New habit" className={input} />
            <button className="px-4 rounded-xl font-black min-h-[44px]" style={{ background: SUN, color: '#efeee9' }}>Add</button>
          </form>
        </section>

        {/* Goals */}
        <section className={`${tile} md:col-span-2${dim}`}>
          <div className="flex items-center gap-4">
            <div className="relative shrink-0">
              <svg width="92" height="92" viewBox="0 0 92 92" className="-rotate-90">
                <circle cx="46" cy="46" r="38" fill="none" stroke="rgba(255,255,255,.1)" strokeWidth="9" />
                <circle cx="46" cy="46" r="38" fill="none" stroke={SUN} strokeWidth="9" strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 38} strokeDashoffset={2 * Math.PI * 38 * (1 - goalAvg / 100)} />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center font-black">{goalAvg}%</div>
            </div>
            <div>
              <p className={h}>🚀 Weekly goals</p>
              <p className="text-white/50 text-sm font-semibold mt-1">Slide as you go. No lying 😤</p>
            </div>
          </div>
          <ul className="mt-3 space-y-2.5 max-h-[170px] overflow-auto pr-1">
            {s.goals.map(g => (
              <li key={g.id} className="bg-black/40 rounded-xl px-3 py-2.5">
                <div className="flex items-center gap-2">
                  <span className="flex-1 font-semibold break-words">{g.text}</span>
                  <span className="font-black" style={{ color: SUN }}>{g.pct}%</span>
                  <button aria-label={`Delete goal ${g.text}`}
                    onClick={() => setS(p => ({ ...p, goals: p.goals.filter(x => x.id !== g.id) }))}
                    className="px-2 py-1 rounded-lg bg-white/10 min-h-[32px]">✕</button>
                </div>
                <input type="range" min={0} max={100} step={5} value={g.pct} aria-label={`Progress for ${g.text}`}
                  onChange={e => setS(p => ({ ...p, goals: p.goals.map(x => x.id === g.id ? { ...x, pct: Number(e.target.value) } : x) }))}
                  className="w-full mt-1.5 accent-[#8b5cf6] min-h-[28px]" />
              </li>
            ))}
          </ul>
          <form className="flex gap-2 mt-3" onSubmit={e => {
            e.preventDefault(); if (!goalText.trim()) return
            setS(p => ({ ...p, goals: [...p.goals, { id: uid(), text: goalText.trim(), pct: 0 }] })); setGoalText('')
          }}>
            <input value={goalText} onChange={e => setGoalText(e.target.value)} placeholder="New goal…" aria-label="New goal" className={input} />
            <button className="px-4 rounded-xl font-black min-h-[44px]" style={{ background: SUN, color: '#efeee9' }}>Add</button>
          </form>
        </section>

        {/* Notes */}
        <section className={`${tile} md:col-span-2${dim}`}>
          <p className={h}>📝 Quick notes</p>
          <textarea value={s.notes} onChange={e => setS(p => ({ ...p, notes: e.target.value }))}
            placeholder="Brain dump here. It saves itself. 🧠" aria-label="Quick notes" rows={6}
            className="mt-3 w-full bg-black/50 border border-white/15 rounded-xl px-3 py-2.5 text-base placeholder:text-white/30 resize-y" />
          <p className="text-xs text-white/40 font-semibold mt-1.5">Saved on this device ✓</p>
        </section>
      </main>

      <footer className="mt-6 pb-4 text-center text-sm text-white/50 font-semibold space-y-1">
        <p>From the same creator as <a className="underline decoration-[#8b5cf6] underline-offset-4 text-white/80" href="https://yearcompleted.vercel.app">YearCompleted</a> 🎴</p>
        <p>Made by MiniFlux — <a className="underline decoration-[#8b5cf6] underline-offset-4 text-white/80" href="https://linktr.ee/MiniFlux">linktr.ee/MiniFlux</a></p>
      </footer>
    </div>
  )
}

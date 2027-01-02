import { Hono } from 'hono'

import { privateJson } from '../auth'
import { id, now } from '../db'
import type { AppContext } from '../env'
import {
  COURSE_DONE,
  PHASE3_GOAL_DAYS,
  PHASE3_MAX_MINUTES,
  PHASE3_MIN_MINUTES,
  PHASE5_GOAL_DAYS,
  QUIZ_LENGTH,
  QUIZ_PASS,
  SUMMARY_MAX_CHARS,
  SUMMARY_MIN_WORDS,
  addDays,
  dayKey,
  getCourse,
  talkRun,
  wordCount,
} from '../../shared/course'
import type { CourseQuizRecord, CourseState } from '../../shared/course'

// The comprehensible input course. One course runs on every deck, in the
// deck's language. The server owns the rules; the app shows them.
export const course = new Hono<AppContext>()

interface DeckRow {
  id: string
  title: string
  language: string
}

interface ProgressRow {
  phase: number
  started_at: number
  phase_started_at: number
  completed_at: number | null
  reset_at: number | null
  summary_text: string | null
  summary_saved_at: number | null
}

type Row = Record<string, unknown>

function ownedDeck(db: D1Database, owner: string, deckId: string) {
  // Courses in a hidden language are closed while another language is active.
  return db
    .prepare(
      `SELECT d.id, d.title, d.language FROM decks d JOIN user_settings s ON s.owner_sub = d.owner_sub WHERE d.owner_sub = ? AND d.id = ? AND d.language = s.active_language`,
    )
    .bind(owner, deckId)
    .first<DeckRow>()
}

async function ensureProgress(db: D1Database, owner: string, deckId: string, t: number): Promise<ProgressRow> {
  await db
    .prepare(`INSERT OR IGNORE INTO course_progress (owner_sub, deck_id, started_at, phase_started_at, updated_at) VALUES (?, ?, ?, ?, ?)`)
    .bind(owner, deckId, t, t, t)
    .run()
  const row = await db.prepare(`SELECT * FROM course_progress WHERE owner_sub = ? AND deck_id = ?`).bind(owner, deckId).first<Row>()
  return {
    phase: Number(row?.phase ?? 1),
    started_at: Number(row?.started_at ?? t),
    phase_started_at: Number(row?.phase_started_at ?? t),
    completed_at: row?.completed_at === null || row?.completed_at === undefined ? null : Number(row.completed_at),
    reset_at: row?.reset_at === null || row?.reset_at === undefined ? null : Number(row.reset_at),
    summary_text: (row?.summary_text as string | null | undefined) ?? null,
    summary_saved_at: row?.summary_saved_at === null || row?.summary_saved_at === undefined ? null : Number(row.summary_saved_at),
  }
}

/** The most recent day with a Phase 5 talk, read from the talk log. */
async function lastTalkDay(db: D1Database, owner: string, deckId: string): Promise<string | null> {
  const row = await db
    .prepare(`SELECT MAX(day) AS day FROM course_log WHERE owner_sub = ? AND deck_id = ? AND phase = 5 AND kind = 'talk'`)
    .bind(owner, deckId)
    .first<{ day: string | null }>()
  return row?.day ?? null
}

/**
 * Phase 5 rule: miss one day of daily talking and you go back to the start
 * of Phase 4. The Phase 4 quiz is cleared, so Phase 4 must be passed again.
 */
async function applyMissedDay(db: D1Database, owner: string, deckId: string, row: ProgressRow, t: number): Promise<boolean> {
  if (row.phase !== 5) return false
  const last = await lastTalkDay(db, owner, deckId)
  if (last === null || last >= addDays(dayKey(t), -1)) return false
  await db.batch([
    db
      .prepare(`UPDATE course_progress SET phase = 4, phase_started_at = ?, reset_at = ?, updated_at = ? WHERE owner_sub = ? AND deck_id = ?`)
      .bind(t, t, t, owner, deckId),
    db.prepare(`DELETE FROM course_log WHERE owner_sub = ? AND deck_id = ? AND phase IN (4, 5)`).bind(owner, deckId),
  ])
  row.phase = 4
  row.phase_started_at = t
  row.reset_at = t
  return true
}

async function advance(db: D1Database, owner: string, deckId: string, row: ProgressRow, phase: number, t: number) {
  await db
    .prepare(`UPDATE course_progress SET phase = ?, phase_started_at = ?, updated_at = ? WHERE owner_sub = ? AND deck_id = ?`)
    .bind(phase, t, t, owner, deckId)
    .run()
  row.phase = phase
  row.phase_started_at = t
}

async function buildState(db: D1Database, owner: string, deck: DeckRow, row: ProgressRow, t: number): Promise<CourseState> {
  const logs = await db.prepare(`SELECT * FROM course_log WHERE owner_sub = ? AND deck_id = ? ORDER BY created_at ASC`).bind(owner, deck.id).all<Row>()
  const record = (phase: number, kind: 'quiz' | 'test'): CourseQuizRecord => {
    const rows = logs.results.filter((l) => l.kind === kind && Number(l.phase) === phase)
    const scores = rows.map((l) => (Number(l.total) ? Math.round((Number(l.score) / Number(l.total)) * 100) : 0))
    return {
      attempts: rows.length,
      best: scores.length ? Math.max(...scores) : null,
      passed: rows.some((l) => Number(l.total) === QUIZ_LENGTH && Number(l.score) >= QUIZ_PASS),
    }
  }
  const repeats = [...new Set(logs.results.filter((l) => l.phase === 2 && l.kind === 'repeat').map((l) => Number(l.word_index)))].sort((a, b) => a - b)

  const watchRows = logs.results
    .filter((l) => l.phase === 3 && l.kind === 'watch' && typeof l.day === 'string')
    .map((l) => ({ day: l.day as string, minutes: Number(l.minutes ?? 0), createdAt: Number(l.created_at) }))
  const minutesByDay = new Map<string, number>()
  for (const w of watchRows) minutesByDay.set(w.day, (minutesByDay.get(w.day) ?? 0) + w.minutes)
  const watchDays = [...minutesByDay.entries()]
    .filter(([, minutes]) => minutes >= PHASE3_MIN_MINUTES)
    .map(([day]) => day)
    .sort()

  const today = dayKey(t)
  const talkDays = [...new Set(logs.results.filter((l) => l.phase === 5 && l.kind === 'talk' && typeof l.day === 'string').map((l) => l.day as string))].sort()
  const lastDay = talkDays.length ? talkDays[talkDays.length - 1] : null

  const summaryText = row.summary_text

  return {
    deckId: deck.id,
    deckTitle: deck.title,
    language: deck.language,
    phase: row.phase,
    startedAt: row.started_at,
    phaseStartedAt: row.phase_started_at,
    completedAt: row.completed_at,
    resetAt: row.reset_at,
    today,
    quiz1: record(1, 'quiz'),
    test1: record(1, 'test'),
    quiz4: record(4, 'quiz'),
    test4: record(4, 'test'),
    repeats,
    watchDays,
    watchMinutes: watchRows.reduce((n, w) => n + w.minutes, 0),
    watchLog: watchRows
      .map(({ day, minutes, createdAt }) => ({ day, minutes, createdAt }))
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, 12),
    talk: {
      days: talkRun(talkDays, today),
      lastDay,
      goal: PHASE5_GOAL_DAYS,
      checkedInToday: lastDay === today,
    },
    summary: summaryText !== null ? { text: summaryText, words: wordCount(summaryText), savedAt: row.summary_saved_at ?? t } : null,
  }
}

course.get('/:id/course', async (c) => {
  const db = c.get('db')
  const owner = c.get('user').sub
  const deckId = c.req.param('id')
  const t = now()
  const deck = await ownedDeck(db, owner, deckId)
  if (!deck) return c.json({ error: 'Not found.' }, 404)
  const row = await ensureProgress(db, owner, deckId, t)
  await applyMissedDay(db, owner, deckId, row, t)
  const state = await buildState(db, owner, deck, row, t)
  return privateJson(c, { course: state })
})

async function hasPassed(db: D1Database, owner: string, deckId: string, phase: number, kind: 'quiz' | 'test'): Promise<boolean> {
  const found = await db
    .prepare(`SELECT COUNT(*) AS n FROM course_log WHERE owner_sub = ? AND deck_id = ? AND phase = ? AND kind = ? AND total = ? AND score >= ?`)
    .bind(owner, deckId, phase, kind, QUIZ_LENGTH, QUIZ_PASS)
    .first<{ n: number }>()
  return Number(found?.n ?? 0) > 0
}

// Phase 1 and Phase 4 have two steps: a 10-question quiz and a 10-question
// typing test. Each needs 8 of 10. Both passes open the next phase.
course.post('/:id/course/quiz', async (c) => {
  const db = c.get('db')
  const owner = c.get('user').sub
  const deckId = c.req.param('id')
  const t = now()
  const input = await c.req.json<{ phase?: number; kind?: string; score?: number; total?: number }>()
  if (input.phase !== 1 && input.phase !== 4) return c.json({ error: 'Unknown quiz.' }, 400)
  const kind: 'quiz' | 'test' = input.kind === 'test' ? 'test' : 'quiz'
  const total = Number(input.total)
  const score = Number(input.score)
  if (!Number.isInteger(total) || total !== QUIZ_LENGTH || !Number.isInteger(score) || score < 0 || score > total) {
    return c.json({ error: 'The quiz result is not complete.' }, 400)
  }
  const deck = await ownedDeck(db, owner, deckId)
  if (!deck) return c.json({ error: 'Not found.' }, 404)
  const row = await ensureProgress(db, owner, deckId, t)
  if (await applyMissedDay(db, owner, deckId, row, t)) {
    return c.json({ error: 'You missed a day in Phase 5. You are back at the start of Phase 4. Start the phrase quiz again.' }, 409)
  }
  if (row.phase !== input.phase) {
    return c.json({ error: input.phase === 1 ? 'Phase 1 is already done.' : 'The phrase quiz is not open now.' }, 409)
  }
  if (kind === 'test' && !(await hasPassed(db, owner, deckId, input.phase, 'quiz'))) {
    return c.json({ error: input.phase === 1 ? 'Pass the word quiz before the typing test.' : 'Pass the phrase quiz before the typing test.' }, 409)
  }
  const passed = score >= QUIZ_PASS
  await db
    .prepare(`INSERT INTO course_log (id, owner_sub, deck_id, phase, kind, score, total, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
    .bind(id(), owner, deckId, input.phase, kind, score, total, t)
    .run()
  if (passed) {
    const other = kind === 'quiz' ? 'test' : 'quiz'
    if (await hasPassed(db, owner, deckId, input.phase, other)) {
      await advance(db, owner, deckId, row, input.phase + 1, t)
    }
  }
  const advanced = row.phase > input.phase
  const needsTest = kind === 'quiz' && passed && !advanced
  const state = await buildState(db, owner, deck, row, t)
  return privateJson(c, { passed, advanced, needsTest, course: state })
})

// Phase 2: mark words that the learner said out loud. All words = next phase.
course.post('/:id/course/repeat', async (c) => {
  const db = c.get('db')
  const owner = c.get('user').sub
  const deckId = c.req.param('id')
  const t = now()
  const input = await c.req.json<{ indices?: unknown }>()
  const deck = await ownedDeck(db, owner, deckId)
  if (!deck) return c.json({ error: 'Not found.' }, 404)
  const words = getCourse(deck.language).words
  const indices = Array.isArray(input.indices)
    ? [...new Set(input.indices.filter((n): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < words.length))]
    : []
  if (indices.length === 0) return c.json({ error: 'Choose a word to repeat.' }, 400)
  const row = await ensureProgress(db, owner, deckId, t)
  await applyMissedDay(db, owner, deckId, row, t)
  if (row.phase !== 2) return c.json({ error: 'Phase 2 is not open now.' }, 409)
  const existing = await db.prepare(`SELECT word_index FROM course_log WHERE owner_sub = ? AND deck_id = ? AND phase = 2 AND kind = 'repeat'`).bind(owner, deckId).all<{ word_index: number }>()
  const done = new Set(existing.results.map((r) => Number(r.word_index)))
  const fresh = indices.filter((i) => !done.has(i))
  if (fresh.length) {
    await db.batch(fresh.map((i) => db.prepare(`INSERT INTO course_log (id, owner_sub, deck_id, phase, kind, word_index, created_at) VALUES (?, ?, ?, 2, 'repeat', ?, ?)`).bind(id(), owner, deckId, i, t)))
    for (const i of fresh) done.add(i)
  }
  const finished = done.size >= words.length
  if (finished) await advance(db, owner, deckId, row, 3, t)
  const state = await buildState(db, owner, deck, row, t)
  return privateJson(c, { done: finished, course: state }, 201)
})

// Phase 3: log cartoon minutes for today. Days with 10+ minutes count.
course.post('/:id/course/watch', async (c) => {
  const db = c.get('db')
  const owner = c.get('user').sub
  const deckId = c.req.param('id')
  const t = now()
  const input = await c.req.json<{ minutes?: number }>()
  const minutes = Math.round(Number(input.minutes))
  if (!Number.isFinite(minutes) || minutes < PHASE3_MIN_MINUTES || minutes > PHASE3_MAX_MINUTES) {
    return c.json({ error: `Enter ${PHASE3_MIN_MINUTES} to ${PHASE3_MAX_MINUTES} minutes.` }, 400)
  }
  const deck = await ownedDeck(db, owner, deckId)
  if (!deck) return c.json({ error: 'Not found.' }, 404)
  const row = await ensureProgress(db, owner, deckId, t)
  await applyMissedDay(db, owner, deckId, row, t)
  if (row.phase !== 3) return c.json({ error: 'Phase 3 is not open now.' }, 409)
  const today = dayKey(t)
  await db
    .prepare(`INSERT INTO course_log (id, owner_sub, deck_id, phase, kind, day, minutes, created_at) VALUES (?, ?, ?, 3, 'watch', ?, ?, ?)`)
    .bind(id(), owner, deckId, today, minutes, t)
    .run()
  const counted = await db
    .prepare(`SELECT COUNT(*) AS n FROM (SELECT day FROM course_log WHERE owner_sub = ? AND deck_id = ? AND phase = 3 AND kind = 'watch' GROUP BY day HAVING SUM(minutes) >= ?)`)
    .bind(owner, deckId, PHASE3_MIN_MINUTES)
    .first<{ n: number }>()
  const days = Number(counted?.n ?? 0)
  const finished = days >= PHASE3_GOAL_DAYS
  if (finished) await advance(db, owner, deckId, row, 4, t)
  const state = await buildState(db, owner, deck, row, t)
  return privateJson(c, { done: finished, days, course: state }, 201)
})

// Phase 5: one check-in per day for 30 days in a row. Missing a day resets
// the course to the start of Phase 4, and the reply says so with reset: true.
course.post('/:id/course/talk', async (c) => {
  const db = c.get('db')
  const owner = c.get('user').sub
  const deckId = c.req.param('id')
  const t = now()
  const deck = await ownedDeck(db, owner, deckId)
  if (!deck) return c.json({ error: 'Not found.' }, 404)
  const row = await ensureProgress(db, owner, deckId, t)
  if (await applyMissedDay(db, owner, deckId, row, t)) {
    const state = await buildState(db, owner, deck, row, t)
    return privateJson(c, { reset: true, done: false, days: 0, course: state })
  }
  if (row.phase !== 5) return c.json({ error: 'Phase 5 is not open now.' }, 409)
  const today = dayKey(t)
  const existing = await db.prepare(`SELECT day FROM course_log WHERE owner_sub = ? AND deck_id = ? AND phase = 5 AND kind = 'talk'`).bind(owner, deckId).all<{ day: string }>()
  const talkDays = existing.results.map((r) => r.day)
  if (talkDays.includes(today)) return c.json({ error: 'You already checked in today. Come back tomorrow.' }, 409)
  await db
    .prepare(`INSERT INTO course_log (id, owner_sub, deck_id, phase, kind, day, created_at) VALUES (?, ?, ?, 5, 'talk', ?, ?)`)
    .bind(id(), owner, deckId, today, t)
    .run()
  const days = talkRun([...talkDays, today], today)
  const finished = days >= PHASE5_GOAL_DAYS
  if (finished) await advance(db, owner, deckId, row, 6, t)
  const state = await buildState(db, owner, deck, row, t)
  return privateJson(c, { reset: false, done: finished, days, course: state }, 201)
})

// Phase 6: a 200-word summary of a real conversation finishes the course.
course.post('/:id/course/summary', async (c) => {
  const db = c.get('db')
  const owner = c.get('user').sub
  const deckId = c.req.param('id')
  const t = now()
  const input = await c.req.json<{ text?: string }>()
  const text = typeof input.text === 'string' ? input.text.trim() : ''
  if (text.length > SUMMARY_MAX_CHARS) return c.json({ error: `Keep the summary under ${SUMMARY_MAX_CHARS} characters.` }, 400)
  const words = wordCount(text)
  if (words < SUMMARY_MIN_WORDS) return c.json({ error: `Your summary has ${words} words. It needs at least ${SUMMARY_MIN_WORDS}.` }, 400)
  const deck = await ownedDeck(db, owner, deckId)
  if (!deck) return c.json({ error: 'Not found.' }, 404)
  const row = await ensureProgress(db, owner, deckId, t)
  await applyMissedDay(db, owner, deckId, row, t)
  if (row.phase !== 6) return c.json({ error: row.phase === COURSE_DONE ? 'You already finished this course.' : 'Phase 6 is not open now.' }, 409)
  await db.batch([
    db.prepare(`INSERT INTO course_log (id, owner_sub, deck_id, phase, kind, created_at) VALUES (?, ?, ?, 6, 'summary', ?)`).bind(id(), owner, deckId, t),
    db
      .prepare(`UPDATE course_progress SET phase = ?, phase_started_at = ?, completed_at = ?, summary_text = ?, summary_saved_at = ?, updated_at = ? WHERE owner_sub = ? AND deck_id = ?`)
      .bind(COURSE_DONE, t, t, text, t, t, owner, deckId),
  ])
  row.phase = COURSE_DONE
  row.phase_started_at = t
  row.completed_at = t
  row.summary_text = text
  row.summary_saved_at = t
  const state = await buildState(db, owner, deck, row, t)
  return privateJson(c, { course: state }, 201)
})

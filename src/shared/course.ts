// The "comprehensible input" course that runs on every language deck.
// Shared by the Worker (rules and validation) and the app (content and UI).

import { ar } from './courses/ar'
import { de } from './courses/de'
import { en } from './courses/en'
import { es } from './courses/es'
import { fr } from './courses/fr'
import { hi } from './courses/hi'
import { it } from './courses/it'
import { ja } from './courses/ja'
import { ko } from './courses/ko'
import { nl } from './courses/nl'
import { pl } from './courses/pl'
import { pt } from './courses/pt'
import { ru } from './courses/ru'
import { tr } from './courses/tr'
import { zh } from './courses/zh'

export interface CourseWord {
  /** The word in the target language, as a learner should write it. */
  term: string
  /** Short English meaning. */
  meaning: string
  /** Simple English respelling to help with pronunciation. */
  say: string
}

export interface CoursePhrase {
  term: string
  meaning: string
  say: string
}

export interface Cartoon {
  title: string
  /** One short sentence: why this show is good for beginners. */
  why: string
  /** A search page with full episodes in the target language. */
  url: string
}

export interface LanguageCourse {
  code: string
  /** Two or three sentences about the sounds of the language. */
  tip: string
  words: CourseWord[]
  phrases: CoursePhrase[]
  cartoons: Cartoon[]
}

const COURSES: Record<string, LanguageCourse> = Object.fromEntries(
  [ar, de, en, es, fr, hi, it, ja, ko, nl, pl, pt, ru, tr, zh].map((course) => [course.code, course]),
)

export const getCourse = (language: string): LanguageCourse => COURSES[language] ?? es
export const hasCourse = (language: string): boolean => Boolean(COURSES[language])

export const PHASE_COUNT = 6
/** Phase 7 means the whole course is finished. */
export const COURSE_DONE = 7

export const QUIZ_LENGTH = 10
export const QUIZ_PASS = 8
export const PHASE3_GOAL_DAYS = 30
export const PHASE3_MIN_MINUTES = 10
export const PHASE3_MAX_MINUTES = 240
export const PHASE5_GOAL_DAYS = 30
export const SUMMARY_MIN_WORDS = 200
export const SUMMARY_MAX_CHARS = 8000

export interface PhaseInfo {
  n: number
  title: string
  summary: string
  detail: string
}

export const PHASES: PhaseInfo[] = [
  {
    n: 1,
    title: 'Common words',
    summary: 'The 200 words that build the language',
    detail: 'Get the 200-word PDF handout. The quiz is online. Pass the word quiz (8 of 10) and the word typing test (8 of 10) to open Phase 2.',
  },
  {
    n: 2,
    title: 'Pronunciation',
    summary: 'Say all 200 words out loud',
    detail: 'Learn how the sounds work. Hear each of the 200 words and say it out loud. Mark each word when you have said it.',
  },
  {
    n: 3,
    title: "Children's cartoons",
    summary: 'Learn like a native speaker child',
    detail: 'Pick from 5 shows. Watch 10 minutes or more in the language on 30 different days. This phase takes the longest.',
  },
  {
    n: 4,
    title: 'Phrases',
    summary: 'Understand 30 everyday phrases',
    detail: 'Learn 30 phrases. Pass the phrase quiz (8 of 10) and the phrase typing test (8 of 10) to open Phase 5.',
  },
  {
    n: 5,
    title: 'Talk every day',
    summary: 'Make friends and talk daily',
    detail: 'Talk with someone in the language every day for 30 days in a row. Use the daily prompt. Missing one day sends you back to the start of Phase 4.',
  },
  {
    n: 6,
    title: 'Talk and write',
    summary: 'Have a talk, then tell it in 200 words',
    detail: 'Talk with someone in the language. Then write a summary of what you talked about. It must have at least 200 words.',
  },
]

/** One speaking prompt for each day of the 30-day talk phase. */
export const TALK_PROMPTS: string[] = [
  'Say hello and ask the person about their day.',
  'Talk about what you ate today.',
  'Ask what the person likes to do at the weekend.',
  'Talk about your family and ask about theirs.',
  'Describe your home and your favorite room.',
  'Talk about the weather today and your favorite season.',
  'Ask the person where they are from and what their town is like.',
  'Talk about a film or show you like.',
  'Ask what music the person listens to.',
  'Talk about your work or your school.',
  'Order a drink or a meal and talk about it.',
  'Talk about a friend and why you like them.',
  'Ask the person about their favorite food and how to cook it.',
  'Talk about what you did yesterday.',
  'Make a plan for tomorrow and say it out loud.',
  'Talk about a place you want to visit.',
  'Ask the person about their pets or a pet they want.',
  'Talk about how you get around your town.',
  'Ask the person to teach you one new word.',
  'Talk about a thing you learned this week.',
  'Describe what you see from your window.',
  'Talk about your favorite time of day and why.',
  'Role-play buying something in a shop.',
  'Ask the person for directions to a place nearby.',
  'Talk about a sport or a game you enjoy.',
  'Tell the person about your best day this month.',
  'Ask the person what they do before they sleep.',
  'Talk about a job you would like to try.',
  'Say what you are good at and what you want to learn.',
  'Thank the person and plan your next talk.',
]

export const phaseTitle = (n: number) => (n === COURSE_DONE ? 'Course complete' : (PHASES.find((p) => p.n === n)?.title ?? 'Course'))

/** Words that count toward the 200-word summary goal. */
export function wordCount(text: string): number {
  return text
    .trim()
    .split(/\s+/)
    .filter((w) => /[\p{L}\p{N}]/u.test(w)).length
}

/** UTC day key, YYYY-MM-DD. Daily phases use UTC days. */
export const dayKey = (ts: number) => new Date(ts).toISOString().slice(0, 10)

export function addDays(day: string, delta: number): string {
  const d = new Date(`${day}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + delta)
  return d.toISOString().slice(0, 10)
}

/** True when the learner missed a day in Phase 5 (last check-in is before yesterday). */
export function missedTalkDay(phase: number, talkLastDay: string | null, today: string): boolean {
  return phase === 5 && talkLastDay !== null && talkLastDay < addDays(today, -1)
}

/**
 * Phase 5 run length: how many days in a row have a talk, ending today or
 * yesterday. A gap of one full day breaks the run, so it returns 0.
 */
export function talkRun(days: string[], today: string): number {
  const set = new Set(days)
  let cursor = set.has(today) ? today : addDays(today, -1)
  if (!set.has(cursor)) return 0
  let run = 0
  while (set.has(cursor)) {
    run++
    cursor = addDays(cursor, -1)
  }
  return run
}

export interface CourseQuizRecord {
  attempts: number
  best: number | null
  passed: boolean
}

export interface CourseState {
  deckId: string
  deckTitle: string
  language: string
  /** Current phase, 1 to 6. 7 means the course is complete. */
  phase: number
  startedAt: number
  phaseStartedAt: number
  completedAt: number | null
  /** Set when a missed day in Phase 5 sent the learner back to Phase 4. */
  resetAt: number | null
  today: string
  quiz1: CourseQuizRecord
  test1: CourseQuizRecord
  quiz4: CourseQuizRecord
  test4: CourseQuizRecord
  /** Indices of the words said out loud in Phase 2. */
  repeats: number[]
  /** Days (YYYY-MM-DD) with enough cartoon minutes in Phase 3. */
  watchDays: string[]
  watchMinutes: number
  /** Every watch entry, newest first, for the Phase 3 log. */
  watchLog: { day: string; minutes: number; createdAt: number }[]
  talk: { days: number; lastDay: string | null; goal: number; checkedInToday: boolean }
  summary: { text: string; words: number; savedAt: number } | null
}

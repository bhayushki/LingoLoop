import { Check, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'

import { QUIZ_LENGTH, QUIZ_PASS } from '../../shared/course'
import { cx } from '../lib/cx'
import { SpeakButton } from './SpeakButton'
import { shuffle } from './Summary'

export interface QuizItem {
  term: string
  meaning: string
  say: string
}

export interface WrongAnswer {
  term: string
  meaning: string
  say: string
  picked: string
}

type Question = { item: QuizItem; options: string[]; answer: number }

function build(items: QuizItem[]): Question[] {
  const pool = shuffle(items)
  const chosen = pool.slice(0, Math.min(QUIZ_LENGTH, pool.length))
  return chosen.map((item) => {
    const others = pool.filter((x) => x.term !== item.term && x.meaning !== item.meaning)
    // Five options (one correct, four distractors) make the quiz harder.
    const distractors = shuffle(others).slice(0, 4).map((x) => x.meaning)
    const options = shuffle([item.meaning, ...distractors])
    return { item, options, answer: options.indexOf(item.meaning) }
  })
}

/** Translation quiz used by Phase 1 (words) and Phase 4 (phrases). */
export function CourseQuiz({
  items,
  language,
  onFinish,
}: {
  items: QuizItem[]
  language: string
  onFinish: (score: number, total: number, wrong: WrongAnswer[]) => void
}) {
  const questions = useMemo(() => build(items), [items])
  const [index, setIndex] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const wrongRef = useRef<WrongAnswer[]>([])
  const reported = useRef(false)
  const question = questions[index]
  const done = index >= questions.length

  function pick(option: number) {
    if (picked !== null || !question) return
    setPicked(option)
    const correct = option === question.answer
    if (correct) setScore((s) => s + 1)
    else wrongRef.current.push({ term: question.item.term, meaning: question.item.meaning, say: question.item.say, picked: question.options[option] ?? '' })
    window.setTimeout(
      () => {
        setPicked(null)
        setIndex((i) => i + 1)
      },
      correct ? 750 : 1600,
    )
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const n = Number(e.key)
      if (n >= 1 && n <= 5 && (!question || picked === null)) pick(n - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  useEffect(() => {
    if (done && !reported.current) {
      reported.current = true
      onFinish(score, questions.length, [...wrongRef.current])
    }
  }, [done, score, questions.length, onFinish])

  if (done || !question) {
    return (
      <div className="flex min-h-[220px] items-center justify-center rounded-[22px] bg-surface-2 p-8 text-center text-[14px] text-muted">
        Checking your answers…
      </div>
    )
  }

  return (
    <div>
      <div className="flex items-center justify-between text-[12.5px] font-medium text-faint">
        <span>
          Question {index + 1} of {questions.length}
        </span>
        <span>
          {score} correct · {QUIZ_PASS} to pass
        </span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-[3px] bg-raised">
        <div className="h-full rounded-[3px] bg-accent shadow-[0_0_12px_rgb(200_16_46/0.6)] transition-[width] duration-300" style={{ width: `${(index / questions.length) * 100}%` }} />
      </div>

      <div className="mt-4 flex min-h-[180px] flex-col items-center justify-center rounded-[22px] bg-surface-2 px-6 py-8 text-center">
        <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
          <p className="text-balance font-display text-[30px] font-bold tracking-tight sm:text-[38px]">{question.item.term}</p>
          <SpeakButton text={question.item.term} lang={language} />
        </div>
        <p className="mt-2 text-[13px] text-muted">Choose the correct English meaning. Five choices, no hint.</p>
      </div>

      <p className="mt-4 text-[13.5px] font-medium text-muted">Choose the meaning</p>
      <div className="mt-2 grid gap-2.5 sm:grid-cols-2">
        {question.options.map((option, i) => {
          const isAnswer = i === question.answer
          const isPicked = picked === i
          const state = picked === null ? 'idle' : isAnswer ? 'correct' : isPicked ? 'wrong' : 'dim'
          return (
            <button
              key={`${option}-${i}`}
              type="button"
              onClick={() => pick(i)}
              disabled={picked !== null}
              className={cx(
                'flex min-h-[64px] items-center gap-3 rounded-[18px] border-2 bg-surface px-4 py-3 text-left text-[15px] leading-snug shadow-card transition-[border-color,background-color,transform,opacity] duration-200',
                state === 'idle' && 'border-transparent hover:border-accent/50 hover:bg-accent-soft/40 active:scale-[0.99]',
                state === 'correct' && 'border-success bg-success-soft',
                state === 'wrong' && 'border-danger bg-danger-soft',
                state === 'dim' && 'border-transparent opacity-50',
              )}
            >
              <span
                className={cx(
                  'grid size-7 shrink-0 place-items-center rounded-[9px] text-[12.5px] font-semibold',
                  state === 'correct' ? 'bg-success text-success-ink' : state === 'wrong' ? 'bg-danger text-danger-ink' : 'bg-surface-2 text-muted',
                )}
              >
                {state === 'correct' ? <Check className="size-4" /> : state === 'wrong' ? <X className="size-4" /> : i + 1}
              </span>
              <span className="flex-1">{option}</span>
            </button>
          )
        })}
      </div>
      <p className="mt-3 text-center text-[12.5px] text-faint">Press 1 to 5 to answer</p>
    </div>
  )
}

function cleanAnswer(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[¿?¡!.,;:()"'’]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function answerForms(meaning: string): string[] {
  const forms = new Set<string>()
  const add = (value: string) => {
    const base = cleanAnswer(value)
    if (!base) return
    forms.add(base)
    if (base.startsWith('to ')) forms.add(base.slice(3))
  }
  add(meaning)
  add(meaning.replace(/\([^)]*\)/g, ''))
  for (const part of meaning.split(/[,/]/)) {
    add(part)
    add(part.replace(/\([^)]*\)/g, ''))
  }
  return [...forms]
}

/** Typing test: write the meaning without choices. Ten questions, eight to pass. */
export function CourseTypingTest({
  items,
  language,
  onFinish,
}: {
  items: QuizItem[]
  language: string
  onFinish: (score: number, total: number, wrong: WrongAnswer[]) => void
}) {
  const questions = useMemo(() => shuffle(items).slice(0, Math.min(QUIZ_LENGTH, items.length)), [items])
  const [index, setIndex] = useState(0)
  const [answer, setAnswer] = useState('')
  const [checked, setChecked] = useState<boolean | null>(null)
  const [score, setScore] = useState(0)
  const wrongRef = useRef<WrongAnswer[]>([])
  const reported = useRef(false)
  const question = questions[index]
  const done = index >= questions.length

  useEffect(() => {
    if (done && !reported.current) {
      reported.current = true
      onFinish(score, questions.length, [...wrongRef.current])
    }
  }, [done, score, questions.length, onFinish])

  function check(e: FormEvent) {
    e.preventDefault()
    if (!question || checked !== null) return
    const value = answer.trim()
    if (!cleanAnswer(value)) return
    const correct = answerForms(question.meaning).includes(cleanAnswer(value))
    setChecked(correct)
    if (correct) setScore((s) => s + 1)
    else wrongRef.current.push({ term: question.term, meaning: question.meaning, say: question.say, picked: value || '(no answer)' })
  }

  function next() {
    setAnswer('')
    setChecked(null)
    setIndex((i) => i + 1)
  }

  if (done || !question) {
    return (
      <div className="flex min-h-[220px] items-center justify-center rounded-[22px] bg-surface-2 p-8 text-center text-[14px] text-muted">
        Checking your answers…
      </div>
    )
  }

  return (
    <div>
      <div className="flex items-center justify-between text-[12.5px] font-medium text-faint">
        <span>
          Question {index + 1} of {questions.length}
        </span>
        <span>
          {score} correct · {QUIZ_PASS} to pass
        </span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-[3px] bg-raised">
        <div className="h-full rounded-[3px] bg-accent transition-[width] duration-300" style={{ width: `${(index / questions.length) * 100}%` }} />
      </div>

      <form onSubmit={check} className="mt-4">
        <div className="flex min-h-[160px] flex-col items-center justify-center rounded-[22px] bg-surface-2 px-6 py-8 text-center">
          <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
            <p className="text-balance font-display text-[30px] font-bold tracking-tight sm:text-[38px]">{question.term}</p>
            <SpeakButton text={question.term} lang={language} />
          </div>
          <p className="mt-2 text-[13px] text-muted">Type the English meaning. No choices.</p>
        </div>

        <label htmlFor="typing-answer" className="mt-4 block text-[13.5px] font-medium text-muted">
          Your answer
        </label>
        <input
          id="typing-answer"
          autoFocus
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          disabled={checked !== null}
          placeholder="Type the meaning"
          className="mt-2 h-12 w-full rounded-control border border-line-strong bg-surface px-4 text-[16px] text-fg placeholder:text-faint focus:border-accent focus:outline-none focus:ring-[3px] focus:ring-accent/15 disabled:opacity-80"
        />

        {checked !== null && (
          <div className={cx('mt-3 rounded-[16px] border p-3.5 text-[13.5px] leading-relaxed', checked ? 'border-success/40 bg-success-soft text-fg' : 'border-danger/40 bg-danger-soft text-fg')}>
            <p className={cx('font-semibold', checked ? 'text-success' : 'text-danger')}>{checked ? 'Correct' : 'Not correct'}</p>
            <p className="mt-1">
              <span className="font-semibold">{question.term}</span> = {question.meaning}
            </p>
            <p className="mt-0.5 text-muted">
              Say it: <span className="italic">{question.say}</span>
            </p>
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {checked === null ? (
            <button
              type="submit"
              disabled={!answer.trim()}
              className="inline-flex h-10 items-center justify-center rounded-control bg-accent px-4 text-[14px] font-semibold text-on-accent transition-colors hover:bg-accent-deep disabled:pointer-events-none disabled:opacity-50"
            >
              Check answer
            </button>
          ) : (
            <button
              type="button"
              onClick={next}
              className="inline-flex h-10 items-center justify-center rounded-control bg-accent px-4 text-[14px] font-semibold text-on-accent transition-colors hover:bg-accent-deep"
            >
              {index + 1 >= questions.length ? 'Finish test' : 'Next question'}
            </button>
          )}
          <span className="text-[12.5px] text-faint">Spelling and capitals do not count.</span>
        </div>
      </form>
    </div>
  )
}

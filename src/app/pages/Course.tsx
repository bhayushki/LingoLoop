import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, ArrowRight, Check, Download, ExternalLink, Lock, MessageCircle, Pencil, Play, RotateCcw, Sparkles, Trophy } from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'

import { CourseQuiz, CourseTypingTest, type WrongAnswer } from '../components/CourseQuiz'
import { SpeakButton } from '../components/SpeakButton'
import { Badge, Button, Card, Input, Spinner, Textarea, useToast } from '../components/ui'
import { courseQuiz, courseRepeat, courseSummary, courseTalk, courseWatch, useCourse } from '../lib/api'
import { cx } from '../lib/cx'
import { shortDate } from '../lib/format'
import { downloadHandout } from '../lib/handout'
import {
  addDays,
  COURSE_DONE,
  PHASE3_GOAL_DAYS,
  PHASE3_MAX_MINUTES,
  PHASE3_MIN_MINUTES,
  PHASE_COUNT,
  PHASES,
  QUIZ_LENGTH,
  QUIZ_PASS,
  SUMMARY_MIN_WORDS,
  TALK_PROMPTS,
  getCourse,
  phaseTitle,
  wordCount,
} from '../../shared/course'
import type { CourseState, LanguageCourse } from '../../shared/course'
import { languageLabel } from '../../shared/types'

type QuizPhase = 1 | 4
type QuizKind = 'quiz' | 'test'
type QuizResult = { score: number; total: number; passed: boolean; advanced: boolean; kind: QuizKind; wrong: WrongAnswer[] }

/** Writes a fresh course state into the query cache, so every panel updates at once. */
function useCourseSetter(deckId: string) {
  const client = useQueryClient()
  return (course: CourseState) => {
    client.setQueryData(['course', deckId], { course })
  }
}

export function Course() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data, isLoading, error } = useCourse(id)
  const [quiz, setQuiz] = useState<{ phase: QuizPhase; kind: QuizKind; result?: QuizResult } | null>(null)

  if (isLoading) {
    return (
      <div className="grid min-h-[50vh] place-items-center">
        <Spinner />
      </div>
    )
  }
  if (error || !data || !id) {
    return (
      <div>
        <Link to="/" className="inline-flex h-8 items-center gap-1.5 text-[13.5px] text-muted hover:text-fg">
          <ArrowLeft className="size-4" />
          Library
        </Link>
        <p className="mt-6 text-[15px] text-muted">This course is not available. It may have been deleted.</p>
      </div>
    )
  }

  const { course: state } = data
  const content = getCourse(state.language)
  const label = languageLabel(state.language)
  const phase = state.phase
  const done = phase === COURSE_DONE

  return (
    <div>
      <Link to={`/decks/${id}`} className="inline-flex h-8 items-center gap-1.5 text-[13.5px] text-muted hover:text-fg">
        <ArrowLeft className="size-4" />
        Back to deck
      </Link>

      <header className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[11.5px] font-bold uppercase tracking-[0.16em] text-accent">Comprehensible input course</p>
          <h1 className="mt-1 font-display text-[30px] font-bold tracking-[-0.03em]">{state.deckTitle}</h1>
          <p className="mt-1 text-[14px] text-muted">
            {label} · {done ? 'All 6 phases complete' : `Phase ${phase} of ${PHASE_COUNT} · ${phaseTitle(phase)}`}
          </p>
        </div>
        <HandoutButton title={state.deckTitle} language={state.language} label={label} />
      </header>

      <PhaseStepper phase={phase} />

      {phase === 4 && state.resetAt && !state.quiz4.passed && (
        <div className="mt-5 flex gap-3 rounded-card bg-danger-soft p-4 text-[13.5px] leading-relaxed text-danger">
          <RotateCcw className="mt-0.5 size-4 shrink-0" />
          <p>
            <span className="font-semibold">You missed a day in Phase 5.</span> Your 30-day count went back to zero. Pass the phrase quiz again to restart
            Phase 5.
          </p>
        </div>
      )}

      <Card className="mt-5 p-5 sm:p-6">
        {done ? (
          <CompletePanel state={state} onDeck={() => navigate(`/decks/${id}`)} onFlashcards={() => navigate(`/decks/${id}/flashcards`)} />
        ) : quiz?.result ? (
          <QuizResultPanel
            phase={quiz.phase}
            result={quiz.result}
            onContinue={() => setQuiz(null)}
            onRetry={() => setQuiz({ phase: quiz.phase, kind: quiz.kind })}
            onStartTest={() => setQuiz({ phase: quiz.phase, kind: 'test' })}
          />
        ) : quiz ? (
          <QuizRunner
            key={`${quiz.phase}-${quiz.kind}`}
            phase={quiz.phase}
            kind={quiz.kind}
            content={content}
            state={state}
            deckId={id}
            onDone={(result) => setQuiz({ phase: quiz.phase, kind: quiz.kind, result })}
            onCancel={() => setQuiz(null)}
          />
        ) : (
          <PhaseBody phase={phase} state={state} content={content} deckId={id} label={label} onStartQuiz={(p, kind) => setQuiz({ phase: p, kind })} />
        )}
      </Card>

      <div className="mt-8 flex items-center justify-between">
        <h2 className="text-[12px] font-bold uppercase tracking-[0.16em] text-faint">All phases</h2>
        {!done && <span className="text-[13px] text-faint">Phase {phase} is open now</span>}
      </div>
      <PhaseList phase={phase} />
    </div>
  )
}

function PhaseHead({ n }: { n: number }) {
  const info = PHASES[n - 1]
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="accent">
          Phase {n} of {PHASE_COUNT}
        </Badge>
        <h2 className="text-[19px] font-semibold tracking-tight">{info.title}</h2>
      </div>
      <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">{info.detail}</p>
    </div>
  )
}

function PhaseStepper({ phase }: { phase: number }) {
  return (
    <ol className="mt-6 grid grid-cols-6 gap-1.5 sm:gap-2.5">
      {PHASES.map((p) => {
        const done = phase > p.n
        const current = phase === p.n
        return (
          <li
            key={p.n}
            className={cx(
              'rounded-[14px] px-1.5 py-2.5 text-center sm:px-3',
              current ? 'bg-accent text-on-accent shadow-[0_8px_24px_-10px_rgb(200_16_46/0.65)]' : done ? 'bg-success-soft text-success ring-1 ring-success/25' : 'bg-surface text-faint shadow-card',
            )}
          >
            <span className="flex items-center justify-center gap-1 text-[12.5px] font-semibold">
              {done ? <Check className="size-3.5" /> : p.n}
              {current && <span className="text-[11px] font-medium opacity-70">now</span>}
            </span>
            <span className="mt-0.5 hidden truncate text-[11.5px] sm:block">{p.title}</span>
          </li>
        )
      })}
    </ol>
  )
}

function PhaseList({ phase }: { phase: number }) {
  return (
    <ol className="mt-3 flex flex-col gap-2">
      {PHASES.map((p) => {
        const done = phase > p.n
        const current = phase === p.n
        return (
          <li key={p.n} className={cx('flex items-start gap-3.5 rounded-card bg-surface p-4 shadow-card', current ? 'ring-1 ring-accent/40' : !done && 'opacity-60')}>
            <span
              className={cx(
                'grid size-8 shrink-0 place-items-center rounded-[10px] text-[13px] font-semibold',
                done ? 'bg-success-soft text-success' : current ? 'bg-accent text-on-accent' : 'bg-surface-2 text-faint',
              )}
            >
              {done ? <Check className="size-4" /> : current ? p.n : <Lock className="size-3.5" />}
            </span>
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-2 text-[14.5px] font-semibold">
                {p.n}. {p.title}
                {current && <Badge tone="accent">Now</Badge>}
                {done && <Badge tone="success">Done</Badge>}
              </p>
              <p className="mt-0.5 text-[13px] text-muted">{p.summary}</p>
              <p className="mt-1 text-[12.5px] leading-relaxed text-faint">{p.detail}</p>
            </div>
          </li>
        )
      })}
    </ol>
  )
}

function HandoutButton({ title, language, label, className, variant = 'secondary' }: { title: string; language: string; label: string; className?: string; variant?: 'primary' | 'secondary' }) {
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  async function download() {
    if (busy) return
    setBusy(true)
    try {
      await downloadHandout(title, language, label)
      toast('PDF handout saved')
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not make the PDF handout.', 'danger')
    } finally {
      setBusy(false)
    }
  }
  return (
    <Button variant={variant} onClick={download} loading={busy} className={className}>
      <Download />
      Download PDF handout
    </Button>
  )
}

function PhaseBody({
  phase,
  state,
  content,
  deckId,
  label,
  onStartQuiz,
}: {
  phase: number
  state: CourseState
  content: LanguageCourse
  deckId: string
  label: string
  onStartQuiz: (phase: QuizPhase, kind: QuizKind) => void
}) {
  if (phase === 1) return <WordsPanel content={content} state={state} label={label} onStart={(kind) => onStartQuiz(1, kind)} />
  if (phase === 2) return <RepeatPanel content={content} state={state} deckId={deckId} label={label} />
  if (phase === 3) return <CartoonPanel content={content} state={state} deckId={deckId} label={label} />
  if (phase === 4) return <PhrasesPanel content={content} state={state} label={label} onStart={(kind) => onStartQuiz(4, kind)} />
  if (phase === 5) return <TalkPanel state={state} deckId={deckId} label={label} />
  return <SummaryPanel state={state} deckId={deckId} label={label} />
}

function QuizRunner({
  phase,
  kind,
  content,
  state,
  deckId,
  onDone,
  onCancel,
}: {
  phase: QuizPhase
  kind: QuizKind
  content: LanguageCourse
  state: CourseState
  deckId: string
  onDone: (result: QuizResult) => void
  onCancel: () => void
}) {
  const toast = useToast()
  const setCourse = useCourseSetter(deckId)
  const [submitting, setSubmitting] = useState(false)
  const items = phase === 1 ? content.words : content.phrases
  const submit = useMutation({
    mutationFn: (input: { score: number; total: number; wrong: WrongAnswer[] }) => courseQuiz(deckId, phase, kind, input.score, input.total),
    onSuccess: (result, input) => {
      setCourse(result.course)
      onDone({ score: input.score, total: input.total, passed: result.passed, advanced: result.advanced, kind, wrong: input.wrong })
    },
    onError: (e: Error) => {
      toast(e.message, 'danger')
      setSubmitting(false)
      onCancel()
    },
  })

  function finish(score: number, total: number, wrong: WrongAnswer[]) {
    setSubmitting(true)
    submit.mutate({ score, total, wrong })
  }

  const label = kind === 'quiz' ? (phase === 1 ? 'Word quiz' : 'Phrase quiz') : phase === 1 ? 'Word typing test' : 'Phrase typing test'
  const detail =
    kind === 'quiz'
      ? phase === 1
        ? 'Choose the English meaning of each word. Five choices, no hint.'
        : 'Choose the English meaning of each phrase. Five choices, no hint.'
      : phase === 1
        ? 'Type the English meaning of each word. No choices.'
        : 'Type the English meaning of each phrase. No choices.'

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-[18px] font-semibold tracking-tight">{label}</h2>
          <p className="text-[13px] text-muted">{detail}</p>
        </div>
        <Button variant="ghost" size="sm" onClick={onCancel} disabled={submitting}>
          Close
        </Button>
      </div>
      <div className="mt-5">
        {submitting ? (
          <div className="flex min-h-[220px] flex-col items-center justify-center gap-3 rounded-[22px] bg-surface-2 p-8 text-center">
            <Spinner />
            <p className="text-[14px] text-muted">Checking your answers…</p>
          </div>
        ) : kind === 'quiz' ? (
          <CourseQuiz items={items} language={state.language} onFinish={finish} />
        ) : (
          <CourseTypingTest items={items} language={state.language} onFinish={finish} />
        )}
      </div>
    </div>
  )
}

function QuizResultPanel({
  phase,
  result,
  onContinue,
  onRetry,
  onStartTest,
}: {
  phase: QuizPhase
  result: QuizResult
  onContinue: () => void
  onRetry: () => void
  onStartTest: () => void
}) {
  const next = phase + 1
  const needsTest = result.passed && !result.advanced && result.kind === 'quiz'
  const testName = phase === 1 ? 'word typing test' : 'phrase typing test'
  const title = result.passed ? (needsTest ? 'Quiz passed' : `Phase ${phase} complete`) : 'Not quite yet'
  return (
    <div className="mx-auto max-w-[560px] py-2">
      <div className="flex flex-col items-center text-center">
        <span className={cx('round grid size-14 place-items-center rounded-full', result.passed ? 'bg-success text-success-ink' : 'bg-danger text-danger-ink')}>
          {result.passed ? <Check className="size-7" /> : <RotateCcw className="size-6" />}
        </span>
        <h2 className="mt-4 text-[24px] font-bold tracking-tight">{title}</h2>
        <p className="mt-2 text-[14.5px] leading-relaxed text-muted">
          You got {result.score} of {result.total} correct.{' '}
          {result.passed
            ? needsTest
              ? `Next: pass the ${testName} (${QUIZ_PASS} of ${QUIZ_LENGTH}) to open Phase ${next}.`
              : `Phase ${next} is open now.`
            : `You need ${QUIZ_PASS} of ${QUIZ_LENGTH} to pass. Read the ${phase === 1 ? 'handout' : 'phrases'} again, then try once more.`}
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          {!result.passed && (
            <Button onClick={onRetry}>
              <RotateCcw /> Try again
            </Button>
          )}
          {needsTest && (
            <Button variant="primary" onClick={onStartTest}>
              Start {testName} <ArrowRight />
            </Button>
          )}
          {result.passed && !needsTest && (
            <Button variant="primary" onClick={onContinue}>
              Continue <ArrowRight />
            </Button>
          )}
          {!result.passed && (
            <Button variant="ghost" onClick={onContinue}>
              Back to Phase {phase}
            </Button>
          )}
        </div>
      </div>

      <div className="mt-6 rounded-[18px] bg-surface-2 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-[14.5px] font-semibold">Correction report</h3>
          <span className="text-[12.5px] text-faint">
            {result.wrong.length === 0 ? 'No wrong answers' : `${result.wrong.length} to correct`}
          </span>
        </div>
        {result.wrong.length === 0 ? (
          <p className="mt-2 text-[13.5px] leading-relaxed text-muted">Perfect score. You made no mistakes. Keep going.</p>
        ) : (
          <ul className="mt-3 grid gap-2">
            {result.wrong.map((item, i) => (
              <li key={`${item.term}-${i}`} className="rounded-[14px] border border-line bg-surface p-3.5 text-left">
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                  <p className="text-[15px] font-semibold">{item.term}</p>
                  <span className="text-[12.5px] italic text-faint">{item.say}</span>
                </div>
                <p className="mt-1.5 text-[13.5px] leading-relaxed">
                  <span className="text-muted">Your answer: </span>
                  <span className="text-danger">{item.picked || '(no answer)'}</span>
                </p>
                <p className="mt-0.5 text-[13.5px] leading-relaxed">
                  <span className="text-muted">Correct answer: </span>
                  <span className="font-semibold text-success">{item.meaning}</span>
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

function WordsPanel({ content, state, label, onStart }: { content: LanguageCourse; state: CourseState; label: string; onStart: (kind: QuizKind) => void }) {
  const quiz = state.quiz1
  const test = state.test1
  return (
    <div>
      <PhaseHead n={1} />
      <div className="mt-5 grid gap-4">
        <div className="rounded-[18px] bg-surface-2 p-4 sm:p-5">
          <p className="flex items-center gap-2 text-[15px] font-semibold">
            <span className="grid size-7 shrink-0 place-items-center rounded-[8px] bg-accent text-[12.5px] font-bold text-on-accent">1</span>
            Get the handout
          </p>
          <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
            The PDF has all {content.words.length} most common words of {label}. Each word has an English meaning and a pronunciation guide. The handout
            has a LingoLoop watermark and no quiz. The quiz is online and comes with a correction report. Print it or keep it on your phone.
          </p>
          <HandoutButton title={state.deckTitle} language={state.language} label={label} variant="primary" className="mt-3" />
        </div>
        <div className={cx('rounded-[18px] border p-4 sm:p-5', quiz.passed ? 'border-success/30 bg-success-soft/40' : 'border-line')}>
          <p className="flex items-center gap-2 text-[15px] font-semibold">
            <span className={cx('grid size-7 shrink-0 place-items-center rounded-[8px] text-[12.5px] font-bold', quiz.passed ? 'bg-success text-success-ink' : 'bg-accent text-on-accent')}>
              {quiz.passed ? <Check className="size-4" /> : '2'}
            </span>
            Pass the word quiz
            {quiz.passed && <Badge tone="success">Passed</Badge>}
          </p>
          <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
            Read a word and choose its meaning from five choices. The quiz has {QUIZ_LENGTH} questions. Get {QUIZ_PASS} right to unlock the typing test.
            {quiz.attempts > 0 && ` Best so far: ${quiz.best}% in ${quiz.attempts} ${quiz.attempts === 1 ? 'try' : 'tries'}.`}
          </p>
          {!quiz.passed && (
            <Button variant="primary" className="mt-3" onClick={() => onStart('quiz')}>
              <Play /> Start word quiz
            </Button>
          )}
        </div>
        <div className={cx('rounded-[18px] border p-4 sm:p-5', !quiz.passed && 'opacity-60')}>
          <p className="flex items-center gap-2 text-[15px] font-semibold">
            <span className="grid size-7 shrink-0 place-items-center rounded-[8px] bg-accent text-[12.5px] font-bold text-on-accent">3</span>
            Pass the word typing test
          </p>
          <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
            Type the English meaning with no choices. The test has {QUIZ_LENGTH} questions. Get {QUIZ_PASS} right to open Phase 2. You need both the quiz
            and the typing test to move on.
            {test.attempts > 0 && ` Best so far: ${test.best}% in ${test.attempts} ${test.attempts === 1 ? 'try' : 'tries'}.`}
          </p>
          <Button variant="primary" className="mt-3" onClick={() => onStart('test')} disabled={!quiz.passed}>
            <Play /> {quiz.passed ? 'Start typing test' : 'Pass the word quiz first'}
          </Button>
        </div>
      </div>
    </div>
  )
}

function PhrasesPanel({ content, state, label, onStart }: { content: LanguageCourse; state: CourseState; label: string; onStart: (kind: QuizKind) => void }) {
  const quiz = state.quiz4
  const test = state.test4
  return (
    <div>
      <PhaseHead n={4} />
      <p className="mt-3 text-[13.5px] leading-relaxed text-muted">
        You know the words. Now learn {content.phrases.length} everyday phrases in {label}: greetings, questions and ways to ask for help. Play each
        phrase, say it out loud and read the meaning.
      </p>
      <ul className="mt-4 grid gap-2 sm:grid-cols-2">
        {content.phrases.map((phrase) => (
          <li key={phrase.term} className="flex items-start gap-2 rounded-[16px] border border-line bg-surface p-3.5">
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-semibold leading-snug">{phrase.term}</p>
              <p className="mt-0.5 text-[13px] leading-snug text-muted">
                <span className="italic">{phrase.say}</span> · {phrase.meaning}
              </p>
            </div>
            <SpeakButton text={phrase.term} lang={state.language} />
          </li>
        ))}
      </ul>
      <div className={cx('mt-5 rounded-[18px] border p-4 sm:p-5', quiz.passed ? 'border-success/30 bg-success-soft/40' : 'border-line')}>
        <p className="flex items-center gap-2 text-[15px] font-semibold">
          Pass the phrase quiz
          {quiz.passed && <Badge tone="success">Passed</Badge>}
        </p>
        <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
          Choose the meaning from five choices. The quiz has {QUIZ_LENGTH} questions. Get {QUIZ_PASS} right to unlock the typing test.
          {quiz.attempts > 0 && ` Best so far: ${quiz.best}% in ${quiz.attempts} ${quiz.attempts === 1 ? 'try' : 'tries'}.`}
        </p>
        {!quiz.passed && (
          <Button variant="primary" className="mt-3" onClick={() => onStart('quiz')}>
            <Play /> Start phrase quiz
          </Button>
        )}
      </div>
      <div className={cx('mt-4 rounded-[18px] border border-line p-4 sm:p-5', !quiz.passed && 'opacity-60')}>
        <p className="text-[15px] font-semibold">Pass the phrase typing test</p>
        <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
          Type the English meaning with no choices. The test has {QUIZ_LENGTH} questions. Get {QUIZ_PASS} right. You need both the quiz and the typing test
          to open Phase 5.
          {test.attempts > 0 && ` Best so far: ${test.best}% in ${test.attempts} ${test.attempts === 1 ? 'try' : 'tries'}.`}
        </p>
        <Button variant="primary" className="mt-3" onClick={() => onStart('test')} disabled={!quiz.passed}>
          <Play /> {quiz.passed ? 'Start typing test' : 'Pass the phrase quiz first'}
        </Button>
      </div>
    </div>
  )
}

function RepeatPanel({ content, state, deckId, label }: { content: LanguageCourse; state: CourseState; deckId: string; label: string }) {
  const setCourse = useCourseSetter(deckId)
  const toast = useToast()
  const [pending, setPending] = useState<Set<number>>(new Set())
  const said = useMemo(() => new Set(state.repeats), [state.repeats])
  const total = content.words.length
  const repeat = useMutation({
    mutationFn: (index: number) => courseRepeat(deckId, [index]),
    onSuccess: (result) => {
      setCourse(result.course)
      if (result.done) toast('Phase 2 complete. Phase 3 is open!')
    },
    onError: (e: Error) => toast(e.message, 'danger'),
  })

  function mark(index: number) {
    if (said.has(index) || pending.has(index)) return
    setPending((p) => new Set(p).add(index))
    repeat.mutate(index, {
      onSettled: () =>
        setPending((p) => {
          const next = new Set(p)
          next.delete(index)
          return next
        }),
    })
  }

  const percent = total ? Math.round((said.size / total) * 100) : 0
  return (
    <div>
      <PhaseHead n={2} />
      <div className="mt-4 rounded-[18px] bg-accent-soft p-4 text-[13.5px] leading-relaxed text-fg">
        <p className="font-semibold text-accent">How {label} sounds</p>
        <p className="mt-1">{content.tip}</p>
      </div>

      <div className="mt-4 flex items-center justify-between text-[13px]">
        <span className="font-medium">
          {said.size} of {total} words said out loud
        </span>
        <span className="tabular-nums text-faint">{percent}%</span>
      </div>
      <div className="mt-1.5 h-2 overflow-hidden rounded-[4px] bg-raised">
        <div className="h-full rounded-[4px] bg-accent transition-[width] duration-500" style={{ width: `${percent}%` }} />
      </div>
      <p className="mt-3 text-[13px] text-muted">For each word: play the sound, say the word out loud, then mark it. Say every word at least once.</p>

      <ul className="mt-3 flex flex-col gap-2">
        {content.words.map((word, i) => {
          const done = said.has(i)
          return (
            <li
              key={word.term}
              className={cx('flex items-center gap-3 rounded-[16px] border px-3 py-2.5', done ? 'border-success/30 bg-success-soft/60' : 'border-line bg-surface')}
            >
              <span className="w-6 shrink-0 text-center text-[12px] font-semibold tabular-nums text-faint">{i + 1}</span>
              <div className="min-w-0 flex-1">
                <p className="text-[16px] font-semibold leading-snug">{word.term}</p>
                <p className="mt-0.5 text-[13px] leading-snug text-muted">
                  <span className="italic">{word.say}</span> · {word.meaning}
                </p>
              </div>
              <SpeakButton text={word.term} lang={state.language} />
              <Button
                size="sm"
                variant={done ? 'secondary' : 'primary'}
                disabled={done}
                loading={pending.has(i)}
                onClick={() => mark(i)}
                className="min-w-[96px]"
              >
                {done ? (
                  <>
                    <Check /> Said
                  </>
                ) : (
                  'I said it'
                )}
              </Button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function CartoonPanel({ content, state, deckId, label }: { content: LanguageCourse; state: CourseState; deckId: string; label: string }) {
  const setCourse = useCourseSetter(deckId)
  const toast = useToast()
  const [minutes, setMinutes] = useState('15')
  const log = useMutation({
    mutationFn: (value: number) => courseWatch(deckId, value),
    onSuccess: (result) => {
      setCourse(result.course)
      toast(result.done ? 'Phase 3 complete. Phase 4 is open!' : 'Watching logged')
    },
    onError: (e: Error) => toast(e.message, 'danger'),
  })
  const watchedToday = state.watchLog.filter((entry) => entry.day === state.today).reduce((sum, entry) => sum + entry.minutes, 0)
  const days = state.watchDays.length

  function submit(e: FormEvent) {
    e.preventDefault()
    const value = Math.round(Number(minutes))
    if (!Number.isFinite(value) || value < PHASE3_MIN_MINUTES || value > PHASE3_MAX_MINUTES) {
      toast(`Enter ${PHASE3_MIN_MINUTES} to ${PHASE3_MAX_MINUTES} minutes.`, 'danger')
      return
    }
    log.mutate(value)
  }

  return (
    <div>
      <PhaseHead n={3} />
      <div className="mt-4 rounded-[18px] bg-surface-2 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[14px] font-semibold">
            {days} of {PHASE3_GOAL_DAYS} practice days
          </p>
          <span className="text-[13px] text-muted">{state.watchMinutes} minutes watched</span>
        </div>
        <div className="mt-3 grid grid-cols-10 gap-1.5">
          {Array.from({ length: PHASE3_GOAL_DAYS }).map((_, i) => (
            <span key={i} title={`Practice day ${i + 1}`} className={cx('h-5 rounded-[6px]', i < days ? 'bg-accent' : 'bg-raised')} />
          ))}
        </div>
        <p className="mt-2.5 text-[12.5px] text-muted">Watch 10 minutes or more on 30 different days. Each filled box is one day with 10 minutes or more.</p>
      </div>

      <h3 className="mt-5 text-[14px] font-semibold">Watch in {label}</h3>
      <p className="mt-1 text-[13px] leading-relaxed text-muted">
        This is how native children learn. Do not study every word. Listen, watch and repeat what you catch.
      </p>
      <ul className="mt-3 grid gap-2">
        {content.cartoons.map((cartoon) => (
          <li key={cartoon.title}>
            <a
              href={cartoon.url}
              target="_blank"
              rel="noreferrer"
              className="group flex items-center gap-3 rounded-[16px] border border-line bg-surface p-3.5 transition-colors hover:border-accent/50 hover:bg-accent-soft/30"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-[12px] bg-warning-soft text-warning">
                <Play className="size-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5 text-[14.5px] font-semibold">
                  {cartoon.title} <ExternalLink className="size-3.5 shrink-0 text-faint" />
                </span>
                <span className="mt-0.5 block text-[13px] text-muted">{cartoon.why}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>

      <form onSubmit={submit} className="mt-5 rounded-[18px] border border-line p-4 sm:p-5">
        <p className="text-[14px] font-semibold">Log today&apos;s watching</p>
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <Input
            type="number"
            inputMode="numeric"
            min={PHASE3_MIN_MINUTES}
            max={PHASE3_MAX_MINUTES}
            step={5}
            value={minutes}
            onChange={(e) => setMinutes(e.target.value)}
            aria-label="Minutes watched"
            className="h-9 w-24"
          />
          <span className="text-[13.5px] text-muted">minutes</span>
          <Button type="submit" variant="primary" loading={log.isPending}>
            Log watching
          </Button>
        </div>
        <p className="mt-2 text-[12.5px] text-faint">
          {watchedToday > 0
            ? `Today: ${watchedToday} ${watchedToday === 1 ? 'minute' : 'minutes'} logged. Today counts as a practice day.`
            : 'Minimum 10 minutes. A day counts once it has 10 minutes or more.'}
        </p>
      </form>

      {state.watchLog.length > 0 && (
        <div className="mt-5">
          <h3 className="text-[14px] font-semibold">Recent watching</h3>
          <ul className="mt-2 divide-y divide-line rounded-[16px] border border-line bg-surface">
            {state.watchLog.slice(0, 6).map((entry) => (
              <li key={`${entry.day}-${entry.createdAt}`} className="flex items-center justify-between px-4 py-2.5 text-[13.5px]">
                <span>{entry.day === state.today ? 'Today' : shortDate(entry.day)}</span>
                <span className="tabular-nums text-muted">{entry.minutes} min</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

function TalkPanel({ state, deckId, label }: { state: CourseState; deckId: string; label: string }) {
  const setCourse = useCourseSetter(deckId)
  const promptIndex = state.talk.checkedInToday ? Math.max(0, Math.min(state.talk.days - 1, TALK_PROMPTS.length - 1)) : Math.min(state.talk.days, TALK_PROMPTS.length - 1)
  const prompt = TALK_PROMPTS[promptIndex]
  const toast = useToast()
  const talk = useMutation({
    mutationFn: () => courseTalk(deckId),
    onSuccess: (result) => {
      setCourse(result.course)
      if (result.reset) toast('You missed a day. You are back at the start of Phase 4.', 'danger')
      else toast(result.done ? 'Phase 5 complete. Phase 6 is open!' : `Day ${result.days} done. Come back tomorrow.`)
    },
    onError: (e: Error) => toast(e.message, 'danger'),
  })
  const { days, goal, checkedInToday, lastDay } = state.talk
  const lastLabel = lastDay === state.today ? 'today' : lastDay === addDays(state.today, -1) ? 'yesterday' : lastDay ? shortDate(lastDay) : ''

  return (
    <div>
      <PhaseHead n={5} />
      <div className="mt-4 flex gap-3 rounded-[18px] bg-danger-soft p-4 text-[13.5px] leading-relaxed text-danger">
        <RotateCcw className="mt-0.5 size-4 shrink-0" />
        <p>
          <span className="font-semibold">Do not miss a day.</span> Talk with someone in {label} every day for {goal} days. If you miss one day, you
          go back to the start of Phase 4 and must pass the phrase quiz again. Your count goes back to zero.
        </p>
      </div>

      <div className="mt-4 rounded-[18px] border border-accent/25 bg-accent-soft p-4 sm:p-5">
        <p className="text-[11.5px] font-bold uppercase tracking-[0.14em] text-accent">Day {promptIndex + 1} prompt</p>
        <p className="mt-1.5 text-[15px] font-semibold leading-snug">{prompt}</p>
        <p className="mt-1 text-[13px] text-muted">Use this prompt in your talk today. Then check in below.</p>
      </div>

      <div className="mt-4 rounded-[18px] bg-surface-2 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[14px] font-semibold">
            {days} of {goal} days in a row
          </p>
          <span className="text-[13px] text-muted">{checkedInToday ? 'Checked in today' : lastDay ? `Last talk: ${lastLabel}` : 'Not started yet'}</span>
        </div>
        <div className="mt-3 grid grid-cols-10 gap-1.5">
          {Array.from({ length: goal }).map((_, i) => (
            <span
              key={i}
              title={`Day ${i + 1}`}
              className={cx(
                'grid h-6 place-items-center rounded-[7px] text-[10.5px] font-semibold tabular-nums',
                i < days ? 'bg-success text-success-ink' : i === days ? 'bg-surface text-accent shadow-card ring-1 ring-accent/40' : 'bg-raised text-faint',
              )}
            >
              {i + 1}
            </span>
          ))}
        </div>
        <p className="mt-2.5 text-[12.5px] text-muted">
          {lastDay
            ? checkedInToday
              ? 'You talked today. Come back tomorrow for the next day.'
              : 'Talk today to keep your streak alive.'
            : 'Your 30 days start on the day of your first talk.'}
        </p>
      </div>

      <div className="mt-4">
        <Button variant="primary" className="h-11 px-5 text-[14.5px]" disabled={checkedInToday} loading={talk.isPending} onClick={() => talk.mutate()}>
          {checkedInToday ? (
            <>
              <Check /> Checked in today
            </>
          ) : (
            <>
              <MessageCircle /> I talked to someone today
            </>
          )}
        </Button>
        <p className="mt-2 text-[13px] leading-relaxed text-muted">
          Talk about anything: your day, food, music, the cartoons. Five minutes is enough. Make a friend and meet them again tomorrow.
        </p>
      </div>
    </div>
  )
}

function SummaryPanel({ state, deckId, label }: { state: CourseState; deckId: string; label: string }) {
  const setCourse = useCourseSetter(deckId)
  const toast = useToast()
  const [text, setText] = useState(state.summary?.text ?? '')
  const [error, setError] = useState('')
  const words = useMemo(() => wordCount(text), [text])
  const submit = useMutation({
    mutationFn: () => courseSummary(deckId, text),
    onSuccess: (result) => {
      setCourse(result.course)
      toast('Course complete!')
    },
    onError: (e: Error) => {
      setError(e.message)
      toast(e.message, 'danger')
    },
  })
  const enough = words >= SUMMARY_MIN_WORDS

  function finish(e: FormEvent) {
    e.preventDefault()
    if (!enough) return
    setError('')
    submit.mutate()
  }

  return (
    <div>
      <PhaseHead n={6} />
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-[18px] bg-surface-2 p-4">
          <p className="text-[14px] font-semibold">1. Have a talk</p>
          <p className="mt-1 text-[13px] leading-relaxed text-muted">
            Talk with someone in {label}. Ask about their day, their family, their food. Listen and answer.
          </p>
        </div>
        <div className="rounded-[18px] bg-surface-2 p-4">
          <p className="text-[14px] font-semibold">2. Write the summary</p>
          <p className="mt-1 text-[13px] leading-relaxed text-muted">
            Write what you talked about, in your own words. It must have at least {SUMMARY_MIN_WORDS} words.
          </p>
        </div>
      </div>

      <form onSubmit={finish} className="mt-4">
        <div className="flex items-center justify-between">
          <label htmlFor="course-summary" className="text-[14px] font-semibold">
            Your summary
          </label>
          <span className={cx('text-[13px] font-medium tabular-nums', enough ? 'text-success' : 'text-muted')}>
            {words} / {SUMMARY_MIN_WORDS} words
          </span>
        </div>
        <Textarea
          id="course-summary"
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            if (error) setError('')
          }}
          placeholder="Today I talked with my new friend..."
          className="mt-2 min-h-[240px] text-[14.5px] leading-relaxed"
        />
        <div className="mt-2 h-2 overflow-hidden rounded-[4px] bg-raised">
          <div
            className={cx('h-full rounded-[4px] transition-[width] duration-300', enough ? 'bg-success' : 'bg-accent')}
            style={{ width: `${Math.min(100, (words / SUMMARY_MIN_WORDS) * 100)}%` }}
          />
        </div>
        {error && <p className="mt-2 text-[13px] text-danger">{error}</p>}
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button variant="primary" type="submit" className="h-11 px-5 text-[14.5px]" disabled={!enough} loading={submit.isPending}>
            <Pencil /> Finish the course
          </Button>
          {!enough && (
            <span className="text-[13px] text-faint">
              Write {SUMMARY_MIN_WORDS - words} more {SUMMARY_MIN_WORDS - words === 1 ? 'word' : 'words'}.
            </span>
          )}
        </div>
      </form>
    </div>
  )
}

function CompletePanel({ state, onDeck, onFlashcards }: { state: CourseState; onDeck: () => void; onFlashcards: () => void }) {
  const label = languageLabel(state.language)
  return (
    <div className="mx-auto max-w-[560px] text-center">
      <span className="mx-auto grid size-16 place-items-center rounded-full bg-warning-soft text-warning">
        <Trophy className="size-8" />
      </span>
      <h2 className="mt-4 text-[26px] font-bold tracking-tight">Course complete</h2>
      <p className="mt-2 text-[14.5px] leading-relaxed text-muted">
        You finished all six phases of the comprehensible input course in {label}: words, pronunciation, cartoons, phrases, 30 days of talks and your
        summary.
      </p>
      {state.summary && (
        <div className="mt-5 rounded-[18px] bg-surface-2 p-4 text-left">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[13px] font-semibold">Your summary</p>
            <span className="text-[12.5px] text-faint">
              {state.summary.words} words · {shortDate(state.summary.savedAt)}
            </span>
          </div>
          <p className="scrollbar-thin mt-2 max-h-56 overflow-y-auto whitespace-pre-wrap text-[13.5px] leading-relaxed text-muted">{state.summary.text}</p>
        </div>
      )}
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        <Button onClick={onDeck}>Back to deck</Button>
        <Button variant="primary" onClick={onFlashcards}>
          <Sparkles /> Practice with flashcards
        </Button>
      </div>
    </div>
  )
}

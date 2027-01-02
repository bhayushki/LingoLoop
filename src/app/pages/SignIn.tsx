import { motion } from 'motion/react'
import { ArrowRight, Database, Flame, Sparkles } from 'lucide-react'

import { BRAND, LANGUAGES } from '../../shared/types'
import { Logo } from '../components/Logo'
import { ThemeToggle } from '../components/ThemeToggle'

const steps = ['Words', 'Sound', 'Cartoons', 'Phrases', 'Talks', 'Summary']

export function SignIn() {
  const returnTo = encodeURIComponent(`${window.location.pathname}${window.location.search}`)
  // Freebuff sign-in refuses to load inside a frame, so open it in a full tab when embedded.
  let embedded = false
  try {
    embedded = window.top !== window.self
  } catch {
    embedded = true
  }
  return (
    <div className="flex min-h-screen flex-col">
      <header className="mx-auto flex h-16 w-full max-w-[1120px] items-center justify-between px-5 sm:px-8">
        <Logo />
        <ThemeToggle />
      </header>
      <main className="mx-auto grid w-full max-w-[1120px] flex-1 items-center gap-12 px-5 pb-16 sm:px-8 lg:grid-cols-[1.05fr_1fr]">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }} className="max-w-xl">
          <span className="inline-flex items-center gap-2 rounded-[10px] bg-accent-soft px-3 py-1.5 text-[11.5px] font-bold uppercase tracking-[0.16em] text-accent ring-1 ring-accent/25">
            <Sparkles className="size-3.5" />
            Six-phase course · {LANGUAGES.length} languages
          </span>
          <h1 className="mt-5 text-balance font-display text-[44px] font-bold leading-[0.98] tracking-[-0.04em] sm:text-[62px]">
            Learn a language <span className="text-accent">the way you learn to talk.</span>
          </h1>
          <p className="mt-5 max-w-md text-[16px] leading-relaxed text-muted">
            Start with the 200 words people use most. Then cartoons, real phrases and 30 days of real talks. Your progress is saved on your account.
          </p>
          <a
            href={`/auth/freebuff/signin?returnTo=${returnTo}`}
            target={embedded ? '_blank' : undefined}
            rel={embedded ? 'noopener noreferrer' : undefined}
            className="mt-8 inline-flex h-13 items-center gap-2.5 rounded-control bg-accent px-5 text-[15px] font-bold text-on-accent shadow-[0_14px_40px_-14px_rgb(200_16_46/0.7)] transition-[background-color,transform] hover:-translate-y-0.5 hover:bg-accent-deep"
          >
            <span className="grid size-5 place-items-center rounded-[6px] bg-accent-ink text-[11px] font-bold text-accent">F</span>
            Sign in with Freebuff
            <ArrowRight className="size-4" />
          </a>
          <p className="mt-4 text-[13px] text-faint">Uses your Freebuff account. No new password to remember.</p>

          <ol className="mt-9 flex flex-wrap gap-1.5">
            {steps.map((step, i) => (
              <li key={step} className="inline-flex items-center gap-1.5 rounded-[9px] border border-line bg-surface/80 px-2.5 py-1.5 text-[12px] font-semibold text-muted">
                <span className="font-display text-[11px] font-bold tabular-nums text-accent">0{i + 1}</span>
                {step}
              </li>
            ))}
          </ol>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
          className="relative mx-auto hidden w-full max-w-[460px] lg:block"
          aria-hidden
        >
          <div className="absolute -inset-8 rounded-full bg-accent/10 blur-3xl" />
          <div className="relative rotate-[-2deg] rounded-card border border-accent/25 bg-hero p-5 shadow-float">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 rounded-[9px] bg-accent-soft px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-accent">
                Phase 1 · Word quiz
              </span>
              <span className="text-[12px] font-semibold tabular-nums text-faint">03 / 10</span>
            </div>
            <div className="mt-4 rounded-[14px] bg-surface-2 p-5 text-center">
              <p className="font-display text-[38px] font-bold tracking-tight">la cuenta</p>
              <p className="mt-1 text-[13px] text-muted">
                Say it: <span className="italic">la KWEN-ta</span>
              </p>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 text-[13px] font-medium">
              <div className="flex items-center gap-2 rounded-[11px] border-2 border-success bg-success-soft px-3 py-2.5 text-success">
                <span className="grid size-5 shrink-0 place-items-center rounded-[6px] bg-success text-[11px] font-bold text-success-ink">✓</span>
                the bill
              </div>
              <div className="flex items-center gap-2 rounded-[11px] border-2 border-transparent bg-surface px-3 py-2.5 text-muted">
                <span className="grid size-5 shrink-0 place-items-center rounded-[6px] bg-surface-2 text-[11px] font-bold">2</span>
                the garden
              </div>
              <div className="flex items-center gap-2 rounded-[11px] border-2 border-transparent bg-surface px-3 py-2.5 text-muted">
                <span className="grid size-5 shrink-0 place-items-center rounded-[6px] bg-surface-2 text-[11px] font-bold">3</span>
                the kitchen
              </div>
              <div className="flex items-center gap-2 rounded-[11px] border-2 border-transparent bg-surface px-3 py-2.5 text-muted">
                <span className="grid size-5 shrink-0 place-items-center rounded-[6px] bg-surface-2 text-[11px] font-bold">4</span>
                the window
              </div>
            </div>
          </div>

          <div className="absolute -right-5 -top-5 rotate-[4deg] rounded-[13px] border border-warning/30 bg-surface px-3.5 py-2.5 shadow-pop">
            <p className="flex items-center gap-1.5 text-[13px] font-bold text-warning">
              <Flame className="size-4" />
              30-day talk streak
            </p>
            <div className="mt-2 flex gap-1">
              {Array.from({ length: 10 }).map((_, i) => (
                <span key={i} className={i < 7 ? 'h-2 w-2.5 rounded-[3px] bg-accent' : 'h-2 w-2.5 rounded-[3px] bg-raised'} />
              ))}
            </div>
          </div>
          <div className="absolute -bottom-5 -left-5 -rotate-[3deg] rounded-[13px] border border-line-strong bg-surface px-3.5 py-2.5 shadow-pop">
            <p className="text-[12.5px] font-semibold">200 core words · 30 phrases</p>
            <p className="mt-0.5 text-[11.5px] text-faint">Free PDF handout inside</p>
          </div>
        </motion.div>
      </main>
      <footer className="mx-auto w-full max-w-[1120px] px-5 pb-8 text-[12.5px] text-faint sm:px-8">
        {BRAND} · Speak it for real.
      </footer>
    </div>
  )
}

export function SetupNeeded({ message }: { message: string }) {
  return (
    <div className="grid min-h-screen place-items-center p-6">
      <div className="max-w-md text-center">
        <div className="mx-auto grid size-12 place-items-center rounded-card bg-surface-2 text-muted">
          <Database className="size-5" />
        </div>
        <h1 className="mt-4 text-[22px] font-bold tracking-tight">Almost there</h1>
        <p className="mt-2 text-[14px] leading-relaxed text-muted">{message}</p>
        <p className="mt-4 text-[13px] text-faint">In Freebuff, ask the agent to add D1 storage named DB and connect your GitHub repository for card images, then deploy again.</p>
      </div>
    </div>
  )
}

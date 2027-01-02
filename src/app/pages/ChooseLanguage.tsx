import { ArrowRight, Sparkles } from 'lucide-react'
import { useState } from 'react'

import { Logo } from '../components/Logo'
import { ThemeToggle } from '../components/ThemeToggle'
import { Spinner } from '../components/ui'
import { api, useApiMutation } from '../lib/api'
import { LANGUAGES } from '../../shared/types'

// Shown after sign in until the learner picks the one language to study now.
export function ChooseLanguage() {
  const [pending, setPending] = useState<string | null>(null)
  const choose = useApiMutation(
    (language: string) => api<{ ok: true; activeLanguage: string }>('/account/language', { method: 'POST', json: { language } }),
    ['me', 'decks', 'stats'],
  )

  return (
    <div className="flex min-h-screen flex-col">
      <header className="mx-auto flex h-16 w-full max-w-[1120px] items-center justify-between px-5 sm:px-8">
        <Logo />
        <ThemeToggle />
      </header>
      <main className="mx-auto w-full max-w-[920px] flex-1 px-5 pb-16 sm:px-8">
        <span className="inline-flex items-center gap-2 rounded-[10px] bg-accent-soft px-3 py-1.5 text-[11.5px] font-bold uppercase tracking-[0.16em] text-accent ring-1 ring-accent/25">
          <Sparkles className="size-3.5" />
          One language at a time
        </span>
        <h1 className="mt-5 text-balance font-display text-[38px] font-bold leading-[1] tracking-[-0.04em] sm:text-[50px]">Which language do you want to learn?</h1>
        <p className="mt-4 max-w-lg text-[15.5px] leading-relaxed text-muted">
          Pick one to start. You get a starter deck in that language and a full six-phase course. You learn one language at a time. If you switch later, your old decks stay safe and hidden until you come back.
        </p>

        <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {LANGUAGES.map((l) => (
            <button
              key={l.code}
              type="button"
              disabled={choose.isPending}
              onClick={() => {
                setPending(l.code)
                choose.mutate(l.code)
              }}
              className="group flex items-center gap-3 rounded-card border border-line bg-surface p-4 text-left shadow-card transition-[border-color,box-shadow,transform] hover:-translate-y-0.5 hover:border-accent/50 hover:shadow-pop disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15.5px] font-semibold">{l.label}</span>
                <span className="block truncate text-[12.5px] text-muted">{l.native}</span>
              </span>
              {pending === l.code && choose.isPending ? <Spinner /> : <ArrowRight className="size-4 shrink-0 text-faint transition-colors group-hover:text-accent" />}
            </button>
          ))}
        </div>
        {choose.error && <p className="mt-4 text-[13px] text-danger">{choose.error.message}</p>}
      </main>
    </div>
  )
}

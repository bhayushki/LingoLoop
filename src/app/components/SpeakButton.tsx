import { Volume2 } from 'lucide-react'

import { cx } from '../lib/cx'
import { speak, speechSupported } from '../lib/speech'

/**
 * Plays the pronunciation of a word or phrase in the deck language.
 * Use `inline` when the button sits inside another button or link.
 */
export function SpeakButton({ text, lang, inline, className }: { text: string; lang: string; inline?: boolean; className?: string }) {
  if (!speechSupported()) return null
  const play = () => speak(text, lang)
  const classes = cx('grid size-9 shrink-0 place-items-center rounded-tile text-faint transition-colors hover:bg-surface-2 hover:text-fg', className)
  if (inline) {
    return (
      <span
        role="button"
        tabIndex={0}
        aria-label="Hear pronunciation"
        title="Hear pronunciation"
        onClick={(e) => {
          e.stopPropagation()
          play()
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            e.stopPropagation()
            play()
          }
        }}
        className={classes}
      >
        <Volume2 className="size-4" />
      </span>
    )
  }
  return (
    <button type="button" aria-label="Hear pronunciation" title="Hear pronunciation" onClick={play} className={classes}>
      <Volume2 className="size-4" />
    </button>
  )
}

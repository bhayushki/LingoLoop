import { Link } from 'react-router'

import { BRAND } from '../../shared/types'
import { cx } from '../lib/cx'

/** Geometric loop mark. Shape matches public/favicon.svg and the PDF handout. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={cx('size-8 shrink-0', className)} aria-hidden focusable="false">
      <defs>
        <linearGradient id="ll-logo-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#d01a30" />
          <stop offset="1" stopColor="#8c0a1b" />
        </linearGradient>
      </defs>
      <rect width="48" height="48" rx="13" fill="url(#ll-logo-bg)" />
      <path
        d="M13 34V20a7 7 0 0 1 7-7h5a10 10 0 0 1 0 20h-5"
        fill="none"
        stroke="#fff8f4"
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="36" cy="34" r="2.7" fill="#fff8f4" />
    </svg>
  )
}

export function Logo({ className }: { className?: string }) {
  return (
    <Link to="/" className={cx('inline-flex items-center gap-2.5 font-display text-[18px] font-bold tracking-[-0.03em]', className)} aria-label={BRAND}>
      <LogoMark />
      <span aria-hidden>
        Lingo<span className="text-accent">Loop</span>
      </span>
    </Link>
  )
}

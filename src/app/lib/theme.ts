import { useEffect, useState } from 'react'

export type Theme = 'light' | 'dark'

const KEY = 'lingoloop-theme'

function stored(): Theme | null {
  try {
    const value = window.localStorage.getItem(KEY)
    return value === 'light' || value === 'dark' ? value : null
  } catch {
    return null
  }
}

export function systemTheme(): Theme {
  return window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
}

export function applyTheme(theme: Theme) {
  const root = document.documentElement
  root.dataset.theme = theme
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
  if (meta) meta.content = theme === 'light' ? '#f7f3f0' : '#070a10'
}

/** Theme used on this device: the saved choice, or the device setting. */
export function useTheme() {
  const [theme, setTheme] = useState<Theme>(() => (typeof window === 'undefined' ? 'dark' : (stored() ?? systemTheme())))

  useEffect(() => {
    applyTheme(theme)
    if (stored()) return
    const media = window.matchMedia('(prefers-color-scheme: light)')
    const onChange = () => {
      const next = systemTheme()
      applyTheme(next)
      setTheme(next)
    }
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [theme])

  function toggle() {
    const next: Theme = theme === 'dark' ? 'light' : 'dark'
    try {
      window.localStorage.setItem(KEY, next)
    } catch {
      /* the switch still works for this visit */
    }
    applyTheme(next)
    setTheme(next)
  }

  return { theme, toggle }
}

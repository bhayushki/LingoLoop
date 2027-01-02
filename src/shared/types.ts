// Types shared by the Worker (src/worker) and the app (src/app).

export const BRAND = 'LingoLoop'

export const LANGUAGES = [
  { code: 'es-ES', label: 'Spanish', native: 'Español' },
  { code: 'fr-FR', label: 'French', native: 'Français' },
  { code: 'de-DE', label: 'German', native: 'Deutsch' },
  { code: 'it-IT', label: 'Italian', native: 'Italiano' },
  { code: 'pt-BR', label: 'Portuguese (Brazil)', native: 'Português' },
  { code: 'ja-JP', label: 'Japanese', native: '日本語' },
  { code: 'ko-KR', label: 'Korean', native: '한국어' },
  { code: 'zh-CN', label: 'Chinese (Mandarin)', native: '中文' },
  { code: 'ar-SA', label: 'Arabic', native: 'العربية' },
  { code: 'en-US', label: 'English', native: 'English' },
  { code: 'ru-RU', label: 'Russian', native: 'Русский' },
  { code: 'hi-IN', label: 'Hindi', native: 'हिन्दी' },
  { code: 'tr-TR', label: 'Turkish', native: 'Türkçe' },
  { code: 'nl-NL', label: 'Dutch', native: 'Nederlands' },
  { code: 'pl-PL', label: 'Polish', native: 'Polski' },
] as const

export type LanguageCode = (typeof LANGUAGES)[number]['code']

export const DEFAULT_LANGUAGE: LanguageCode = 'es-ES'

export const languageLabel = (code: string) => LANGUAGES.find((l) => l.code === code)?.label ?? 'Language'

export type StudyMode = 'flashcards' | 'learn' | 'match'

export interface Deck {
  id: string
  title: string
  description: string | null
  hue: number
  language: string
  cardCount: number
  mastered: number
  mastery: number
  dueCount: number
  lastStudiedAt: number | null
  createdAt: number
  updatedAt: number
}

export interface Card {
  id: string
  deckId: string
  term: string
  definition: string
  hasImage: boolean
  position: number
  progress: { correct: number; incorrect: number; streak: number; mastery: number; nextDue: number | null; lastSeen: number | null }
}

export interface Session {
  id: string
  deckId: string
  deckTitle?: string
  mode: StudyMode
  score: number
  total: number
  accuracy: number
  durationMs: number
  createdAt: number
}

export interface Me {
  user: { sub: string; name?: string; email?: string; picture?: string }
  streak: number
  seeded: boolean
  /** The one language the learner studies now. null until they pick one. */
  activeLanguage: string | null
  capabilities: { database: boolean; files: boolean; auth: 'freebuff' | 'development' }
}

export interface Stats {
  streak: number
  longestStreak: number
  sessions: number
  cardsMastered: number
  cardsTotal: number
  minutes: number
  days: { date: string; sessions: number; accuracy: number | null }[]
  recent: Session[]
  decks: { id: string; title: string; hue: number; mastery: number; cardCount: number }[]
}

export interface SessionResult {
  cardId: string
  correct: boolean
}

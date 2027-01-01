import { hueFor, id } from './db'

const DAY = 86_400_000

const decks: { title: string; description: string; language: string; cards: [string, string][] }[] = [
  {
    title: 'Spanish essentials',
    description: 'The words that get you through a weekend in Madrid.',
    language: 'es-ES',
    cards: [
      ['hola', 'hello'],
      ['gracias', 'thank you'],
      ['por favor', 'please'],
      ['la cuenta', 'the bill'],
      ['¿dónde está?', 'where is?'],
      ['la estación', 'the station'],
      ['el desayuno', 'breakfast'],
      ['la cena', 'dinner'],
      ['agua', 'water'],
      ['vino tinto', 'red wine'],
      ['izquierda', 'left'],
      ['derecha', 'right'],
      ['mañana', 'tomorrow, or morning'],
      ['ahora', 'now'],
      ['lo siento', 'I am sorry'],
      ['¿cuánto cuesta?', 'how much does it cost?'],
    ],
  },
  {
    title: 'French travel basics',
    description: 'Greetings, directions and café orders for your first trip to France.',
    language: 'fr-FR',
    cards: [
      ['bonjour', 'hello, good day'],
      ['bonsoir', 'good evening'],
      ['merci beaucoup', 'thank you very much'],
      ["s'il vous plaît", 'please'],
      ["l'addition", 'the bill'],
      ['où est la gare ?', 'where is the train station?'],
      ['à gauche', 'to the left'],
      ['à droite', 'to the right'],
      ['un café', 'a coffee'],
      ["l'eau", 'water'],
      ["aujourd'hui", 'today'],
      ['demain', 'tomorrow'],
      ['je ne comprends pas', 'I do not understand'],
      ['combien ça coûte ?', 'how much does it cost?'],
    ],
  },
  {
    title: 'Japanese starter',
    description: 'Everyday words and phrases, written in kana with romaji to help you say them.',
    language: 'ja-JP',
    cards: [
      ['こんにちは (konnichiwa)', 'hello'],
      ['ありがとう (arigatō)', 'thank you'],
      ['おねがいします (onegaishimasu)', 'please'],
      ['はい (hai)', 'yes'],
      ['いいえ (iie)', 'no'],
      ['すみません (sumimasen)', 'excuse me, or sorry'],
      ['おはよう (ohayō)', 'good morning'],
      ['こんばんは (konbanwa)', 'good evening'],
      ['みず (mizu)', 'water'],
      ['ごはん (gohan)', 'rice, or a meal'],
      ['えき (eki)', 'train station'],
      ['いくらですか (ikura desu ka)', 'how much is it?'],
    ],
  },
]

export async function seedUser(db: D1Database, owner: string) {
  const t = Date.now()
  const statements: D1PreparedStatement[] = []
  const sessionDays = [0, 1, 2, 4, 5, 6, 7, 9, 12, 13]

  decks.forEach((deck, di) => {
    const deckId = id()
    const lastStudied = di === 0 ? t - 3 * 3_600_000 : di === 1 ? t - 1.2 * DAY : t - 6 * DAY
    statements.push(
      db
        .prepare(`INSERT INTO decks (id, owner_sub, title, description, hue, language, last_studied_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .bind(deckId, owner, deck.title, deck.description, hueFor(deck.title), deck.language, lastStudied, t - (20 - di * 4) * DAY, lastStudied),
    )
    deck.cards.forEach(([term, definition], ci) => {
      const cardId = id()
      statements.push(
        db
          .prepare(`INSERT INTO cards (id, owner_sub, deck_id, term, definition, position, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`)
          .bind(cardId, owner, deckId, term, definition, ci, t - (20 - di * 4) * DAY + ci),
      )
      // Progress that looks like a few sessions have happened: early cards
      // are strong, later cards are still new.
      if (di < 2 && ci < deck.cards.length * 0.7) {
        const strength = Math.max(0, 1 - ci / deck.cards.length)
        const correct = Math.round(2 + strength * 6)
        const incorrect = Math.round((1 - strength) * 3)
        const mastery = Math.min(100, Math.round(strength * 100))
        statements.push(
          db
            .prepare(`INSERT INTO card_progress (card_id, owner_sub, deck_id, correct, incorrect, streak, mastery, next_due, last_seen) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
            .bind(cardId, owner, deckId, correct, incorrect, Math.min(correct, 4), mastery, t + (mastery >= 80 ? 3 : mastery >= 40 ? 1 : 0) * DAY, lastStudied),
        )
      }
    })
    // A short session history so stats and streaks are furnished.
    sessionDays.forEach((daysAgo, si) => {
      if ((si + di) % 3 === 2) return
      const total = 10 + ((si * 3 + di) % 6)
      const score = Math.max(4, total - ((si + di * 2) % 5))
      const modes = ['learn', 'flashcards', 'match'] as const
      statements.push(
        db
          .prepare(`INSERT INTO sessions (id, owner_sub, deck_id, mode, score, total, duration_ms, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
          .bind(id(), owner, deckId, modes[(si + di) % 3], score, total, (90 + ((si * 37) % 200)) * 1000, t - daysAgo * DAY - (di + 1) * 2 * 3_600_000),
      )
    })
  })

  statements.push(db.prepare(`UPDATE users SET seeded_at = ? WHERE owner_sub = ?`).bind(t, owner))
  for (let i = 0; i < statements.length; i += 40) await db.batch(statements.slice(i, i + 40))
}

export async function clearUser(db: D1Database, owner: string) {
  await db.batch(['course_log', 'course_progress', 'sessions', 'card_progress', 'cards', 'decks'].map((table) => db.prepare(`DELETE FROM ${table} WHERE owner_sub = ?`).bind(owner)))
  await db.prepare(`UPDATE users SET seeded_at = NULL WHERE owner_sub = ?`).bind(owner).run()
}

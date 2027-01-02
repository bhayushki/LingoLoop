// The one language a learner studies now.

/**
 * The active language of a learner. Accounts made before language choice
 * existed adopt the language of their latest deck.
 */
export async function getActiveLanguage(db: D1Database, owner: string): Promise<string | null> {
  const row = await db.prepare(`SELECT active_language FROM user_settings WHERE owner_sub = ?`).bind(owner).first<{ active_language: string | null }>()
  if (row) return row.active_language
  const deck = await db
    .prepare(`SELECT language FROM decks WHERE owner_sub = ? ORDER BY COALESCE(last_studied_at, updated_at) DESC LIMIT 1`)
    .bind(owner)
    .first<{ language: string }>()
  if (!deck) return null
  await setActiveLanguage(db, owner, deck.language)
  return deck.language
}

export async function setActiveLanguage(db: D1Database, owner: string, language: string): Promise<void> {
  await db
    .prepare(
      `INSERT INTO user_settings (owner_sub, active_language, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(owner_sub) DO UPDATE SET active_language = excluded.active_language, updated_at = excluded.updated_at`,
    )
    .bind(owner, language, Date.now())
    .run()
}

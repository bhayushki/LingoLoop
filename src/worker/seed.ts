import { hueFor, id } from './db'

const DAY = 86_400_000

interface StarterDeck {
  title: string
  description: string
  cards: [string, string][]
}

// One starter deck for every language in the app, so a learner can start with
// any language they pick.
const STARTER_DECKS: Record<string, StarterDeck> = {
  'es-ES': {
    title: 'Spanish essentials',
    description: 'The words that get you through a weekend in Madrid.',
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
  'fr-FR': {
    title: 'French travel basics',
    description: 'Greetings, directions and café orders for your first trip to France.',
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
  'de-DE': {
    title: 'German starter',
    description: 'Everyday words for your first days in a German-speaking town.',
    cards: [
      ['hallo', 'hello'],
      ['guten Morgen', 'good morning'],
      ['danke', 'thank you'],
      ['bitte', 'please'],
      ['ja', 'yes'],
      ['nein', 'no'],
      ['Entschuldigung', 'excuse me, or sorry'],
      ['Wasser', 'water'],
      ['die Rechnung', 'the bill'],
      ['wo ist der Bahnhof?', 'where is the train station?'],
      ['links', 'left'],
      ['rechts', 'right'],
      ['wie viel kostet das?', 'how much does it cost?'],
      ['ich verstehe nicht', 'I do not understand'],
    ],
  },
  'it-IT': {
    title: 'Italian starter',
    description: 'Simple words for a first trip to Italy.',
    cards: [
      ['ciao', 'hello, or bye'],
      ['buongiorno', 'good morning'],
      ['grazie', 'thank you'],
      ['per favore', 'please'],
      ['sì', 'yes'],
      ['no', 'no'],
      ['scusa', 'excuse me, or sorry'],
      ['acqua', 'water'],
      ['il conto', 'the bill'],
      ["dov'è la stazione?", 'where is the train station?'],
      ['a sinistra', 'to the left'],
      ['a destra', 'to the right'],
      ['quanto costa?', 'how much does it cost?'],
      ['non capisco', 'I do not understand'],
    ],
  },
  'pt-BR': {
    title: 'Portuguese starter',
    description: 'Everyday words for Brazil, from hello to the bill.',
    cards: [
      ['olá', 'hello'],
      ['bom dia', 'good morning'],
      ['obrigado', 'thank you (said by a man)'],
      ['obrigada', 'thank you (said by a woman)'],
      ['por favor', 'please'],
      ['sim', 'yes'],
      ['não', 'no'],
      ['com licença', 'excuse me'],
      ['água', 'water'],
      ['a conta', 'the bill'],
      ['onde fica a estação?', 'where is the train station?'],
      ['à esquerda', 'to the left'],
      ['à direita', 'to the right'],
      ['quanto custa?', 'how much does it cost?'],
      ['não entendo', 'I do not understand'],
    ],
  },
  'ja-JP': {
    title: 'Japanese starter',
    description: 'Everyday words and phrases, written in kana with romaji to help you say them.',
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
  'ko-KR': {
    title: 'Korean starter',
    description: 'Everyday words in Hangul with romanization to help you say them.',
    cards: [
      ['안녕하세요 (annyeonghaseyo)', 'hello'],
      ['감사합니다 (gamsahamnida)', 'thank you'],
      ['죄송합니다 (joesonghamnida)', 'I am sorry'],
      ['네 (ne)', 'yes'],
      ['아니요 (aniyo)', 'no'],
      ['물 (mul)', 'water'],
      ['커피 (keopi)', 'coffee'],
      ['식당 (sikdang)', 'restaurant'],
      ['화장실 (hwajangsil)', 'bathroom'],
      ['얼마예요? (eolmayeyo)', 'how much is it?'],
      ['왼쪽 (oenjjok)', 'left'],
      ['오른쪽 (oreunjjok)', 'right'],
      ['잘 모르겠어요 (jal moreugesseoyo)', 'I do not understand'],
    ],
  },
  'zh-CN': {
    title: 'Chinese starter',
    description: 'Everyday words in simplified Chinese with pinyin to help you say them.',
    cards: [
      ['你好 (nǐ hǎo)', 'hello'],
      ['谢谢 (xièxie)', 'thank you'],
      ['请 (qǐng)', 'please'],
      ['是 (shì)', 'yes, to be'],
      ['不是 (bú shì)', 'no, not'],
      ['对不起 (duìbuqǐ)', 'I am sorry'],
      ['水 (shuǐ)', 'water'],
      ['米饭 (mǐfàn)', 'rice'],
      ['多少钱？ (duōshao qián)', 'how much is it?'],
      ['火车站 (huǒchēzhàn)', 'train station'],
      ['洗手间 (xǐshǒujiān)', 'bathroom'],
      ['左边 (zuǒbian)', 'left'],
      ['右边 (yòubiān)', 'right'],
      ['我不明白 (wǒ bù míngbai)', 'I do not understand'],
    ],
  },
  'ar-SA': {
    title: 'Arabic starter',
    description: 'Everyday words in Arabic script with simple sound hints.',
    cards: [
      ['مرحبا (marhaban)', 'hello'],
      ['صباح الخير (sabah al-khayr)', 'good morning'],
      ['شكرا (shukran)', 'thank you'],
      ['من فضلك (min fadlik)', 'please'],
      ['نعم (naam)', 'yes'],
      ['لا (la)', 'no'],
      ['آسف (asif)', 'I am sorry'],
      ['ماء (ma)', 'water'],
      ['الحساب (al-hisab)', 'the bill'],
      ['أين المحطة؟ (ayna al-mahatta?)', 'where is the station?'],
      ['على اليسار (ala al-yasar)', 'to the left'],
      ['على اليمين (ala al-yamin)', 'to the right'],
      ['كم السعر؟ (kam al-sir?)', 'how much is it?'],
      ['لا أفهم (la afham)', 'I do not understand'],
    ],
  },
  'en-US': {
    title: 'English starter',
    description: 'Everyday English words and phrases, with simple meanings.',
    cards: [
      ['hello', 'a greeting when you meet someone'],
      ['please', 'a polite word when you ask for something'],
      ['thank you', 'a polite word when someone helps you'],
      ['sorry', 'a word you say when you make a mistake'],
      ['excuse me', 'a polite way to get attention'],
      ['where is...?', 'a question to ask the way to a place'],
      ['how much is it?', 'a question to ask the price'],
      ['I do not understand', 'a sentence to say you need help'],
      ['water', 'the drink we need every day'],
      ['the bill', 'the paper that shows what you must pay'],
      ['left', 'the side opposite right'],
      ['right', 'the side opposite left'],
      ['today', 'this day'],
      ['tomorrow', 'the day after today'],
    ],
  },
  'ru-RU': {
    title: 'Russian starter',
    description: 'Everyday words in Cyrillic with simple sound hints.',
    cards: [
      ['привет (privet)', 'hello (informal)'],
      ['здравствуйте (zdravstvuyte)', 'hello (formal)'],
      ['спасибо (spasibo)', 'thank you'],
      ['пожалуйста (pozhaluysta)', 'please, or you are welcome'],
      ['да (da)', 'yes'],
      ['нет (net)', 'no'],
      ['извините (izvinite)', 'excuse me, or sorry'],
      ['вода (voda)', 'water'],
      ['счёт (schyot)', 'the bill'],
      ['где вокзал? (gde vokzal?)', 'where is the train station?'],
      ['налево (nalevo)', 'to the left'],
      ['направо (napravo)', 'to the right'],
      ['сколько стоит? (skolko stoit?)', 'how much does it cost?'],
      ['я не понимаю (ya ne ponimayu)', 'I do not understand'],
    ],
  },
  'hi-IN': {
    title: 'Hindi starter',
    description: 'Everyday words in Devanagari with simple sound hints.',
    cards: [
      ['नमस्ते (namaste)', 'hello'],
      ['धन्यवाद (dhanyavaad)', 'thank you'],
      ['कृपया (kripaya)', 'please'],
      ['हाँ (haan)', 'yes'],
      ['नहीं (nahin)', 'no'],
      ['माफ़ कीजिए (maaf kijiye)', 'excuse me, or sorry'],
      ['पानी (paani)', 'water'],
      ['बिल (bil)', 'the bill'],
      ['स्टेशन कहाँ है? (station kahaan hai?)', 'where is the station?'],
      ['बाएँ (baayen)', 'left'],
      ['दाएँ (daayen)', 'right'],
      ['कितने का है? (kitne ka hai?)', 'how much is it?'],
      ['मैं समझा नहीं (main samjha nahin)', 'I do not understand (said by a man)'],
      ['मैं समझी नहीं (main samjhi nahin)', 'I do not understand (said by a woman)'],
    ],
  },
  'tr-TR': {
    title: 'Turkish starter',
    description: 'Everyday words for your first days in Turkey.',
    cards: [
      ['merhaba', 'hello'],
      ['günaydın', 'good morning'],
      ['teşekkür ederim', 'thank you'],
      ['lütfen', 'please'],
      ['evet', 'yes'],
      ['hayır', 'no'],
      ['affedersiniz', 'excuse me'],
      ['su', 'water'],
      ['hesap', 'the bill'],
      ['istasyon nerede?', 'where is the station?'],
      ['sol', 'left'],
      ['sağ', 'right'],
      ['ne kadar?', 'how much is it?'],
      ['anlamıyorum', 'I do not understand'],
    ],
  },
  'nl-NL': {
    title: 'Dutch starter',
    description: 'Everyday words for your first days in the Netherlands.',
    cards: [
      ['hallo', 'hello'],
      ['goedemorgen', 'good morning'],
      ['dank je wel', 'thank you'],
      ['alsjeblieft', 'please'],
      ['ja', 'yes'],
      ['nee', 'no'],
      ['sorry', 'sorry'],
      ['water', 'water'],
      ['de rekening', 'the bill'],
      ['waar is het station?', 'where is the train station?'],
      ['links', 'left'],
      ['rechts', 'right'],
      ['hoeveel kost het?', 'how much does it cost?'],
      ['ik begrijp het niet', 'I do not understand'],
    ],
  },
  'pl-PL': {
    title: 'Polish starter',
    description: 'Everyday words for your first days in Poland.',
    cards: [
      ['cześć', 'hello'],
      ['dzień dobry', 'good morning, good day'],
      ['dziękuję', 'thank you'],
      ['proszę', 'please'],
      ['tak', 'yes'],
      ['nie', 'no'],
      ['przepraszam', 'excuse me, or sorry'],
      ['woda', 'water'],
      ['rachunek', 'the bill'],
      ['gdzie jest dworzec?', 'where is the train station?'],
      ['w lewo', 'to the left'],
      ['w prawo', 'to the right'],
      ['ile to kosztuje?', 'how much does it cost?'],
      ['nie rozumiem', 'I do not understand'],
    ],
  },
}

async function createStarterDeck(db: D1Database, owner: string, language: string, starter: StarterDeck) {
  const t = Date.now()
  const deckId = id()
  const lastStudied = t - 3 * 3_600_000
  const statements: D1PreparedStatement[] = [
    db
      .prepare(`INSERT INTO decks (id, owner_sub, title, description, hue, language, last_studied_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .bind(deckId, owner, starter.title, starter.description, hueFor(starter.title), language, lastStudied, t - 20 * DAY, lastStudied),
  ]
  starter.cards.forEach(([term, definition], ci) => {
    const cardId = id()
    statements.push(
      db.prepare(`INSERT INTO cards (id, owner_sub, deck_id, term, definition, position, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`).bind(cardId, owner, deckId, term, definition, ci, t - 20 * DAY + ci),
    )
    // Sample progress so the starter deck does not look empty: early cards are
    // strong, later cards are still new.
    if (ci < starter.cards.length * 0.7) {
      const strength = Math.max(0, 1 - ci / starter.cards.length)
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
  const sessionDays = [0, 1, 2, 4, 5, 6, 7, 9, 12, 13]
  sessionDays.forEach((daysAgo, si) => {
    if (si % 3 === 2) return
    const total = 10 + ((si * 3) % 6)
    const score = Math.max(4, total - (si % 5))
    const modes = ['learn', 'flashcards', 'match'] as const
    statements.push(
      db
        .prepare(`INSERT INTO sessions (id, owner_sub, deck_id, mode, score, total, duration_ms, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
        .bind(id(), owner, deckId, modes[si % 3], score, total, (90 + ((si * 37) % 200)) * 1000, t - daysAgo * DAY - 2 * 3_600_000),
    )
  })
  statements.push(db.prepare(`INSERT OR IGNORE INTO starter_decks (owner_sub, language, seeded_at) VALUES (?, ?, ?)`).bind(owner, language, t))
  statements.push(db.prepare(`UPDATE users SET seeded_at = COALESCE(seeded_at, ?) WHERE owner_sub = ?`).bind(t, owner))
  for (let i = 0; i < statements.length; i += 40) await db.batch(statements.slice(i, i + 40))
}

/**
 * Gives the learner the starter deck for a language, once. An existing deck in
 * that language is kept, and a deleted starter deck is not given again.
 * Returns true when a new deck was created.
 */
export async function ensureLanguageDeck(db: D1Database, owner: string, language: string): Promise<boolean> {
  const starter = STARTER_DECKS[language]
  if (!starter) return false
  const seeded = await db.prepare(`SELECT language FROM starter_decks WHERE owner_sub = ? AND language = ?`).bind(owner, language).first()
  if (seeded) return false
  const existing = await db.prepare(`SELECT id FROM decks WHERE owner_sub = ? AND language = ? LIMIT 1`).bind(owner, language).first()
  if (existing) {
    await db.prepare(`INSERT OR IGNORE INTO starter_decks (owner_sub, language, seeded_at) VALUES (?, ?, ?)`).bind(owner, language, Date.now()).run()
    return false
  }
  await createStarterDeck(db, owner, language, starter)
  return true
}

export async function clearUser(db: D1Database, owner: string) {
  await db.batch([
    ...['course_log', 'course_progress', 'sessions', 'card_progress', 'cards', 'decks', 'starter_decks', 'user_settings'].map((table) =>
      db.prepare(`DELETE FROM ${table} WHERE owner_sub = ?`).bind(owner),
    ),
    db.prepare(`UPDATE users SET seeded_at = NULL WHERE owner_sub = ?`).bind(owner),
  ])
}

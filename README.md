# LingoLoop

A language learning app built from the Study app template. Every language deck
has a six-phase **comprehensible input course**, plus extra practice with
flashcards, multiple-choice Learn and the timed Match game. A pronunciation
button (browser speech synthesis in the deck's language) plays words and
phrases. Per-card mastery with a light spaced-repetition schedule, streaks,
and a progress page with an activity heatmap and accuracy history round it
out. Cards can carry an image. It runs on Freebuff Sites with Sign in with
Freebuff, D1 for data and a GitHub repository for images, and everything is
scoped to the signed-in user.

The product name is `BRAND` in `src/shared/types.ts`; change it once.

## The course

Each deck (any supported language) has a course at `/decks/:id/course`. The
six phases open one at a time and all progress is saved in D1:

1. **Common words.** Download the watermarked PDF handout (200 core words
   with meanings and pronunciation hints; no quiz in the handout), then pass
   the in-app word quiz (10 questions, five choices, 8 correct) and the word
   typing test (10 questions, 8 correct).
2. **Pronunciation.** Read the sound tip, play and repeat each of the 200
   words out loud, and mark each one as said.
3. **Children's cartoons.** Five shows per language with simple words. Watch
   at least 10 minutes and log the day. 30 different days finish the phase;
   it is the longest phase.
4. **Phrases.** Learn 30 everyday phrases, then pass the phrase quiz and the
   phrase typing test: 8 of 10 correct each. After every quiz or test, a
   correction report shows each wrong answer and the correct answer.
5. **Talk every day.** Check in each day for 30 days in a row. Missing one day
   sends the course back to the start of Phase 4 and clears the Phase 4 quiz,
   so it must be passed again. Days use UTC.
6. **Talk and write.** Have a real conversation, then submit a summary of at
   least 200 words. That completes the course.

The rules live in `src/worker/routes/course.ts`; the constants, types and
course content live in `src/shared/course.ts` and `src/shared/courses/*.ts`
(15 languages, 200 words, 30 phrases and 5 cartoons each). The Phase 1 handout
is drawn in the browser on canvases and packed into a real PDF by
`src/app/lib/handout.ts`, so non-Latin scripts use the device fonts.

## Run it

```sh
bun install
bun run dev        # http://localhost:5173 with local D1 (Miniflare)
bun run build      # dist/client (assets) + dist/study/index.js (Worker)
```

On localhost without a `FREEBUFF_CLIENT_ID`, the app signs you in as a local
development user so everything works before auth is provisioned. A new
account picks one language at first sign in. It gets a starter deck for that
language and some sample history. Each learner studies one language at a time;
decks in other languages stay in the account but are hidden. Settings can
switch language, restore the starter deck or clear them.

## Connect it to Freebuff

1. `sites_create`, then `sites_add_storage` for D1 named `DB`.
2. `sites_enable_auth` (pass `http://localhost:5173` as the local origin while
   developing). Copy the development variables into `.dev.vars` (see
   `.dev.vars.example`) to use real accounts locally.
3. `bun run build`, then `sites_deploy` with `deploy.json`.

### Card images on GitHub

Card images are files in one GitHub repository. R2 is not used.

1. Make a repository on GitHub with at least one commit (a README is enough),
   and note its default branch (for example `main`).
2. Make a fine-grained personal access token for that repository only, with
   **Contents: Read and write** (GitHub docs: Managing your personal access
   tokens).
3. In Freebuff, add these as Sites secrets for the site: `GITHUB_TOKEN` (the
   token), `GITHUB_REPO` (`owner/repo`) and `GITHUB_BRANCH` (for example
   `main`). Secrets are encrypted and are never in the code.
4. Deploy again. Settings shows "Card images: Connected" when the storage is
   ready. Images are saved as `cards/<cardId>/<uuid>.<ext>` through the
   GitHub Contents API (docs: https://docs.github.com/en/rest/repos/contents).

## Where things are

- `src/worker/` is the Hono API. `db.ts` owns the schema (created on first
  request) and the streak maths, `seed.ts` the sample decks, `auth.ts` the
  Freebuff integration and the loopback-only development user,
  `routes/decks.ts` decks, cards, images and session recording, `github.ts`
  the GitHub image storage, `routes/course.ts` the six-phase course,
  `routes/account.ts` the profile and stats.
- `src/app/` is the React app. `pages/Course.tsx` is the course and
  `components/CourseQuiz.tsx` its translation quiz. `pages/Flashcards.tsx`,
  `Learn.tsx` and `Match.tsx` are the extra practice modes; each ends in
  `components/Summary.tsx`, which records the session once.
  `components/ui.tsx` holds the primitives.
- `src/styles.css` holds the design tokens. Everything rounded is a squircle
  via `corner-shape`; true circles use the `round` class.

## Security notes

Every `/api/*` route requires a signed-in user and scopes queries by
`owner_sub`. Mutations must be same-origin. Images are addressed by card row,
never by repository path. Personalised responses are `Cache-Control: private, no-store`.

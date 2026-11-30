@AGENTS.md

# Orecchie

Reading list personale e sociale: libri letti, in lettura e da leggere, recensione da un minuto,
muro di copertine, calendario, sfida "Tu vs Sistema" sulle previsioni di voto e consigli sul prossimo libro.

## Regole

- Interfaccia in italiano, inglese e tedesco (`src/i18n/messages`); commit in italiano.
- Stack: Next.js 16 (App Router, `src/`), Drizzle + Neon Postgres, Better Auth (Google), Tailwind 4, Vitest,
  AI SDK 7 via Vercel AI Gateway (modello in `AI_MODEL`, default `anthropic/claude-sonnet-5.5`).
- Ogni accesso ai dati dell'utente passa da `withUser(db, userId, fn)` (`src/db/with-user.ts`):
  imposta `app.user_id` e la row-level security filtra tutto. Gli amici (amicizia accettata)
  possono leggere scaffale e recensioni, mai scriverli.
- Catalogo libri: Google Books (chiave facoltativa `GOOGLE_BOOKS_API_KEY`) con ripiego su Open Library.
  La tabella `books` è condivisa tra gli utenti (senza RLS).
- Logica pura (previsioni, gusti, sfida, onboarding) in `src/domain`, con test.
- Migrazioni: `npm run db:generate`; vengono applicate a ogni build (`scripts/migrate.mjs`).
- Test: `npm test` (PGlite in memoria, ruolo non superutente così la RLS è attiva).

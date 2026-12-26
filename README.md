# Orecchie

Reading list personale e sociale.

- **Libreria**: Letti (classifica per voto o muro di copertine), In lettura, Da leggere.
- **Recensione da un minuto**: faccina, emozioni legate al genere, voto 1–10, una frase facoltativa, data (o "senza data").
- **Tu vs Sistema**: per ogni libro da leggere il sistema prevede il voto e tu scommetti il tuo; alla fine vince chi è più vicino.
- **Aiutami a scegliere**: dalla lista Da leggere (ordinata per previsione) o libri nuovi scelti dall'AI e verificati sul catalogo.
- **Quiz iniziale**: 10 domande × 4 libri famosi, adattive; le lingue di lettura in ordine di preferenza guidano ricerca e consigli.
- **Calendario**, **I tuoi gusti**, **Amici** (richieste di amicizia, muro e classifica degli amici, cosa leggono),
  **sfondo per il telefono** con tutte le copertine.
- **Tra amici**: link d'invito, "Te lo consiglio", affinità di gusti, scommessa sul voto dell'amico. **Il tuo anno**: riepilogo da condividere come immagine.
- **Stato**: sviluppo chiuso al 26/12/2026.

## Stack

Next.js 16 · Drizzle + Neon Postgres (row-level security) · Better Auth (Google) · Tailwind 4 · AI SDK 7 via Vercel AI Gateway · Vitest.

## Variabili d'ambiente

| Nome | Obbligatoria | Note |
| --- | --- | --- |
| `DATABASE_URL` | sì | Arriva dall'integrazione Neon di Vercel. |
| `BETTER_AUTH_SECRET` | sì | Stringa casuale lunga. |
| `BETTER_AUTH_URL` | sì in produzione | Es. `https://orecchie-jtqy.vercel.app` (dev'essere l'indirizzo registrato su Google). |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | sì | Client OAuth Google; indirizzo di ritorno `${BETTER_AUTH_URL}/api/auth/callback/google`. |
| `GOOGLE_BOOKS_API_KEY` | consigliata | Senza chiave si usa solo Open Library (copertine meno belle). |
| `SMTP_USER`, `SMTP_PASS` | no | Recupero password via SMTP (default Gmail: indirizzo e "password per le app"). Facoltativi `SMTP_HOST`, `SMTP_PORT`, `MAIL_FROM`. |
| `RESEND_API_KEY`, `MAIL_FROM` | no | In alternativa a SMTP, con un dominio verificato su Resend. Senza email, "Password dimenticata?" non compare. |
| `AI_MODEL` | no | Default `anthropic/claude-sonnet-5.5`. Su Vercel l'AI Gateway si autentica da solo (OIDC); in locale serve `AI_GATEWAY_API_KEY`. |

## Sviluppo

```bash
npm install
npm run dev
npm test
```

Con `DATABASE_URL` su `localhost` l'app usa il driver `pg` invece di quello Neon. Le migrazioni girano a ogni build (`scripts/migrate.mjs`).

import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

/* ------------------------------------------------------------------ */
/* Tabelle di Better Auth (login). Non hanno row-level security:       */
/* le usa solo la libreria di autenticazione.                          */
/* ------------------------------------------------------------------ */

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  /** Nome utente per l'accesso con password (plugin username di Better Auth). */
  username: text("username").unique(),
  displayUsername: text("display_username"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  token: text("token").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
});

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/* ------------------------------------------------------------------ */
/* Catalogo libri: condiviso fra tutti gli utenti, senza RLS.          */
/* Le righe arrivano da Google Books / Open Library e restano in cache. */
/* ------------------------------------------------------------------ */

export const books = pgTable(
  "books",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** "google" | "openlibrary" | "manuale" */
    source: text("source").notNull(),
    sourceId: text("source_id").notNull(),
    title: text("title").notNull(),
    subtitle: text("subtitle"),
    authors: text("authors").array().notNull().default([]),
    /** Codice ISO 639-1 della lingua dell'edizione ("it", "en", "de"…). */
    language: text("language"),
    categories: text("categories").array().notNull().default([]),
    /** Genere normalizzato (vedi src/domain/genres.ts). */
    genre: text("genre").notNull().default("narrativa"),
    description: text("description"),
    coverUrl: text("cover_url"),
    publishedYear: integer("published_year"),
    pageCount: integer("page_count"),
    isbn13: text("isbn13"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("books_source_uq").on(t.source, t.sourceId)],
);

/** Libri del quiz iniziale già cercati nel catalogo: "christie-orient:it" → libro. */
export const seedBooks = pgTable("seed_books", {
  seedKey: text("seed_key").primaryKey(),
  bookId: uuid("book_id")
    .notNull()
    .references(() => books.id, { onDelete: "cascade" }),
});

/* ------------------------------------------------------------------ */
/* Dati degli utenti. Protetti da RLS (drizzle/0001_rls.sql).          */
/* ------------------------------------------------------------------ */

/** Profilo: impostazioni, lingue di lettura, gusti. Leggibile da tutti (serve per trovare gli amici). */
export const profiles = pgTable("profiles", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  /** Nome pubblico per farsi trovare dagli amici (es. "marco"). */
  handle: text("handle").notNull().unique(),
  displayName: text("display_name").notNull(),
  avatarUrl: text("avatar_url"),
  /** Lingua dell'interfaccia: it | en | de. */
  locale: text("locale"),
  /** Lingue in cui l'utente legge, in ordine di preferenza (ISO 639-1). */
  readingLanguages: text("reading_languages").array().notNull().default(["it"]),
  /** "amici": gli amici vedono la libreria; "privato": nessuno. */
  visibility: text("visibility").notNull().default("amici"),
  /** Risposte del quiz iniziale: chiavi dei libri scelti, scartati, già letti. */
  onboarding: jsonb("onboarding").$type<OnboardingAnswers>(),
  onboardingDoneAt: timestamp("onboarding_done_at", { withTimezone: true }),
  /** Ritratto dei gusti scritto dall'AI (cache), con la data in cui è stato scritto. */
  tasteSummary: text("taste_summary"),
  tasteSummaryAt: timestamp("taste_summary_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export interface OnboardingAnswers {
  liked: string[];
  rejected: string[];
  read: string[];
  /** Coppie già proposte, per riprendere il quiz. */
  shown: string[];
}

export const shelfStatusEnum = pgEnum("stato_libro", ["da_leggere", "in_lettura", "letto"]);

/** Lo scaffale: un libro per utente, con stato, previsioni e recensione. */
export const shelf = pgTable(
  "shelf",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    bookId: uuid("book_id")
      .notNull()
      .references(() => books.id, { onDelete: "cascade" }),
    status: shelfStatusEnum("status").notNull(),
    addedAt: timestamp("added_at", { withTimezone: true }).notNull().defaultNow(),
    startedOn: date("started_on"),
    /** Data di fine lettura. Vuota per i libri letti "prima di Orecchie". */
    finishedOn: date("finished_on"),

    /* La sfida Tu vs Sistema: le previsioni si scrivono una volta sola. */
    userPrediction: smallint("user_prediction"),
    userPredictedAt: timestamp("user_predicted_at", { withTimezone: true }),
    systemPrediction: numeric("system_prediction", { precision: 3, scale: 1, mode: "number" }),
    systemReason: jsonb("system_reason").$type<PredictionReason>(),
    systemPredictedAt: timestamp("system_predicted_at", { withTimezone: true }),

    /* Recensione da un minuto. */
    mood: smallint("mood"),
    emotions: text("emotions").array().notNull().default([]),
    score: smallint("score"),
    note: text("note"),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
  },
  (t) => [
    uniqueIndex("shelf_user_book_uq").on(t.userId, t.bookId),
    index("shelf_user_status_idx").on(t.userId, t.status),
  ],
);

/** Perché il sistema prevede quel voto (testo costruito nell'interfaccia). */
export interface PredictionReason {
  kind: "autore" | "genere" | "quiz" | "media" | "nuovo";
  genre?: string;
  author?: string;
  count?: number;
}

/** Libri consigliati ("Aiutami a scegliere"), per non riproporre quelli scartati. */
export const recommendations = pgTable(
  "recommendations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    bookId: uuid("book_id")
      .notNull()
      .references(() => books.id, { onDelete: "cascade" }),
    reason: text("reason").notNull(),
    /** "ai" | "catalogo" */
    origin: text("origin").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    dismissedAt: timestamp("dismissed_at", { withTimezone: true }),
  },
  (t) => [uniqueIndex("recommendations_user_book_uq").on(t.userId, t.bookId)],
);

export const friendshipStatusEnum = pgEnum("stato_amicizia", ["in_attesa", "accettata"]);

/** Amicizie: una richiesta da `requester` ad `addressee`, poi accettata. */
export const friendships = pgTable(
  "friendships",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    requesterId: text("requester_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    addresseeId: text("addressee_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    status: friendshipStatusEnum("status").notNull().default("in_attesa"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    acceptedAt: timestamp("accepted_at", { withTimezone: true }),
  },
  (t) => [uniqueIndex("friendships_pair_uq").on(t.requesterId, t.addresseeId)],
);

/** "Te lo consiglio": un libro mandato da un amico a un altro, con due parole. */
export const suggestions = pgTable(
  "suggestions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    fromId: text("from_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    toId: text("to_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    bookId: uuid("book_id")
      .notNull()
      .references(() => books.id, { onDelete: "cascade" }),
    message: text("message"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    dismissedAt: timestamp("dismissed_at", { withTimezone: true }),
  },
  (t) => [uniqueIndex("suggestions_uq").on(t.fromId, t.toId, t.bookId), index("suggestions_to_idx").on(t.toId)],
);

/** Scommessa sull'amico: che voto darà al libro che sta leggendo. Si scrive una volta sola. */
export const friendBets = pgTable(
  "friend_bets",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    bettorId: text("bettor_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    targetId: text("target_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    bookId: uuid("book_id")
      .notNull()
      .references(() => books.id, { onDelete: "cascade" }),
    guess: smallint("guess").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("friend_bets_uq").on(t.bettorId, t.targetId, t.bookId)],
);

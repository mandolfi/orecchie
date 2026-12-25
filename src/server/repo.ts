import "server-only";
import { and, asc, desc, eq, inArray, isNotNull, isNull, ne, or, sql } from "drizzle-orm";
import { books, friendships, profiles, recommendations, shelf, user } from "@/db/schema";
import type { UserTx } from "@/db/with-user";
import { outcome, type Outcome } from "@/domain/challenge";
import { moodFromScore } from "@/domain/emotions";
import { isGenre, type Genre } from "@/domain/genres";
import { predict, quizSignal, type RatedBook } from "@/domain/predict";
import { SEED_BY_KEY } from "@/domain/seeds";
import type { MessageKey } from "@/i18n/t";
import type { Profile } from "./profile";

/** Errore "dell'utente": la chiave del messaggio viene tradotta nell'interfaccia. */
export class UserError extends Error {
  constructor(public key: MessageKey) {
    super(key);
  }
}

export type ShelfStatus = (typeof shelf.status.enumValues)[number];
export type Book = typeof books.$inferSelect;
export type ShelfRow = typeof shelf.$inferSelect;
export type ShelfItem = ShelfRow & { book: Book };

/* ------------------------------- Profilo ------------------------------- */

export async function getProfile(tx: UserTx, userId: string): Promise<Profile | null> {
  const [p] = await tx.select().from(profiles).where(eq(profiles.userId, userId));
  return p ?? null;
}

export async function getProfileByHandle(tx: UserTx, handle: string): Promise<Profile | null> {
  const [p] = await tx.select().from(profiles).where(eq(profiles.handle, handle.toLowerCase()));
  return p ?? null;
}

export async function updateProfile(tx: UserTx, userId: string, patch: Partial<Omit<Profile, "userId" | "createdAt">>) {
  if (patch.handle) {
    const other = await getProfileByHandle(tx, patch.handle);
    if (other && other.userId !== userId) throw new UserError("errors.handleTaken");
    // Il @nome è anche il nome utente per entrare con la password: restano uguali.
    const [clash] = await tx
      .select({ id: user.id })
      .from(user)
      .where(and(eq(user.username, patch.handle), ne(user.id, userId)));
    if (clash) throw new UserError("errors.handleTaken");
    await tx
      .update(user)
      .set({ username: patch.handle, displayUsername: patch.handle })
      .where(and(eq(user.id, userId), isNotNull(user.username)));
  }
  await tx.update(profiles).set(patch).where(eq(profiles.userId, userId));
}

/* ------------------------------- Scaffale ------------------------------- */

function asItem(r: { shelf: ShelfRow; book: Book }): ShelfItem {
  return { ...r.shelf, book: r.book };
}

const ORDER: Record<ShelfStatus, ReturnType<typeof desc>[]> = {
  letto: [sql`${shelf.score} desc nulls last` as never, sql`${shelf.finishedOn} desc nulls last` as never, desc(shelf.addedAt)],
  in_lettura: [sql`${shelf.startedOn} desc nulls last` as never, desc(shelf.addedAt)],
  da_leggere: [desc(shelf.addedAt)],
};

/** I libri di uno scaffale (dell'utente o di un amico: la RLS decide cosa si vede). */
export async function listShelf(tx: UserTx, userId: string, status?: ShelfStatus): Promise<ShelfItem[]> {
  const rows = await tx
    .select({ shelf, book: books })
    .from(shelf)
    .innerJoin(books, eq(books.id, shelf.bookId))
    .where(status ? and(eq(shelf.userId, userId), eq(shelf.status, status)) : eq(shelf.userId, userId))
    .orderBy(...(status ? ORDER[status] : [desc(shelf.addedAt)]));
  return rows.map(asItem);
}

export async function getShelfItem(tx: UserTx, userId: string, id: string): Promise<ShelfItem | null> {
  const [r] = await tx
    .select({ shelf, book: books })
    .from(shelf)
    .innerJoin(books, eq(books.id, shelf.bookId))
    .where(and(eq(shelf.id, id), eq(shelf.userId, userId)));
  return r ? asItem(r) : null;
}

/** Stato dei libri nella libreria dell'utente, per segnarli nei risultati di ricerca. */
export async function shelfStatusByBook(tx: UserTx, userId: string, bookIds: readonly string[]) {
  if (bookIds.length === 0) return new Map<string, { id: string; status: ShelfStatus }>();
  const rows = await tx
    .select({ id: shelf.id, bookId: shelf.bookId, status: shelf.status })
    .from(shelf)
    .where(and(eq(shelf.userId, userId), inArray(shelf.bookId, [...bookIds])));
  return new Map(rows.map((r) => [r.bookId, { id: r.id, status: r.status }]));
}

/** Libri letti e votati: la base delle previsioni. */
export async function ratedBooks(tx: UserTx, userId: string): Promise<RatedBook[]> {
  const rows = await tx
    .select({ genre: books.genre, authors: books.authors, score: shelf.score })
    .from(shelf)
    .innerJoin(books, eq(books.id, shelf.bookId))
    .where(and(eq(shelf.userId, userId), eq(shelf.status, "letto"), isNotNull(shelf.score)));
  return rows.map((r) => ({ genre: isGenre(r.genre) ? r.genre : "narrativa", authors: r.authors, score: r.score! }));
}

export function profileQuiz(p: Profile | null) {
  return quizSignal(p?.onboarding, (k) => SEED_BY_KEY.get(k)?.genre);
}

/** Previsione "di oggi" del sistema per un libro (non salvata). */
export async function predictFor(tx: UserTx, userId: string, book: Pick<Book, "genre" | "authors">) {
  const [rated, profile] = await Promise.all([ratedBooks(tx, userId), getProfile(tx, userId)]);
  return predict({ genre: (isGenre(book.genre) ? book.genre : "narrativa") as Genre, authors: book.authors }, rated, profileQuiz(profile));
}

export interface AddOptions {
  status: ShelfStatus;
  /** Per i libri letti: data di fine (null = "prima di Orecchie"). */
  finishedOn?: string | null;
  startedOn?: string | null;
}

/** Aggiunge un libro alla libreria. Per i libri da leggere / in lettura il sistema scrive subito la sua previsione. */
export async function addToShelf(tx: UserTx, userId: string, bookId: string, opts: AddOptions, now = new Date()): Promise<ShelfRow> {
  const [book] = await tx.select().from(books).where(eq(books.id, bookId));
  if (!book) throw new UserError("errors.bookNotFound");
  const [existing] = await tx.select().from(shelf).where(and(eq(shelf.userId, userId), eq(shelf.bookId, bookId)));
  if (existing) throw new UserError("errors.alreadyOnShelf");
  const p = opts.status === "letto" ? null : await predictFor(tx, userId, book);
  const [row] = await tx
    .insert(shelf)
    .values({
      userId,
      bookId,
      status: opts.status,
      startedOn: opts.status === "in_lettura" ? (opts.startedOn ?? null) : null,
      finishedOn: opts.status === "letto" ? (opts.finishedOn ?? null) : null,
      systemPrediction: p?.value ?? null,
      systemReason: p?.reason ?? null,
      systemPredictedAt: p ? now : null,
    })
    .returning();
  return row;
}

export async function startReading(tx: UserTx, userId: string, id: string, today: string) {
  const item = await requireItem(tx, userId, id);
  if (item.status === "letto") throw new UserError("errors.alreadyRead");
  await tx.update(shelf).set({ status: "in_lettura", startedOn: item.startedOn ?? today }).where(eq(shelf.id, id));
}

export async function backToWishlist(tx: UserTx, userId: string, id: string) {
  const item = await requireItem(tx, userId, id);
  if (item.status === "letto") throw new UserError("errors.alreadyRead");
  await tx.update(shelf).set({ status: "da_leggere", startedOn: null }).where(eq(shelf.id, id));
}

/** La scommessa dell'utente: si scrive una volta sola, prima di aver finito il libro. */
export async function setUserPrediction(tx: UserTx, userId: string, id: string, value: number, now = new Date()) {
  const item = await requireItem(tx, userId, id);
  if (item.status === "letto") throw new UserError("errors.alreadyRead");
  if (item.userPrediction != null) throw new UserError("errors.predictionLocked");
  await tx.update(shelf).set({ userPrediction: value, userPredictedAt: now }).where(eq(shelf.id, id));
}

export interface Review {
  mood: number;
  emotions: string[];
  score: number;
  note: string | null;
  finishedOn: string | null;
}

/** Salva la recensione da un minuto; il libro diventa "letto". Se c'era una sfida, dice chi ha vinto. */
export async function saveReview(tx: UserTx, userId: string, id: string, r: Review, now = new Date()): Promise<{ outcome: Outcome | null }> {
  const item = await requireItem(tx, userId, id);
  await tx
    .update(shelf)
    .set({
      status: "letto",
      mood: r.mood,
      emotions: r.emotions,
      score: r.score,
      note: r.note,
      finishedOn: r.finishedOn,
      reviewedAt: now,
    })
    .where(eq(shelf.id, id));
  const bet =
    item.userPrediction != null && item.systemPrediction != null
      ? outcome({ userPrediction: item.userPrediction, systemPrediction: item.systemPrediction, score: r.score })
      : null;
  return { outcome: bet };
}

export async function removeFromShelf(tx: UserTx, userId: string, id: string) {
  await requireItem(tx, userId, id);
  await tx.delete(shelf).where(eq(shelf.id, id));
}

async function requireItem(tx: UserTx, userId: string, id: string): Promise<ShelfRow> {
  const [item] = await tx.select().from(shelf).where(and(eq(shelf.id, id), eq(shelf.userId, userId)));
  if (!item) throw new UserError("errors.bookNotFound");
  return item;
}

/** Conteggi per la testata e la home. */
export async function shelfCounts(tx: UserTx, userId: string): Promise<Record<ShelfStatus, number>> {
  const rows = await tx
    .select({ status: shelf.status, n: sql<number>`count(*)::int` })
    .from(shelf)
    .where(eq(shelf.userId, userId))
    .groupBy(shelf.status);
  const out: Record<ShelfStatus, number> = { letto: 0, in_lettura: 0, da_leggere: 0 };
  for (const r of rows) out[r.status] = r.n;
  return out;
}

/** Libri letti con entrambe le previsioni: le sfide concluse. */
export async function finishedBets(tx: UserTx, userId: string) {
  const rows = await tx
    .select({ shelf, book: books })
    .from(shelf)
    .innerJoin(books, eq(books.id, shelf.bookId))
    .where(
      and(eq(shelf.userId, userId), eq(shelf.status, "letto"), isNotNull(shelf.userPrediction), isNotNull(shelf.systemPrediction), isNotNull(shelf.score)),
    )
    .orderBy(desc(shelf.reviewedAt));
  return rows.map(asItem);
}

/** Libri non ancora letti con entrambe le previsioni: le sfide aperte. */
export async function openBets(tx: UserTx, userId: string) {
  const rows = await tx
    .select({ shelf, book: books })
    .from(shelf)
    .innerJoin(books, eq(books.id, shelf.bookId))
    .where(and(eq(shelf.userId, userId), ne(shelf.status, "letto"), isNotNull(shelf.systemPrediction)))
    .orderBy(asc(shelf.status), desc(shelf.addedAt));
  return rows.map(asItem);
}

/* ------------------------------- Consigli ------------------------------- */

export async function recommendedBookIds(tx: UserTx, userId: string) {
  const rows = await tx.select({ bookId: recommendations.bookId }).from(recommendations).where(eq(recommendations.userId, userId));
  return new Set(rows.map((r) => r.bookId));
}

export async function saveRecommendations(tx: UserTx, userId: string, recs: { bookId: string; reason: string; origin: "ai" | "catalogo" }[]) {
  if (recs.length === 0) return;
  await tx
    .insert(recommendations)
    .values(recs.map((r) => ({ userId, ...r })))
    .onConflictDoUpdate({
      target: [recommendations.userId, recommendations.bookId],
      set: { reason: sql`excluded.reason`, createdAt: sql`now()`, dismissedAt: sql`null` },
    });
}

/** Consigli ancora validi: non scartati e non già nella libreria. */
export async function activeRecommendations(tx: UserTx, userId: string) {
  const rows = await tx
    .select({ rec: recommendations, book: books })
    .from(recommendations)
    .innerJoin(books, eq(books.id, recommendations.bookId))
    .where(
      and(
        eq(recommendations.userId, userId),
        isNull(recommendations.dismissedAt),
        sql`not exists (select 1 from ${shelf} s where s.user_id = ${userId} and s.book_id = ${recommendations.bookId})`,
      ),
    )
    .orderBy(desc(recommendations.createdAt))
    .limit(12);
  return rows;
}

export async function dismissRecommendation(tx: UserTx, userId: string, bookId: string, now = new Date()) {
  await tx
    .update(recommendations)
    .set({ dismissedAt: now })
    .where(and(eq(recommendations.userId, userId), eq(recommendations.bookId, bookId)));
}

/** Titoli già noti all'utente (libreria + consigli scartati), per non riproporli. */
export async function knownTitles(tx: UserTx, userId: string) {
  const rows = await tx
    .select({ title: books.title, authors: books.authors })
    .from(books)
    .where(
      or(
        sql`${books.id} in (select book_id from ${shelf} where user_id = ${userId})`,
        sql`${books.id} in (select book_id from ${recommendations} where user_id = ${userId} and dismissed_at is not null)`,
      ),
    );
  return rows;
}

/* -------------------------------- Amici -------------------------------- */

export interface FriendRow {
  friendshipId: string;
  userId: string;
  handle: string;
  displayName: string;
  avatarUrl: string | null;
  status: "in_attesa" | "accettata";
  /** "in" = richiesta ricevuta, "out" = richiesta inviata. */
  direction: "in" | "out";
}

export async function listFriends(tx: UserTx, userId: string): Promise<FriendRow[]> {
  const rows = await tx.select().from(friendships).where(or(eq(friendships.requesterId, userId), eq(friendships.addresseeId, userId)));
  if (rows.length === 0) return [];
  const otherIds = rows.map((r) => (r.requesterId === userId ? r.addresseeId : r.requesterId));
  const people = await tx.select().from(profiles).where(inArray(profiles.userId, otherIds));
  const byId = new Map(people.map((p) => [p.userId, p]));
  return rows
    .map((r) => {
      const other = r.requesterId === userId ? r.addresseeId : r.requesterId;
      const p = byId.get(other);
      if (!p) return null;
      return {
        friendshipId: r.id,
        userId: other,
        handle: p.handle,
        displayName: p.displayName,
        avatarUrl: p.avatarUrl,
        status: r.status,
        direction: r.requesterId === userId ? ("out" as const) : ("in" as const),
      };
    })
    .filter((x): x is FriendRow => x !== null)
    .sort((a, b) => a.displayName.localeCompare(b.displayName));
}

export async function sendFriendRequest(tx: UserTx, userId: string, handle: string) {
  const other = await getProfileByHandle(tx, handle.replace(/^@/, "").trim());
  if (!other) throw new UserError("errors.userNotFound");
  if (other.userId === userId) throw new UserError("errors.selfFriend");
  const [existing] = await tx
    .select()
    .from(friendships)
    .where(
      or(
        and(eq(friendships.requesterId, userId), eq(friendships.addresseeId, other.userId)),
        and(eq(friendships.requesterId, other.userId), eq(friendships.addresseeId, userId)),
      ),
    );
  if (existing) {
    // L'altro mi aveva già chiesto l'amicizia: la richiesta incrociata vale come accettazione.
    if (existing.status === "in_attesa" && existing.addresseeId === userId) {
      await acceptFriend(tx, userId, existing.id);
      return;
    }
    throw new UserError("errors.alreadyFriends");
  }
  await tx.insert(friendships).values({ requesterId: userId, addresseeId: other.userId });
}

export async function acceptFriend(tx: UserTx, userId: string, friendshipId: string, now = new Date()) {
  const res = await tx
    .update(friendships)
    .set({ status: "accettata", acceptedAt: now })
    .where(and(eq(friendships.id, friendshipId), eq(friendships.addresseeId, userId)))
    .returning({ id: friendships.id });
  if (res.length === 0) throw new UserError("errors.userNotFound");
}

export async function removeFriend(tx: UserTx, friendshipId: string) {
  await tx.delete(friendships).where(eq(friendships.id, friendshipId));
}

export async function areFriends(tx: UserTx, userId: string, otherId: string) {
  const [f] = await tx
    .select({ id: friendships.id })
    .from(friendships)
    .where(
      and(
        eq(friendships.status, "accettata"),
        or(
          and(eq(friendships.requesterId, userId), eq(friendships.addresseeId, otherId)),
          and(eq(friendships.requesterId, otherId), eq(friendships.addresseeId, userId)),
        ),
      ),
    );
  return Boolean(f);
}

/** Ultime letture degli amici (la RLS mostra solo gli scaffali visibili). */
export async function friendsFeed(tx: UserTx, userId: string, limit = 30) {
  const rows = await tx
    .select({ shelf, book: books, profile: profiles })
    .from(shelf)
    .innerJoin(books, eq(books.id, shelf.bookId))
    .innerJoin(profiles, eq(profiles.userId, shelf.userId))
    .where(and(ne(shelf.userId, userId), eq(shelf.status, "letto"), isNotNull(shelf.reviewedAt)))
    .orderBy(desc(shelf.reviewedAt))
    .limit(limit);
  return rows.map((r) => ({ ...asItem(r), profile: r.profile }));
}

/** Nome e foto dall'account Google (tabella di login). */
export async function accountInfo(tx: UserTx, userId: string) {
  const [u] = await tx.select({ name: user.name, image: user.image, email: user.email }).from(user).where(eq(user.id, userId));
  return u ?? null;
}

/** I libri di un autore nella libreria dell'utente. */
export async function shelfByAuthor(tx: UserTx, userId: string, author: string): Promise<ShelfItem[]> {
  const rows = await tx
    .select({ shelf, book: books })
    .from(shelf)
    .innerJoin(books, eq(books.id, shelf.bookId))
    .where(and(eq(shelf.userId, userId), sql`lower(${author}) = any(select lower(a) from unnest(${books.authors}) a)`))
    .orderBy(sql`${shelf.score} desc nulls last`, desc(shelf.addedAt));
  return rows.map(asItem);
}

/**
 * Voto veloce: il libro va tra i Letti con il solo voto (faccina dedotta, senza data).
 * Se è già in libreria si aggiorna quello, tenendo emozioni, frase e data già scritte.
 */
export async function quickRead(tx: UserTx, userId: string, bookId: string, score: number, now = new Date()): Promise<string> {
  const existing = (await shelfStatusByBook(tx, userId, [bookId])).get(bookId);
  const shelfId = existing?.id ?? (await addToShelf(tx, userId, bookId, { status: "letto", finishedOn: null }, now)).id;
  const prev = existing ? await getShelfItem(tx, userId, shelfId) : null;
  await saveReview(
    tx,
    userId,
    shelfId,
    { mood: moodFromScore(score), emotions: prev?.emotions ?? [], score, note: prev?.note ?? null, finishedOn: prev?.finishedOn ?? null },
    now,
  );
  return shelfId;
}

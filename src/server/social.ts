import "server-only";
import { and, desc, eq, inArray, isNull, or, sql } from "drizzle-orm";
import { books, friendBets, profiles, shelf, suggestions } from "@/db/schema";
import type { UserTx } from "@/db/with-user";
import { dedupeKey } from "@/domain/catalog-map";
import { affinity, type Rated } from "@/domain/social";
import { areFriends, listFriends, listShelf, UserError } from "./repo";

/* ---------------------------- Te lo consiglio ---------------------------- */

export async function sendSuggestion(tx: UserTx, userId: string, toId: string, bookId: string, message: string | null) {
  if (!(await areFriends(tx, userId, toId))) throw new UserError("errors.userNotFound");
  const [book] = await tx.select({ id: books.id }).from(books).where(eq(books.id, bookId));
  if (!book) throw new UserError("errors.bookNotFound");
  await tx
    .insert(suggestions)
    .values({ fromId: userId, toId, bookId, message })
    .onConflictDoUpdate({
      target: [suggestions.fromId, suggestions.toId, suggestions.bookId],
      set: { message, createdAt: sql`now()`, dismissedAt: sql`null` },
    });
}

/** Consigli ricevuti ancora da guardare: non scartati e non già in libreria. */
export async function receivedSuggestions(tx: UserTx, userId: string) {
  return tx
    .select({ id: suggestions.id, message: suggestions.message, book: books, from: profiles })
    .from(suggestions)
    .innerJoin(books, eq(books.id, suggestions.bookId))
    .innerJoin(profiles, eq(profiles.userId, suggestions.fromId))
    .where(
      and(
        eq(suggestions.toId, userId),
        isNull(suggestions.dismissedAt),
        sql`not exists (select 1 from ${shelf} s where s.user_id = ${userId} and s.book_id = ${suggestions.bookId})`,
      ),
    )
    .orderBy(desc(suggestions.createdAt))
    .limit(30);
}

export async function dismissSuggestion(tx: UserTx, userId: string, id: string, now = new Date()) {
  await tx.update(suggestions).set({ dismissedAt: now }).where(and(eq(suggestions.id, id), eq(suggestions.toId, userId)));
}

export async function acceptedFriends(tx: UserTx, userId: string) {
  return (await listFriends(tx, userId)).filter((f) => f.status === "accettata");
}

/* -------------------------------- Affinità ------------------------------- */

export async function affinityWith(tx: UserTx, userId: string, friendId: string) {
  const [mine, theirs] = [await listShelf(tx, userId, "letto"), await listShelf(tx, friendId, "letto")];
  const titles = new Map<string, string>();
  const toRated = (list: typeof mine): Rated[] =>
    list
      .filter((i) => i.score != null)
      .map((i) => {
        const bookKey = dedupeKey(i.book); // edizioni diverse dello stesso libro contano insieme
        titles.set(bookKey, i.book.title);
        return { bookKey, genre: i.book.genre, score: i.score! };
      });
  const theirRated = toRated(theirs);
  const result = affinity(toRated(mine), theirRated);
  return { percent: result.percent, common: result.common.map((c) => ({ ...c, title: titles.get(c.bookKey)! })) };
}

/* -------------------------- Scommessa sull'amico -------------------------- */

export async function placeFriendBet(tx: UserTx, userId: string, targetId: string, bookId: string, guess: number) {
  const [reading] = await tx
    .select({ id: shelf.id })
    .from(shelf)
    .where(and(eq(shelf.userId, targetId), eq(shelf.bookId, bookId), eq(shelf.status, "in_lettura"), isNull(shelf.score)));
  if (targetId === userId || !reading || !(await areFriends(tx, userId, targetId))) throw new UserError("errors.betClosed");
  const rows = await tx.insert(friendBets).values({ bettorId: userId, targetId, bookId, guess }).onConflictDoNothing().returning({ id: friendBets.id });
  if (rows.length === 0) throw new UserError("errors.predictionLocked");
}

/**
 * Le mie scommesse sugli amici e quelle (già concluse) che gli amici hanno fatto su di me.
 * `score` è il voto vero: null finché non c'è (o se non posso vederlo).
 */
export async function friendBetList(tx: UserTx, userId: string) {
  const rows = await tx
    .select({ bet: friendBets, book: books })
    .from(friendBets)
    .innerJoin(books, eq(books.id, friendBets.bookId))
    .where(or(eq(friendBets.bettorId, userId), eq(friendBets.targetId, userId)))
    .orderBy(desc(friendBets.createdAt))
    .limit(50);
  if (rows.length === 0) return [];
  const targets = [...new Set(rows.map((r) => r.bet.targetId))];
  const bookIds = rows.map((r) => r.bet.bookId);
  const scores = await tx
    .select({ userId: shelf.userId, bookId: shelf.bookId, score: shelf.score })
    .from(shelf)
    .where(and(inArray(shelf.userId, targets), inArray(shelf.bookId, bookIds)));
  const people = await tx
    .select()
    .from(profiles)
    .where(inArray(profiles.userId, [...new Set(rows.flatMap((r) => [r.bet.bettorId, r.bet.targetId]))]));
  const name = new Map(people.map((p) => [p.userId, p.displayName]));
  return rows.map((r) => ({
    id: r.bet.id,
    book: r.book,
    guess: r.bet.guess,
    mine: r.bet.bettorId === userId,
    targetId: r.bet.targetId,
    otherName: name.get(r.bet.bettorId === userId ? r.bet.targetId : r.bet.bettorId) ?? "",
    score: scores.find((s) => s.userId === r.bet.targetId && s.bookId === r.bet.bookId)?.score ?? null,
  }));
}

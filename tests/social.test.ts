import { beforeAll, describe, expect, it } from "vitest";
import { createTestDb, createUser } from "./helpers/test-db";
import { withUser } from "@/db/with-user";
import { friendBets, suggestions } from "@/db/schema";
import { saveManualBook } from "@/server/catalog";
import { createProfile } from "@/server/profile";
import * as repo from "@/server/repo";
import * as social from "@/server/social";
import { affinity, betResult, recap } from "@/domain/social";

describe("logica social", () => {
  it("affinità: serve un minimo di voti; chi vota uguale è più affine", () => {
    const mine = [1, 2, 3].map((n) => ({ bookKey: `b${n}`, genre: "giallo", score: 9 }));
    expect(affinity(mine, mine.slice(0, 2)).percent).toBeNull();
    expect(affinity(mine, mine).percent).toBe(100);
    const opposite = mine.map((b) => ({ ...b, score: 3 }));
    expect(affinity(mine, opposite).percent).toBeLessThan(50);
    expect(affinity(mine, opposite).common).toHaveLength(3);
  });
  it("esito scommessa e riepilogo dell'anno", () => {
    expect([betResult(8, 8), betResult(7, 8), betResult(3, 8)]).toEqual(["esatto", "quasi", "mancato"]);
    const b = { title: "A", genre: "giallo", emotions: ["tensione"], score: 8, pages: 100, finishedOn: "2026-03-01", coverUrl: null };
    const r = recap([b, { ...b, title: "B", score: 10, finishedOn: "2025-01-01" }, { ...b, title: "C", finishedOn: null }], 2026);
    expect(r).toMatchObject({ count: 1, pages: 100, average: 8, undated: 1 });
    expect(recap([b], null).count).toBe(1);
  });
});

describe("consigli e scommesse tra amici (RLS)", () => {
  let db: Awaited<ReturnType<typeof createTestDb>>["db"];
  let bookId: string;
  beforeAll(async () => {
    ({ db } = await createTestDb());
    for (const u of ["a", "b", "c"]) {
      await createUser(db, u);
      await withUser(db, u, (tx) => createProfile(tx, { id: u, name: `utente${u}`, email: `${u}@example.com` }));
    }
    await withUser(db, "a", (tx) => repo.sendFriendRequest(tx, "a", "utenteb"));
    const [req] = await withUser(db, "b", (tx) => repo.listFriends(tx, "b"));
    await withUser(db, "b", (tx) => repo.acceptFriend(tx, "b", req.friendshipId));
    bookId = (await withUser(db, "a", (tx) => saveManualBook(tx, { title: "Dune", author: "Herbert", genre: "fantascienza", language: "it" }))).id;
  });

  it("si consiglia solo agli amici; il destinatario vede e scarta", async () => {
    await withUser(db, "a", (tx) => social.sendSuggestion(tx, "a", "b", bookId, "leggilo"));
    await expect(withUser(db, "a", (tx) => social.sendSuggestion(tx, "a", "c", bookId, null))).rejects.toThrow();
    // Anche scrivendo direttamente in tabella la RLS rifiuta.
    await expect(withUser(db, "c", (tx) => tx.insert(suggestions).values({ fromId: "c", toId: "a", bookId }))).rejects.toThrow();
    const got = await withUser(db, "b", (tx) => social.receivedSuggestions(tx, "b"));
    expect(got).toMatchObject([{ message: "leggilo", from: { handle: "utentea" } }]);
    expect(await withUser(db, "c", (tx) => tx.select().from(suggestions))).toEqual([]);
    await withUser(db, "b", (tx) => social.dismissSuggestion(tx, "b", got[0].id));
    expect(await withUser(db, "b", (tx) => social.receivedSuggestions(tx, "b"))).toEqual([]);
  });

  it("scommessa: solo sul libro in lettura, una volta, e l'amico la vede dopo aver votato", async () => {
    await expect(withUser(db, "a", (tx) => social.placeFriendBet(tx, "a", "b", bookId, 8))).rejects.toThrow("errors.betClosed");
    const row = await withUser(db, "b", (tx) => repo.addToShelf(tx, "b", bookId, { status: "in_lettura" }));
    await expect(withUser(db, "c", (tx) => social.placeFriendBet(tx, "c", "b", bookId, 8))).rejects.toThrow();
    await withUser(db, "a", (tx) => social.placeFriendBet(tx, "a", "b", bookId, 8));
    await expect(withUser(db, "a", (tx) => social.placeFriendBet(tx, "a", "b", bookId, 9))).rejects.toThrow("errors.predictionLocked");
    expect(await withUser(db, "b", (tx) => tx.select().from(friendBets))).toEqual([]);
    await withUser(db, "b", (tx) => repo.saveReview(tx, "b", row.id, { mood: 4, emotions: [], score: 8, note: null, finishedOn: null }));
    expect(await withUser(db, "b", (tx) => social.friendBetList(tx, "b"))).toMatchObject([{ guess: 8, score: 8, mine: false }]);
    expect(await withUser(db, "a", (tx) => social.friendBetList(tx, "a"))).toMatchObject([{ guess: 8, score: 8, mine: true }]);
  });

  it("affinità tra due amici", async () => {
    const result = await withUser(db, "a", (tx) => social.affinityWith(tx, "a", "b"));
    expect(result.percent).toBeNull();
  });
});

import { beforeAll, describe, expect, it } from "vitest";
import { createTestDb, createUser } from "./helpers/test-db";
import { withUser } from "@/db/with-user";
import { books, shelf, user } from "@/db/schema";
import { eq } from "drizzle-orm";
import * as repo from "@/server/repo";
import { createProfile } from "@/server/profile";
import { saveBooks, saveManualBook } from "@/server/catalog";

type Db = Awaited<ReturnType<typeof createTestDb>>["db"];

async function newBook(db: Db, uid: string, title: string, genre: "giallo" | "romance", author = "Autore") {
  return withUser(db, uid, (tx) => saveManualBook(tx, { title, author, genre, language: "it" }));
}

describe("scaffale, sfida e amici", () => {
  let db: Db;
  beforeAll(async () => {
    ({ db } = await createTestDb());
    for (const id of ["marco", "anna", "luca"]) {
      await createUser(db, id);
      await withUser(db, id, (tx) => createProfile(tx, { id, name: id === "marco" ? "Marco Rossi" : id, email: `${id}@example.com` }));
    }
  });

  it("crea profili con handle unici", async () => {
    await createUser(db, "marco2");
    const p = await withUser(db, "marco2", (tx) => createProfile(tx, { id: "marco2", name: "Marco Bianchi", email: "mb@example.com" }));
    expect(p.handle).toBe("marco2");
  });

  it("il sistema prevede subito, l'utente scommette una volta sola, poi la recensione decide", async () => {
    const read = await newBook(db, "marco", "Giallo letto", "giallo");
    const next = await newBook(db, "marco", "Giallo nuovo", "giallo");
    await withUser(db, "marco", async (tx) => {
      const r1 = await repo.addToShelf(tx, "marco", read.id, { status: "letto", finishedOn: null });
      expect(r1.systemPrediction).toBeNull();
      await repo.saveReview(tx, "marco", r1.id, { mood: 5, emotions: ["tensione"], score: 10, note: null, finishedOn: null });

      const r2 = await repo.addToShelf(tx, "marco", next.id, { status: "da_leggere" });
      // media 10, giallo: (10 + 2·10)/3 = 10
      expect(r2.systemPrediction).toBe(10);
      await repo.setUserPrediction(tx, "marco", r2.id, 6);
      await expect(repo.setUserPrediction(tx, "marco", r2.id, 7)).rejects.toThrow("errors.predictionLocked");
      await expect(repo.addToShelf(tx, "marco", next.id, { status: "da_leggere" })).rejects.toThrow("errors.alreadyOnShelf");

      await repo.startReading(tx, "marco", r2.id, "2026-11-01");
      const res = await repo.saveReview(tx, "marco", r2.id, { mood: 2, emotions: [], score: 5, note: "meh", finishedOn: "2026-11-20" });
      expect(res.outcome).toBe("tu");
      expect(await repo.finishedBets(tx, "marco")).toHaveLength(1);
      const letti = await repo.listShelf(tx, "marco", "letto");
      expect(letti.map((x) => x.book.title)).toEqual(["Giallo letto", "Giallo nuovo"]);
      expect(await repo.shelfCounts(tx, "marco")).toEqual({ letto: 2, in_lettura: 0, da_leggere: 0 });
    });
  });

  it("gli estranei non vedono la libreria; gli amici sì, ma non possono scriverci", async () => {
    const before = await withUser(db, "anna", (tx) => repo.listShelf(tx, "marco"));
    expect(before).toEqual([]);

    await withUser(db, "anna", (tx) => repo.sendFriendRequest(tx, "anna", "@marco"));
    const pending = await withUser(db, "marco", (tx) => repo.listFriends(tx, "marco"));
    expect(pending).toMatchObject([{ handle: "anna", status: "in_attesa", direction: "in" }]);
    // Finché la richiesta non è accettata, niente.
    expect(await withUser(db, "anna", (tx) => repo.listShelf(tx, "marco"))).toEqual([]);
    // Solo il destinatario può accettare.
    await expect(withUser(db, "anna", (tx) => repo.acceptFriend(tx, "anna", pending[0].friendshipId))).rejects.toThrow();
    await withUser(db, "marco", (tx) => repo.acceptFriend(tx, "marco", pending[0].friendshipId));

    const after = await withUser(db, "anna", (tx) => repo.listShelf(tx, "marco", "letto"));
    expect(after).toHaveLength(2);
    const feed = await withUser(db, "anna", (tx) => repo.friendsFeed(tx, "anna"));
    expect(feed[0].profile.handle).toBe("marco");
    // Luca non è amico.
    expect(await withUser(db, "luca", (tx) => repo.listShelf(tx, "marco"))).toEqual([]);

    // Anna non può modificare lo scaffale di Marco.
    const changed = await withUser(db, "anna", (tx) => tx.update(shelf).set({ score: 1 }).returning());
    expect(changed).toEqual([]);

    // Profilo privato: nemmeno gli amici vedono.
    await withUser(db, "marco", (tx) => repo.updateProfile(tx, "marco", { visibility: "privato" }));
    expect(await withUser(db, "anna", (tx) => repo.listShelf(tx, "marco"))).toEqual([]);
    await withUser(db, "marco", (tx) => repo.updateProfile(tx, "marco", { visibility: "amici" }));
  });

  it("la richiesta incrociata vale come accettazione; l'handle è unico", async () => {
    await withUser(db, "luca", (tx) => repo.sendFriendRequest(tx, "luca", "anna"));
    await withUser(db, "anna", (tx) => repo.sendFriendRequest(tx, "anna", "luca"));
    const f = await withUser(db, "luca", (tx) => repo.listFriends(tx, "luca"));
    expect(f[0].status).toBe("accettata");
    await expect(withUser(db, "luca", (tx) => repo.sendFriendRequest(tx, "luca", "luca"))).rejects.toThrow("errors.selfFriend");
    await expect(withUser(db, "luca", (tx) => repo.updateProfile(tx, "luca", { handle: "anna" }))).rejects.toThrow("errors.handleTaken");
  });

  it("il catalogo è condiviso e si aggiorna senza doppioni", async () => {
    const b = {
      source: "google" as const, sourceId: "g1", title: "Dune", subtitle: null, authors: ["Frank Herbert"], language: "it",
      categories: [], genre: "fantascienza" as const, description: null, coverUrl: null, publishedYear: 1965, pageCount: null, isbn13: null,
    };
    const [a] = await withUser(db, "anna", (tx) => saveBooks(tx, [b]));
    const [c] = await withUser(db, "luca", (tx) => saveBooks(tx, [{ ...b, coverUrl: "https://x/y.jpg" }]));
    expect(c.id).toBe(a.id);
    expect(c.coverUrl).toBe("https://x/y.jpg");
    const all = await withUser(db, "luca", (tx) => tx.select().from(books));
    expect(all.filter((x) => x.sourceId === "g1")).toHaveLength(1);
  });

  it("consigli: si salvano, si scartano e spariscono se il libro è in libreria", async () => {
    const b1 = await newBook(db, "luca", "Consiglio 1", "romance");
    const b2 = await newBook(db, "luca", "Consiglio 2", "romance");
    await withUser(db, "luca", async (tx) => {
      await repo.saveRecommendations(tx, "luca", [
        { bookId: b1.id, reason: "perché sì", origin: "ai" },
        { bookId: b2.id, reason: "perché no", origin: "catalogo" },
      ]);
      expect(await repo.activeRecommendations(tx, "luca")).toHaveLength(2);
      await repo.dismissRecommendation(tx, "luca", b1.id);
      await repo.addToShelf(tx, "luca", b2.id, { status: "da_leggere" });
      expect(await repo.activeRecommendations(tx, "luca")).toHaveLength(0);
      const known = await repo.knownTitles(tx, "luca");
      expect(known.map((k) => k.title).sort()).toEqual(["Consiglio 1", "Consiglio 2"]);
    });
    // Gli altri non vedono i consigli di Luca.
    expect(await withUser(db, "anna", (tx) => repo.activeRecommendations(tx, "luca"))).toEqual([]);
  });
});

describe("nome utente e @nome restano allineati", () => {
  it("cambiare il @nome cambia anche il nome utente per la password; i doppioni sono rifiutati", async () => {
    const { db } = await createTestDb();
    await db.insert(user).values([
      { id: "p1", name: "Paola", email: "p1@example.com", username: "paola", displayUsername: "paola" },
      { id: "g1", name: "Gianni", email: "g1@example.com" },
    ]);
    const p = await withUser(db, "p1", (tx) => createProfile(tx, { id: "p1", name: "Paola", email: "p1@example.com", username: "paola" }));
    expect(p.handle).toBe("paola");
    await withUser(db, "g1", (tx) => createProfile(tx, { id: "g1", name: "Gianni", email: "g1@example.com" }));

    await withUser(db, "p1", (tx) => repo.updateProfile(tx, "p1", { handle: "paola_legge" }));
    const [row] = await db.select().from(user).where(eq(user.id, "p1"));
    expect(row.username).toBe("paola_legge");
    // Chi entra con Google non ha nome utente: cambiare il @nome non ne crea uno.
    await withUser(db, "g1", (tx) => repo.updateProfile(tx, "g1", { handle: "gianni_g" }));
    const [g] = await db.select().from(user).where(eq(user.id, "g1"));
    expect(g.username).toBeNull();
    await expect(withUser(db, "g1", (tx) => repo.updateProfile(tx, "g1", { handle: "paola_legge" }))).rejects.toThrow("errors.handleTaken");
  });
});

describe("voto veloce e pagina autore", () => {
  it("un tocco: il libro va tra i Letti con voto e faccina; rivotare aggiorna senza doppioni", async () => {
    const { db } = await createTestDb();
    await createUser(db, "v1");
    await withUser(db, "v1", async (tx) => {
      await createProfile(tx, { id: "v1", name: "Vera", email: "v1@example.com" });
      const b = await saveManualBook(tx, { title: "Il nome della rosa", author: "Umberto Eco", genre: "storico", language: "it" });
      const id1 = await repo.quickRead(tx, "v1", b.id, 9);
      const id2 = await repo.quickRead(tx, "v1", b.id, 7);
      expect(id2).toBe(id1);
      const item = await repo.getShelfItem(tx, "v1", id1);
      expect(item).toMatchObject({ status: "letto", score: 7, mood: 4, finishedOn: null });
      // Un libro già in Da leggere viene recensito, non duplicato (e la sfida si chiude).
      const w = await saveManualBook(tx, { title: "Il pendolo di Foucault", author: "Umberto Eco", genre: "storico", language: "it" });
      const row = await repo.addToShelf(tx, "v1", w.id, { status: "da_leggere" });
      expect(await repo.quickRead(tx, "v1", w.id, 10)).toBe(row.id);
      expect((await repo.shelfCounts(tx, "v1")).letto).toBe(2);
      const byEco = await repo.shelfByAuthor(tx, "v1", "umberto eco");
      expect(byEco.map((x) => x.book.title)).toEqual(["Il pendolo di Foucault", "Il nome della rosa"]);
    });
  });
});

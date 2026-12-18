import "server-only";
import { eq, like } from "drizzle-orm";
import { profiles } from "@/db/schema";
import type { UserTx } from "@/db/with-user";
import { baseHandle, freeHandle, HANDLE_RE } from "@/domain/handle";

export type Profile = typeof profiles.$inferSelect;

/** Crea il profilo di un nuovo utente (se non c'è già). */
export async function createProfile(
  tx: UserTx,
  u: { id: string; name: string; email: string; image?: string | null; username?: string | null },
): Promise<Profile> {
  const existing = await tx.select().from(profiles).where(eq(profiles.userId, u.id));
  if (existing[0]) return existing[0];
  // Chi si registra con nome utente lo usa anche come @nome per gli amici.
  const base = u.username && HANDLE_RE.test(u.username) ? u.username : baseHandle(u.name, u.email);
  // Due richieste in parallelo (layout e pagina) possono creare lo stesso profilo:
  // si inserisce "se non c'è" e si rilegge; se l'handle è stato preso nel frattempo si prova il successivo.
  for (let attempt = 0; attempt < 5; attempt++) {
    const taken = new Set((await tx.select({ h: profiles.handle }).from(profiles).where(like(profiles.handle, `${base}%`))).map((r) => r.h));
    await tx
      .insert(profiles)
      .values({ userId: u.id, handle: freeHandle(base, taken), displayName: u.name || base, avatarUrl: u.image ?? null })
      .onConflictDoNothing();
    const [row] = await tx.select().from(profiles).where(eq(profiles.userId, u.id));
    if (row) return row;
  }
  throw new Error("Profilo non creato");
}

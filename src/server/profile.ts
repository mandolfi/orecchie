import "server-only";
import { eq, like } from "drizzle-orm";
import { profiles } from "@/db/schema";
import type { UserTx } from "@/db/with-user";
import { baseHandle, freeHandle } from "@/domain/handle";

export type Profile = typeof profiles.$inferSelect;

/** Crea il profilo di un nuovo utente (se non c'è già). */
export async function createProfile(tx: UserTx, u: { id: string; name: string; email: string; image?: string | null }): Promise<Profile> {
  const existing = await tx.select().from(profiles).where(eq(profiles.userId, u.id));
  if (existing[0]) return existing[0];
  const base = baseHandle(u.name, u.email);
  const taken = new Set((await tx.select({ h: profiles.handle }).from(profiles).where(like(profiles.handle, `${base}%`))).map((r) => r.h));
  const [row] = await tx
    .insert(profiles)
    .values({ userId: u.id, handle: freeHandle(base, taken), displayName: u.name || base, avatarUrl: u.image ?? null })
    .returning();
  return row;
}

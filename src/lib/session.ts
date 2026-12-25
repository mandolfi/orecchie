import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "./auth";

/**
 * Utente collegato, oppure redirect alla pagina di login.
 * cache(): layout e pagina della stessa richiesta leggono la sessione una volta sola.
 */
export const requireUser = cache(async () => {
  // headers() per primo: rende la pagina dinamica prima di toccare il database.
  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({ headers: requestHeaders });
  if (!session) redirect("/login");
  return session.user;
});

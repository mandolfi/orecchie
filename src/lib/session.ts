import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "./auth";

/** Utente collegato, oppure redirect alla pagina di login. */
export async function requireUser() {
  // headers() per primo: rende la pagina dinamica prima di toccare il database.
  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({ headers: requestHeaders });
  if (!session) redirect("/login");
  return session.user;
}

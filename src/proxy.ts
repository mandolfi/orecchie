import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

// Pagine pubbliche: presentazione, accesso, recupero password.
const PUBLIC = ["/scopri", "/login", "/password-dimenticata", "/reimposta-password", "/invito"];

// Controllo veloce: senza cookie di sessione si vede la presentazione (sulla home) o si va al login.
// La verifica vera della sessione avviene nelle pagine (requireUser).
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (PUBLIC.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return NextResponse.next();
  if (!getSessionCookie(request)) {
    if (pathname === "/") return NextResponse.rewrite(new URL("/scopri", request.url));
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next|favicon.ico|manifest.webmanifest|icon|apple-icon).*)"],
};

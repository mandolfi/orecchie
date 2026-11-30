import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

// Controllo veloce: senza cookie di sessione si va al login.
// La verifica vera della sessione avviene nelle pagine (requireUser).
export function proxy(request: NextRequest) {
  if (!getSessionCookie(request)) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|login|_next|favicon.ico|manifest.webmanifest|icon|apple-icon).*)"],
};

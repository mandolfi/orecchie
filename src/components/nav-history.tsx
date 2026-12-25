"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/*
 * Quante pagine dell'app sono state aperte in questa scheda. Serve al pulsante "Indietro":
 * se si è arrivati da un link esterno non c'è nulla dietro, e si va alla lista giusta.
 */
const KEY = "orecchie_pagine";

export function NavHistory() {
  const pathname = usePathname();
  useEffect(() => {
    try {
      // Conta solo i cambi di pagina veri (l'effetto può girare due volte per la stessa pagina).
      if (sessionStorage.getItem(`${KEY}_ultima`) === pathname) return;
      sessionStorage.setItem(`${KEY}_ultima`, pathname);
      sessionStorage.setItem(KEY, String(Number(sessionStorage.getItem(KEY) ?? "0") + 1));
    } catch {
      /* navigazione privata: pazienza */
    }
  }, [pathname]);
  return null;
}

export function canGoBack(): boolean {
  try {
    return Number(sessionStorage.getItem(KEY) ?? "0") > 1;
  } catch {
    return false;
  }
}

/**
 * La sfida Tu vs Sistema. Per ogni libro letto che aveva entrambe le previsioni,
 * vince chi è andato più vicino al voto vero. Scarti uguali (entro 0,25) = pareggio.
 */

export type Outcome = "tu" | "sistema" | "pari";

export interface Bet {
  userPrediction: number;
  systemPrediction: number;
  score: number;
}

const TIE = 0.25;

export function outcome(bet: Bet): Outcome {
  const you = Math.abs(bet.userPrediction - bet.score);
  const sys = Math.abs(bet.systemPrediction - bet.score);
  if (Math.abs(you - sys) <= TIE) return "pari";
  return you < sys ? "tu" : "sistema";
}

export interface Tally {
  tu: number;
  sistema: number;
  pari: number;
  /** Scarto medio (in punti) delle previsioni. */
  yourError: number | null;
  systemError: number | null;
  /** Quante volte hai previsto più alto del voto vero (sopravvaluti) e più basso. */
  over: number;
  under: number;
}

export function tally(bets: readonly Bet[]): Tally {
  const t: Tally = { tu: 0, sistema: 0, pari: 0, yourError: null, systemError: null, over: 0, under: 0 };
  if (bets.length === 0) return t;
  let ye = 0;
  let se = 0;
  for (const b of bets) {
    t[outcome(b)]++;
    ye += Math.abs(b.userPrediction - b.score);
    se += Math.abs(b.systemPrediction - b.score);
    if (b.userPrediction > b.score) t.over++;
    else if (b.userPrediction < b.score) t.under++;
  }
  t.yourError = Math.round((ye / bets.length) * 10) / 10;
  t.systemError = Math.round((se / bets.length) * 10) / 10;
  return t;
}

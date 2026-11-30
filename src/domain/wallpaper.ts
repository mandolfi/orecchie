/**
 * Griglia dello sfondo: quante colonne servono perché `n` copertine (2:3)
 * stiano in un'area larga `w` e alta `h`, il più grandi possibile.
 */
export function wallpaperGrid(n: number, w: number, h: number, gap = 12) {
  const count = Math.max(1, n);
  for (let cols = 1; cols <= count; cols++) {
    const cw = (w - gap * (cols + 1)) / cols;
    const rows = Math.ceil(count / cols);
    if (rows * (cw * 1.5 + gap) + gap <= h) return { cols, rows, coverWidth: Math.floor(cw), coverHeight: Math.floor(cw * 1.5) };
  }
  const cols = count;
  const cw = (w - gap * (cols + 1)) / cols;
  return { cols, rows: 1, coverWidth: Math.floor(cw), coverHeight: Math.floor(cw * 1.5) };
}

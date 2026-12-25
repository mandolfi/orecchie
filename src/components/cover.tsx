"use client";

import { useState } from "react";
import { GENRE_COLORS, isGenre } from "@/domain/genres";

const SIZES = {
  xs: "w-10",
  sm: "w-16",
  md: "w-24",
  lg: "w-36",
  xl: "w-48",
  fill: "w-full",
} as const;

/**
 * Copertina del libro. Se manca (o non si carica) ne disegna una tipografica,
 * con il colore del genere: il muro resta bello anche senza immagini.
 */
export function Cover({
  title,
  author,
  url,
  genre,
  size = "md",
  className = "",
  fillHeight = false,
}: {
  title: string;
  author?: string | null;
  url?: string | null;
  genre?: string | null;
  size?: keyof typeof SIZES;
  className?: string;
  /** Riempie tutta l'altezza del contenitore invece di avere proporzioni fisse (muro a collage). */
  fillHeight?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const base = `${SIZES[size]} ${fillHeight ? "h-full" : "aspect-[2/3]"} shrink-0 overflow-hidden rounded-[3px] cover-shadow ${className}`;
  if (url && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={url} alt={title} loading="lazy" onError={() => setFailed(true)} className={`${base} bg-sunken object-cover`} />
    );
  }
  const color = genre && isGenre(genre) ? GENRE_COLORS[genre] : "#5B4636";
  const small = size === "xs" || size === "sm";
  return (
    <div
      role="img"
      aria-label={title}
      className={`${base} relative flex flex-col justify-between text-left ${small ? "p-1.5" : "p-3"}`}
      style={{ background: `linear-gradient(160deg, ${color} 0%, color-mix(in srgb, ${color} 70%, black) 100%)` }}
    >
      <span className="absolute inset-y-0 left-[6%] w-px bg-white/25" />
      <span className={`font-display font-semibold leading-tight text-white ${small ? "line-clamp-4 text-[8px]" : "line-clamp-5 text-[clamp(10px,1.1vw,15px)]"}`}>
        {title}
      </span>
      {author && !small ? <span className="line-clamp-2 text-[9px] uppercase tracking-wider text-white/75">{author}</span> : null}
    </div>
  );
}

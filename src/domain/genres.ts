/**
 * Generi normalizzati. Le categorie dei cataloghi (es. "Fiction / Mystery & Detective",
 * "Detective and mystery stories") vengono ricondotte a una di queste chiavi.
 */
export const GENRES = [
  "giallo",
  "thriller",
  "fantasy",
  "fantascienza",
  "horror",
  "romance",
  "storico",
  "narrativa",
  "classico",
  "avventura",
  "ragazzi",
  "umorismo",
  "poesia",
  "fumetti",
  "biografia",
  "storia",
  "scienza",
  "filosofia",
  "crescita",
  "economia",
  "saggio",
] as const;
export type Genre = (typeof GENRES)[number];

export function isGenre(v: unknown): v is Genre {
  return typeof v === "string" && (GENRES as readonly string[]).includes(v);
}

export const GENRE_COLORS: Record<Genre, string> = {
  giallo: "#C08A1E",
  thriller: "#7A1F2B",
  fantasy: "#4B3A8C",
  fantascienza: "#1F5F7A",
  horror: "#2B2B2B",
  romance: "#B4466B",
  storico: "#7A5A33",
  narrativa: "#3F6E5A",
  classico: "#5B4636",
  avventura: "#2F7A4B",
  ragazzi: "#D0702A",
  umorismo: "#C9A227",
  poesia: "#8A5A9E",
  fumetti: "#D2452D",
  biografia: "#56657A",
  storia: "#8C6B3F",
  scienza: "#2B6CB0",
  filosofia: "#4A4A6A",
  crescita: "#3E8E7E",
  economia: "#2F4F6F",
  saggio: "#5F6B5A",
};

/** Regole in ordine: la prima che corrisponde vince. Parole in inglese, italiano e tedesco. */
const RULES: [Genre, RegExp][] = [
  ["fumetti", /comic|graphic novel|manga|fumett|bande dessin|graphic|comic/i],
  ["poesia", /poetry|poesi|gedicht|lyrik/i],
  ["horror", /horror|ghost|vampir|zombie|orrore|grusel/i],
  ["fantascienza", /science fiction|sci-?fi|fantascienza|dystop|distopi|space opera|cyberpunk|science-fiction/i],
  ["fantasy", /fantasy|fantastic|magic|dragon|wizard|fantastico|elfen|zauber/i],
  ["giallo", /mystery|detective|crime|giall|polizies|krimi|noir|police procedural|whodunit/i],
  ["thriller", /thriller|suspense|espionage|spionag|spy/i],
  ["romance", /romance|love stor|romantic|rosa|liebes/i],
  ["ragazzi", /juvenile|young adult|children|ragazzi|bambini|kinder|jugend/i],
  ["umorismo", /humor|humour|umoris|satire|comic fiction|humor/i],
  ["storico", /historical fiction|romanzo storico|historischer roman|fiction.*histor/i],
  ["avventura", /adventure|avventur|abenteuer|action/i],
  ["classico", /classic|classici|klassiker/i],
  ["biografia", /biograph|autobiograph|memoir|biografi|memorie/i],
  ["storia", /^history|histor|storia|geschichte|war\b|guerra/i],
  ["scienza", /science|physic|biolog|mathemat|astronom|natur|scienz|wissenschaft|medicin|psycholog/i],
  ["filosofia", /philosoph|filosof|religio|spiritual/i],
  ["crescita", /self-help|self help|personal growth|crescita|selbsthilfe|motivation|health|mind/i],
  ["economia", /business|economic|econom|finance|management|wirtschaft|marketing/i],
  ["narrativa", /fiction|novel|romanz|roman|narrativa|literary|literatur|letteratur/i],
  ["saggio", /.*/],
];

/** Genere normalizzato a partire dalle categorie del catalogo. Senza categorie: narrativa. */
export function genreFromCategories(categories: readonly string[]): Genre {
  const clean = categories.map((c) => c.trim()).filter(Boolean);
  if (clean.length === 0) return "narrativa";
  // Prima le regole specifiche su tutte le categorie insieme, poi il ripiego.
  for (const [genre, re] of RULES) {
    if (genre === "saggio") break;
    if (clean.some((c) => re.test(c))) return genre;
  }
  return "saggio";
}

/** Generi di narrativa (contro saggistica): servono al quiz per bilanciare le proposte. */
export const FICTION_GENRES: ReadonlySet<Genre> = new Set([
  "giallo",
  "thriller",
  "fantasy",
  "fantascienza",
  "horror",
  "romance",
  "storico",
  "narrativa",
  "classico",
  "avventura",
  "ragazzi",
  "umorismo",
  "poesia",
  "fumetti",
]);

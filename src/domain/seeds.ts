import type { Genre } from "./genres";

/**
 * Libri molto conosciuti per il quiz iniziale. Titoli nelle tre lingue dell'interfaccia,
 * autore, genere. La copertina si cerca nel catalogo al primo utilizzo (e resta in cache).
 * L'ordine dentro ogni genere conta: i primi sono i più noti e vengono proposti prima.
 */
export interface Seed {
  key: string;
  genre: Genre;
  author: string;
  title: { it: string; en: string; de: string };
}

const s = (key: string, genre: Genre, author: string, it: string, en: string, de: string): Seed => ({
  key,
  genre,
  author,
  title: { it, en, de },
});

export const SEEDS: readonly Seed[] = [
  // Gialli
  s("christie-orient", "giallo", "Agatha Christie", "Assassinio sull'Orient Express", "Murder on the Orient Express", "Mord im Orient-Express"),
  s("dicker-quebert", "giallo", "Joël Dicker", "La verità sul caso Harry Quebert", "The Truth About the Harry Quebert Affair", "Die Wahrheit über den Fall Harry Quebert"),
  s("doyle-baskerville", "giallo", "Arthur Conan Doyle", "Il mastino dei Baskerville", "The Hound of the Baskervilles", "Der Hund von Baskerville"),
  s("camilleri-acqua", "giallo", "Andrea Camilleri", "La forma dell'acqua", "The Shape of Water", "Die Form des Wassers"),
  // Thriller
  s("brown-davinci", "thriller", "Dan Brown", "Il codice da Vinci", "The Da Vinci Code", "Sakrileg"),
  s("larsson-millennium", "thriller", "Stieg Larsson", "Uomini che odiano le donne", "The Girl with the Dragon Tattoo", "Verblendung"),
  s("flynn-gone", "thriller", "Gillian Flynn", "L'amore bugiardo", "Gone Girl", "Gone Girl – Das perfekte Opfer"),
  s("harris-lambs", "thriller", "Thomas Harris", "Il silenzio degli innocenti", "The Silence of the Lambs", "Das Schweigen der Lämmer"),
  // Fantasy
  s("tolkien-lotr", "fantasy", "J.R.R. Tolkien", "Il Signore degli Anelli", "The Lord of the Rings", "Der Herr der Ringe"),
  s("rowling-hp1", "fantasy", "J.K. Rowling", "Harry Potter e la pietra filosofale", "Harry Potter and the Philosopher's Stone", "Harry Potter und der Stein der Weisen"),
  s("martin-got", "fantasy", "George R.R. Martin", "Il Trono di Spade", "A Game of Thrones", "Die Herren von Winterfell"),
  s("ende-storia", "fantasy", "Michael Ende", "La storia infinita", "The Neverending Story", "Die unendliche Geschichte"),
  s("rothfuss-vento", "fantasy", "Patrick Rothfuss", "Il nome del vento", "The Name of the Wind", "Der Name des Windes"),
  // Fantascienza
  s("orwell-1984", "fantascienza", "George Orwell", "1984", "Nineteen Eighty-Four", "1984"),
  s("herbert-dune", "fantascienza", "Frank Herbert", "Dune", "Dune", "Der Wüstenplanet"),
  s("adams-guida", "fantascienza", "Douglas Adams", "Guida galattica per autostoppisti", "The Hitchhiker's Guide to the Galaxy", "Per Anhalter durch die Galaxis"),
  s("huxley-mondo", "fantascienza", "Aldous Huxley", "Il mondo nuovo", "Brave New World", "Schöne neue Welt"),
  s("weir-marte", "fantascienza", "Andy Weir", "L'uomo di Marte", "The Martian", "Der Marsianer"),
  s("atwood-ancella", "fantascienza", "Margaret Atwood", "Il racconto dell'ancella", "The Handmaid's Tale", "Der Report der Magd"),
  // Horror
  s("king-it", "horror", "Stephen King", "It", "It", "Es"),
  s("stoker-dracula", "horror", "Bram Stoker", "Dracula", "Dracula", "Dracula"),
  s("shelley-frankenstein", "horror", "Mary Shelley", "Frankenstein", "Frankenstein", "Frankenstein"),
  // Romance
  s("austen-orgoglio", "romance", "Jane Austen", "Orgoglio e pregiudizio", "Pride and Prejudice", "Stolz und Vorurteil"),
  s("moyes-prima", "romance", "Jojo Moyes", "Io prima di te", "Me Before You", "Ein ganzes halbes Jahr"),
  s("sparks-pagine", "romance", "Nicholas Sparks", "Le pagine della nostra vita", "The Notebook", "Wie ein einziger Tag"),
  s("bronte-jane", "romance", "Charlotte Brontë", "Jane Eyre", "Jane Eyre", "Jane Eyre"),
  // Storici
  s("follett-pilastri", "storico", "Ken Follett", "I pilastri della terra", "The Pillars of the Earth", "Die Säulen der Erde"),
  s("eco-rosa", "storico", "Umberto Eco", "Il nome della rosa", "The Name of the Rose", "Der Name der Rose"),
  s("doerr-luce", "storico", "Anthony Doerr", "Tutta la luce che non vediamo", "All the Light We Cannot See", "Alles Licht, das wir nicht sehen"),
  // Narrativa contemporanea
  s("zafon-ombra", "narrativa", "Carlos Ruiz Zafón", "L'ombra del vento", "The Shadow of the Wind", "Der Schatten des Windes"),
  s("ferrante-amica", "narrativa", "Elena Ferrante", "L'amica geniale", "My Brilliant Friend", "Meine geniale Freundin"),
  s("hosseini-aquiloni", "narrativa", "Khaled Hosseini", "Il cacciatore di aquiloni", "The Kite Runner", "Drachenläufer"),
  s("coelho-alchimista", "narrativa", "Paulo Coelho", "L'alchimista", "The Alchemist", "Der Alchimist"),
  s("murakami-norwegian", "narrativa", "Haruki Murakami", "Norwegian Wood", "Norwegian Wood", "Naokos Lächeln"),
  s("baricco-seta", "narrativa", "Alessandro Baricco", "Seta", "Silk", "Seide"),
  // Classici
  s("garcia-solitudine", "classico", "Gabriel García Márquez", "Cent'anni di solitudine", "One Hundred Years of Solitude", "Hundert Jahre Einsamkeit"),
  s("fitzgerald-gatsby", "classico", "F. Scott Fitzgerald", "Il grande Gatsby", "The Great Gatsby", "Der große Gatsby"),
  s("dostoevskij-delitto", "classico", "Fëdor Dostoevskij", "Delitto e castigo", "Crime and Punishment", "Schuld und Sühne"),
  s("tolstoj-anna", "classico", "Lev Tolstoj", "Anna Karenina", "Anna Karenina", "Anna Karenina"),
  s("lee-siepe", "classico", "Harper Lee", "Il buio oltre la siepe", "To Kill a Mockingbird", "Wer die Nachtigall stört"),
  s("salinger-holden", "classico", "J.D. Salinger", "Il giovane Holden", "The Catcher in the Rye", "Der Fänger im Roggen"),
  s("tomasi-gattopardo", "classico", "Giuseppe Tomasi di Lampedusa", "Il Gattopardo", "The Leopard", "Der Leopard"),
  s("kafka-processo", "classico", "Franz Kafka", "Il processo", "The Trial", "Der Prozess"),
  // Avventura
  s("dumas-montecristo", "avventura", "Alexandre Dumas", "Il conte di Montecristo", "The Count of Monte Cristo", "Der Graf von Monte Christo"),
  s("stevenson-isola", "avventura", "Robert Louis Stevenson", "L'isola del tesoro", "Treasure Island", "Die Schatzinsel"),
  s("verne-giro", "avventura", "Jules Verne", "Il giro del mondo in 80 giorni", "Around the World in Eighty Days", "In 80 Tagen um die Welt"),
  s("melville-moby", "avventura", "Herman Melville", "Moby Dick", "Moby-Dick", "Moby-Dick"),
  // Ragazzi / young adult
  s("saintexupery-principe", "ragazzi", "Antoine de Saint-Exupéry", "Il piccolo principe", "The Little Prince", "Der kleine Prinz"),
  s("collins-hunger", "ragazzi", "Suzanne Collins", "Hunger Games", "The Hunger Games", "Die Tribute von Panem – Tödliche Spiele"),
  s("green-stelle", "ragazzi", "John Green", "Colpa delle stelle", "The Fault in Our Stars", "Das Schicksal ist ein mieser Verräter"),
  s("dahl-matilde", "ragazzi", "Roald Dahl", "Matilde", "Matilda", "Matilda"),
  // Umorismo
  s("backman-ove", "umorismo", "Fredrik Backman", "L'uomo che metteva in ordine il mondo", "A Man Called Ove", "Ein Mann namens Ove"),
  s("jerome-barca", "umorismo", "Jerome K. Jerome", "Tre uomini in barca", "Three Men in a Boat", "Drei Mann in einem Boot"),
  // Fumetti e graphic novel
  s("spiegelman-maus", "fumetti", "Art Spiegelman", "Maus", "Maus", "Maus"),
  s("satrapi-persepolis", "fumetti", "Marjane Satrapi", "Persepolis", "Persepolis", "Persepolis"),
  s("moore-watchmen", "fumetti", "Alan Moore", "Watchmen", "Watchmen", "Watchmen"),
  // Poesia
  s("gibran-profeta", "poesia", "Kahlil Gibran", "Il profeta", "The Prophet", "Der Prophet"),
  // Biografie
  s("frank-diario", "biografia", "Anne Frank", "Diario", "The Diary of a Young Girl", "Das Tagebuch der Anne Frank"),
  s("isaacson-jobs", "biografia", "Walter Isaacson", "Steve Jobs", "Steve Jobs", "Steve Jobs"),
  s("agassi-open", "biografia", "Andre Agassi", "Open", "Open", "Open"),
  s("obama-becoming", "biografia", "Michelle Obama", "Becoming. La mia storia", "Becoming", "Becoming – Meine Geschichte"),
  // Storia
  s("harari-sapiens", "storia", "Yuval Noah Harari", "Sapiens. Da animali a dèi", "Sapiens: A Brief History of Humankind", "Eine kurze Geschichte der Menschheit"),
  s("diamond-armi", "storia", "Jared Diamond", "Armi, acciaio e malattie", "Guns, Germs, and Steel", "Arm und Reich"),
  // Scienza
  s("hawking-tempo", "scienza", "Stephen Hawking", "Dal big bang ai buchi neri", "A Brief History of Time", "Eine kurze Geschichte der Zeit"),
  s("rovelli-lezioni", "scienza", "Carlo Rovelli", "Sette brevi lezioni di fisica", "Seven Brief Lessons on Physics", "Sieben kurze Lektionen über Physik"),
  s("kahneman-pensieri", "scienza", "Daniel Kahneman", "Pensieri lenti e veloci", "Thinking, Fast and Slow", "Schnelles Denken, langsames Denken"),
  s("sacks-cappello", "scienza", "Oliver Sacks", "L'uomo che scambiò sua moglie per un cappello", "The Man Who Mistook His Wife for a Hat", "Der Mann, der seine Frau mit einem Hut verwechselte"),
  // Filosofia
  s("gaarder-sofia", "filosofia", "Jostein Gaarder", "Il mondo di Sofia", "Sophie's World", "Sofies Welt"),
  s("aurelio-pensieri", "filosofia", "Marco Aurelio", "Pensieri", "Meditations", "Selbstbetrachtungen"),
  s("frankl-senso", "filosofia", "Viktor Frankl", "Uno psicologo nei lager", "Man's Search for Meaning", "…trotzdem Ja zum Leben sagen"),
  // Crescita personale
  s("clear-atomic", "crescita", "James Clear", "Atomic Habits", "Atomic Habits", "Die 1%-Methode"),
  s("carnegie-amici", "crescita", "Dale Carnegie", "Come trattare gli altri e farseli amici", "How to Win Friends and Influence People", "Wie man Freunde gewinnt"),
  s("kondo-riordino", "crescita", "Marie Kondo", "Il magico potere del riordino", "The Life-Changing Magic of Tidying Up", "Magic Cleaning"),
  // Economia
  s("kiyosaki-padre", "economia", "Robert T. Kiyosaki", "Padre ricco padre povero", "Rich Dad Poor Dad", "Rich Dad Poor Dad"),
  s("levitt-freakonomics", "economia", "Steven D. Levitt", "Freakonomics", "Freakonomics", "Freakonomics"),
  s("thiel-zero", "economia", "Peter Thiel", "Da zero a uno", "Zero to One", "Zero to One"),
];

export const SEED_BY_KEY: ReadonlyMap<string, Seed> = new Map(SEEDS.map((x) => [x.key, x]));

export function seedTitle(seed: Seed, locale: string): string {
  return seed.title[locale as keyof Seed["title"]] ?? seed.title.en;
}

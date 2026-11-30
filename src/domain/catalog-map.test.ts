import { describe, expect, it } from "vitest";
import { dedupeKey, fromGoogle, fromOpenLibrary } from "./catalog-map";

describe("mappatura dei cataloghi", () => {
  it("Google Books", () => {
    const b = fromGoogle({
      id: "abc",
      volumeInfo: {
        title: "La forma dell'acqua",
        authors: ["Andrea Camilleri"],
        publishedDate: "1994-05-01",
        description: "Un <b>giallo</b><br>siciliano",
        industryIdentifiers: [{ type: "ISBN_10", identifier: "1" }, { type: "ISBN_13", identifier: "9788838910" }],
        categories: ["Fiction / Mystery & Detective / General"],
        imageLinks: { thumbnail: "http://books.google.com/books/content?id=abc&printsec=frontcover&img=1&zoom=1&edge=curl" },
        language: "it",
      },
    });
    expect(b).toMatchObject({
      source: "google",
      sourceId: "abc",
      genre: "giallo",
      language: "it",
      publishedYear: 1994,
      isbn13: "9788838910",
      description: "Un giallo\nsiciliano",
      coverUrl: "https://books.google.com/books/content?id=abc&printsec=frontcover&img=1&zoom=1",
    });
    expect(fromGoogle({ id: "x" })).toBeNull();
  });
  it("Open Library", () => {
    const b = fromOpenLibrary(
      { key: "/works/OL1W", title: "Dune", author_name: ["Frank Herbert"], cover_i: 42, language: ["eng", "ita"], subject: ["Science fiction"], first_publish_year: 1965 },
      ["it", "en"],
    );
    expect(b).toMatchObject({ sourceId: "OL1W", language: "it", genre: "fantascienza", coverUrl: "https://covers.openlibrary.org/b/id/42-L.jpg" });
  });
  it("riconosce lo stesso libro", () => {
    expect(dedupeKey({ title: "Dune ", authors: ["Frank Herbert"] })).toBe(dedupeKey({ title: "dune", authors: ["F. Herbert"] }));
  });
});

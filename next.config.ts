import type { NextConfig } from "next";

// Orecchie è un'app con login: ogni pagina dipende dall'utente,
// quindi le pagine vengono generate a ogni richiesta.
const nextConfig: NextConfig = {
  images: {
    // Copertine dai cataloghi pubblici.
    remotePatterns: [
      { protocol: "https", hostname: "books.google.com" },
      { protocol: "http", hostname: "books.google.com" },
      { protocol: "https", hostname: "covers.openlibrary.org" },
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
    ],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

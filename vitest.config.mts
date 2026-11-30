import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
      // Nei test i moduli server si importano direttamente.
      "server-only": path.resolve(import.meta.dirname, "tests/helpers/empty.ts"),
    },
  },
  test: { include: ["tests/**/*.test.ts", "src/**/*.test.ts"], testTimeout: 30000 },
});

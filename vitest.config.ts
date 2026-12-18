import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      // The same "@/..." shortcut for src/ that the app uses.
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      // Next.js handles "server-only" itself. In tests it is an empty file.
      "server-only": fileURLToPath(new URL("./src/test/server-only.ts", import.meta.url)),
    },
  },
});

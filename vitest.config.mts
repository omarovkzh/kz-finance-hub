import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.{ts,tsx}"],
    server: {
      deps: {
        // next-intl's ESM build imports "next/navigation" without a file extension. Node's native
        // loader rejects that; Vite's resolver accepts it. So process next-intl through Vite.
        inline: ["next-intl"],
      },
    },
  },
});

import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, "../..");

export default defineConfig({
  root: here,
  base: "./",
  server: {
    host: "127.0.0.1",
    port: 4190,
    strictPort: true,
    fs: {
      allow: [here, resolve(repoRoot, "admin"), resolve(repoRoot, "src/content"), resolve(repoRoot, "public/fonts")],
    },
  },
  build: {
    outDir: resolve(here, "../dist"),
    emptyOutDir: true,
  },
});

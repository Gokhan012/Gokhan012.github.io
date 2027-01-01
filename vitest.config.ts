import { defineConfig } from "vitest/config";

// Separate from vite.config.ts on purpose: unit tests cover pure logic and
// must not load the React Router plugin.
export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/unit/**/*.test.ts", "admin/ui/**/*.test.ts"],
  },
});

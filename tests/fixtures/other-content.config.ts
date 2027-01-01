import { readFileSync } from "node:fs";

import { defineConfig } from "vite";

import type { data } from "../../src/content/raw.ts";
import { siteConfig } from "../../vite.config.ts";

// The site with the content of another file, for tests/e2e/places.spec.ts.
const file = process.env.OTHER_CONTENT;
if (!file) throw new Error("OTHER_CONTENT is not set");
const content = JSON.parse(readFileSync(file, "utf8")) as typeof data;

export default defineConfig(siteConfig(() => content, "tests/fixtures/media"));

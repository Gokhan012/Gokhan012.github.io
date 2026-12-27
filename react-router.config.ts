import type { Config } from "@react-router/dev/config";

import { allProjectPaths } from "./src/content/projects/pages";

export default {
  appDirectory: "src",
  // The baseline comparison builds the dev routes too, next to the real build.
  buildDirectory: process.env.DEV_ROUTES === "1" ? "build-dev" : "build",
  ssr: false,
  prerender: ({ getStaticPaths }) => [...getStaticPaths(), ...allProjectPaths()],
} satisfies Config;

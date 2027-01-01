import { defineConfig } from "vite";

// React Router needs a config file. The shared site plugins are supplied by startPreview.
export default defineConfig({
  server: {
    host: "127.0.0.1",
    port: 0,
    cors: false,
    open: false,
    fs: { strict: true, deny: ["**/admin/**", "**/.env*", "**/.git/**", "**/*.{crt,pem}", "**/src/content/data/**"] },
    watch: { ignored: ["**/admin/drafts/**", "**/src/content/data/**", "**/build/**"] },
  },
});

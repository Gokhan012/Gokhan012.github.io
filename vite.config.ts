import { check } from "./content-check/check.ts";
import { notFound } from "./content-check/not-found.ts";
import { sitemap } from "./content-check/sitemap.ts";
import { publish } from "./src/content/project-data.ts";
import { data } from "./src/content/raw.ts";
import { reactRouter } from "@react-router/dev/vite";
import { defineConfig, type Plugin, type UserConfig } from "vite";

/** `mediaDir` is the folder behind /media/, for the check of the files. */
export function contentPlugin(read: () => typeof data, mediaDir?: string): Plugin {
  return {
    name: "checked-content",
    enforce: "pre",
    config(_, { command }) {
      const { errors, gaps } = check(read(), mediaDir);
      const problems = command === "build" ? errors.concat(gaps) : errors;
      if (problems.length) throw new Error(problems.map((p) => p.file + " " + p.path + ": " + p.message).join("\n"));
    },
    // Emit only the values used by the site. No editor metadata or validation code on the client.
    transform(_, id) {
      const scene = id.endsWith("/src/content/scene-labels.ts");
      if (!scene && !id.endsWith("/src/content/published.ts")) return;
      return Object.entries(publish(read()))
        .filter(([name]) => (name === "sceneLabels") === scene)
        .map(([name, value]) => "export const " + name + " = " + JSON.stringify(value) + ";")
        .join("\n");
    },
    generateBundle() {
      if (this.environment.name === "client") {
        const published = publish(read());
        this.emitFile({ type: "asset", fileName: "404.html", source: notFound(published.notFound) });
        this.emitFile({ type: "asset", fileName: "sitemap.xml", source: sitemap(published) });
      }
    },
  };
}

export function siteConfig(read: () => typeof data, mediaDir?: string): UserConfig {
  return {
    plugins: [contentPlugin(read, mediaDir), reactRouter()],
    resolve: {
      // The same three.js from its single files: what the scene does not use is then left out of the download.
      alias: [{ find: /^three$/, replacement: "three/src/Three.js" }],
    },
  };
}

export default defineConfig(siteConfig(() => data));

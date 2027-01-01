import { check } from "./content-check/check";
import { notFound } from "./content-check/not-found";
import { publish } from "./src/content/project-data";
import { data } from "./src/content/raw";
import { reactRouter } from "@react-router/dev/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [
    {
      name: "checked-content",
      enforce: "pre",
      config(_, { command }) {
        const { errors, gaps } = check(data);
        const problems = command === "build" ? errors.concat(gaps) : errors;
        if (problems.length) throw new Error(problems.map((p) => p.file + " " + p.path + ": " + p.message).join("\n"));
      },
      // Emit only the values used by the site. No editor metadata or validation code on the client.
      transform(_, id) {
        const scene = id.endsWith("/src/content/scene-labels.ts");
        if (!scene && !id.endsWith("/src/content/published.ts")) return;
        return Object.entries(publish(data))
          .filter(([name]) => (name === "sceneLabels") === scene)
          .map(([name, value]) => "export const " + name + " = " + JSON.stringify(value) + ";")
          .join("\n");
      },
      generateBundle() {
        if (this.environment.name === "client") {
          this.emitFile({ type: "asset", fileName: "404.html", source: notFound(publish(data).notFound) });
        }
      },
    },
    reactRouter(),
  ],
  resolve: {
    // The same three.js from its single files: what the scene does not use is then left out of the download.
    alias: [{ find: /^three$/, replacement: "three/src/Three.js" }],
  },
});
